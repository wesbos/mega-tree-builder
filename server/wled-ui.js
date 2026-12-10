import { createServer, request } from 'node:http'
import { isIPv4 } from 'node:net'

// WLED expects root-relative URLs and /ws. Give it a separate HTTPS origin,
// with the same owner check as the builder and a fixed LAN destination.
export function controllerServer({ host, login, ip, port = 80 }) {
  if (!isIPv4(ip) || !login || !host) throw Error('Missing WLED proxy configuration')
  const authority = host + ':8443'
  function authorized({ headers: h, method, url }) {
    return h.host === authority && h['x-forwarded-proto'] === 'https' &&
      h['tailscale-user-login'] === login && url.startsWith('/') && !url.startsWith('//') &&
      (!h.origin || h.origin === 'https://' + authority) &&
      (!h['sec-fetch-site'] || h['sec-fetch-site'] === 'same-origin' ||
        h['sec-fetch-site'] === 'none' || (url === '/' && method === 'GET')) &&
      (method === 'GET' || method === 'HEAD' || h.origin === 'https://' + authority)
  }
  function connect(req, names) {
    // Do not forward Tailscale identity headers, browser cookies or credentials.
    const headers = {}
    for (const key of names) if (req.headers[key]) headers[key] = req.headers[key]
    return request({ host: ip, port, path: req.url, method: req.method, headers, agent: false })
  }
  const server = createServer((req, res) => {
    if (!authorized(req)) return res.writeHead(403).end('Private WLED controller')
    const upstream = connect(req, ['content-type', 'content-length', 'accept', 'accept-encoding', 'if-none-match'])
    upstream.setTimeout(25000, () => upstream.destroy(Error('WLED timeout')))
    upstream.on('error', () => {
      if (res.headersSent) res.destroy()
      else res.writeHead(502).end('The Mac could not reach WLED. Retry in a moment.')
    })
    res.on('close', () => upstream.destroy())
    upstream.on('response', response => {
      res.setHeader('Cache-Control', 'private, no-cache')
      res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
      for (const key of ['content-type', 'content-length', 'content-encoding', 'etag', 'content-disposition']) {
        if (response.headers[key]) res.setHeader(key, response.headers[key])
      }
      if (response.headers.location) {
        const target = URL.parse(response.headers.location, 'http://' + ip)
        if (target) res.setHeader('Location', 'https://' + authority + target.pathname + target.search)
      }
      res.writeHead(response.statusCode)
      response.on('error', () => res.destroy())
      response.pipe(res)
    })
    req.pipe(upstream)
  })
  server.on('upgrade', (req, client, head) => {
    if (!authorized(req) || req.url !== '/ws' || req.method !== 'GET' ||
        req.headers.origin !== 'https://' + authority || req.headers.upgrade?.toLowerCase() !== 'websocket')
      return client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    const upstream = connect(req, ['sec-websocket-key', 'sec-websocket-version'])
    upstream.setHeader('Connection', 'Upgrade')
    upstream.setHeader('Upgrade', 'websocket')
    upstream.setTimeout(12000, () => upstream.destroy())
    upstream.on('error', () => client.destroy())
    upstream.on('response', response => { response.destroy(); client.destroy() })
    client.on('error', () => client.destroy())
    client.on('close', () => upstream.destroy())
    upstream.on('upgrade', (response, socket, extra) => {
      socket.setTimeout(0)
      socket.on('error', () => client.destroy())
      socket.on('close', () => client.destroy())
      client.on('close', () => socket.destroy())
      client.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' +
        response.headers['sec-websocket-accept'] + '\r\n\r\n')
      if (extra.length) client.write(extra)
      if (head.length) socket.write(head)
      client.pipe(socket).pipe(client)
    })
    upstream.end()
  })
  return server
}
