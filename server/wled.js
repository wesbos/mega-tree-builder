import { createSocket } from 'node:dgram'
import { isIPv4 } from 'node:net'
import { effects } from '../src/wled/catalog.js'
import { describeController, nativeCommand } from '../src/wled/output.js'

export function ddpPackets(frame) {
  const packets = []
  for (let i = 0; i < frame.length; i += 1440) {
    const rgb = frame.subarray(i, i + 1440)
    const header = Buffer.from([i + rgb.length === frame.length ? 0x41 : 0x40, 0, 0x0b, 1, 0, 0, 0, 0, 0, 0])
    header.writeUInt32BE(i, 4)
    header.writeUInt16BE(rgb.length, 8)
    packets.push(Buffer.concat([header, rgb]))
  }
  return packets
}

export function installWled(server) {
  const host = process.env.WLED_IP || '192.168.1.188'
  if (!isIPv4(host)) throw Error('WLED_IP must be an IPv4 address.')
  let socket, frameBytes = 0
  server.httpServer?.once('close', () => socket?.close())
  async function api(path, command) {
    const response = await fetch('http://' + host + '/json' + path, {
      signal: AbortSignal.timeout(4000), redirect: 'error',
      ...(command && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(command) }),
    })
    if (!response.ok) throw Error('WLED returned HTTP ' + response.status)
    return response.json()
  }
  async function read() {
    const device = describeController(await api(''))
    return { ...device, host }
  }
  server.middlewares.use('/api/wled', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    const reply = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)) }
    const authority = req.headers.host
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(authority) ||
        req.headers['x-tree-builder'] !== '1' ||
        (req.method === 'POST' && req.headers.origin !== 'http://' + authority))
      return reply(403, { error: 'Use the local Mega Tree Builder.' })
    try {
      if (req.method === 'GET' && req.url === '/') return reply(200, await read())
      if (req.method !== 'POST') return reply(405, { error: 'Unsupported method.' })
      const parts = []
      let size = 0
      for await (const part of req) {
        size += part.length
        if (size > 24576) return reply(413, { error: 'Frame too large.' })
        parts.push(part)
      }
      const body = Buffer.concat(parts)
      if (req.url === '/frame') {
        if (!frameBytes || body.length !== frameBytes) throw Error('Reconnect before streaming.')
        socket ??= createSocket('udp4')
        await Promise.all(ddpPackets(body).map(packet => new Promise((resolve, reject) =>
          socket.send(packet, 4048, host, error => error ? reject(error) : resolve()))))
        return reply(204)
      }
      if (req.url === '/start') {
        const device = await read()
        const live = (await api('/cfg')).if?.live
        if (!live?.en || live.mso || live.maxbri || live.offset || live.dmx?.addr !== 1)
          throw Error('Check WLED realtime input, mapping, offset and brightness overrides.')
        if (!device.on) throw Error('Turn on WLED before streaming.')
        if (device.live) throw Error('WLED is receiving live data. Stop that source first.')
        frameBytes = (device.w * device.h + device.extra) * 3
        return reply(200, device)
      }
      if (req.url === '/effect') {
        const { id, star } = JSON.parse(body)
        const effect = effects.find(f => f.id === id)
        if (!effect) throw Error('Unknown effect.')
        const device = await read()
        if (device.live) throw Error('Wait for realtime input to end and try again.')
        const command = nativeCommand(device, effect, star === true)
        const response = await api('/state', command)
        const result = response.state ?? response
        if (!result.on || !command.seg.every(s => result.seg?.some(r => r.id === s.id && r.fx === id && r.on)))
          throw Error('WLED did not confirm the requested effect. Refresh to check.')
        return reply(200, { ...device, current: effect.name, on: result.on })
      }
      reply(404, { error: 'Unknown WLED action.' })
    } catch (error) {
      reply(502, { error: error.name === 'TimeoutError' || error instanceof TypeError ?
        'Cannot reach WLED at ' + host + '. Check the network and retry.' : error.message })
    }
  })
}
