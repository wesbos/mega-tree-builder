// Loopback only. Tailscale Serve supplies authenticated identity headers over HTTPS.
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { designHandler } from './design.js'
import { installWled } from './wled.js'
import { createPlayback } from './playback.js'

const { TREE_HOST: host, TREE_LOGIN: login } = process.env
if (!host || !login || !/^[a-z0-9.-]+\.ts\.net$/.test(host)) throw Error('Set TREE_HOST and TREE_LOGIN for Tailscale Serve.')
const design = designHandler('https://' + host)
const root = fileURLToPath(new URL('../dist-phone/', import.meta.url))
const holidayPicks = new Map([
  ['/holiday-picks', 'index.html'],
  ['/holiday-picks/', 'index.html'],
  ['/holiday-picks/preview.gif', 'preview.gif'],
])
const files = new Map()
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp',
  '.png': 'image/png', '.gif': 'image/gif', '.glb': 'model/gltf-binary', '.zip': 'application/zip',
  '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' }
for (const file of readdirSync(root, { recursive: true })) {
  const type = types[extname(file)]
  if (!type) continue
  let data = readFileSync(join(root, file))
  if (file === 'index.html') data = Buffer.from(data.toString().replace('<head>', '<head><meta name="tree-bridge" content="private">'))
  const compressed = type.startsWith('text/') || type === 'application/wasm' ? gzipSync(data) : null
  files.set('/' + file, { type, data, compressed })
}
let bridge
const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.headers.host !== host || req.headers['x-forwarded-proto'] !== 'https' ||
      req.headers['tailscale-user-login'] !== login) {
    res.writeHead(403).end('Use your own Tailscale account.')
    return
  }
  const path = req.url.split('?')[0]
  // The standalone picker is regenerated separately from the phone build.
  const pick = holidayPicks.get(path)
  if (pick && ['GET', 'HEAD'].includes(req.method)) {
    return readFile(new URL('../dist-gifs/holiday-picks/' + pick, import.meta.url)).then(data => {
      res.setHeader('Content-Type', types[extname(pick)])
      res.setHeader('Content-Length', data.length)
      res.end(req.method === 'HEAD' ? undefined : data)
    }, () => res.writeHead(404).end())
  }
  if (path === '/api/design') return design(req, res)
  if (path === '/api/wled' || path.startsWith('/api/wled/')) {
    req.url = path.slice('/api/wled'.length) || '/'
    return bridge(req, res)
  }
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file || !['GET','HEAD'].includes(req.method)) return res.writeHead(404).end()
  res.setHeader('Content-Type', file.type)
  if (file.type === 'application/zip') res.setHeader('Content-Disposition', 'attachment')
  if (file.type !== 'text/html') res.setHeader('Cache-Control', 'private, max-age=' + (path.startsWith('/assets/') ? 31536000 : 3600))
  res.setHeader('Vary', 'Accept-Encoding')
  const gzip = file.compressed && /\bgzip\b/.test(req.headers['accept-encoding'] || '')
  if (gzip) res.setHeader('Content-Encoding', 'gzip')
  const body = gzip ? file.compressed : file.data
  res.setHeader('Content-Length', body.length)
  res.end(req.method === 'HEAD' ? undefined : body)
})
installWled({ httpServer: server, middlewares: { use(_path, handle) { bridge = handle } } },
  { origin: 'https://' + host, createPlayback })
server.listen(47182, '127.0.0.1')
