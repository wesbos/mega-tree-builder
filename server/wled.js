import { createSocket } from 'node:dgram'
import { isIPv4 } from 'node:net'
import { effects } from '../src/wled/catalog.js'
import { describeController, nativeCommand } from '../src/wled/output.js'

// WLED can bypass color gamma for realtime input. Match its native RGB
// transfer curve only in that case, without altering the cached source frame.
export function streamGamma(cfg) {
  const exponent = cfg.light?.gc?.col
  if (!cfg.if?.live?.['no-gc'] || !Number.isFinite(exponent) || exponent <= 1 || exponent > 3) return null
  return Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255) ** exponent))
}

export function ddpPackets(frame, gamma = null) {
  const packets = []
  for (let i = 0; i < frame.length; i += 1440) {
    const rgb = frame.subarray(i, i + 1440)
    const header = Buffer.from([i + rgb.length === frame.length ? 0x41 : 0x40, 0, 0x0b, 1, 0, 0, 0, 0, 0, 0])
    header.writeUInt32BE(i, 4)
    header.writeUInt16BE(rgb.length, 8)
    const packet = Buffer.concat([header, rgb])
    if (gamma) {
      for (let j = header.length; j < packet.length; j++) packet[j] = gamma[packet[j]]
    }
    packets.push(packet)
  }
  return packets
}

export function installWled(server, { origin, createPlayback } = {}) {
  const host = process.env.WLED_IP || '192.168.1.188'
  if (!isIPv4(host)) throw Error('WLED_IP must be an IPv4 address.')
  let socket, frameBytes = 0, gamma = null
  async function send(frame) {
    socket ??= createSocket('udp4')
    await Promise.all(ddpPackets(frame, gamma).map(packet => new Promise((resolve, reject) =>
      socket.send(packet, 4048, host, error => error ? reject(error) : resolve()))))
  }
  const playback = createPlayback?.(send)
  server.httpServer?.once('close', () => { playback?.clear(); socket?.close() })
  async function api(path, command) {
    const response = await fetch('http://' + host + '/json' + path, {
      signal: AbortSignal.timeout(origin && !command ? 8000 : 4000), redirect: 'error',
      ...(command && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(command) }),
    })
    if (!response.ok) throw Error('WLED returned HTTP ' + response.status)
    return response.json()
  }
  async function brightness(command) {
    const response = await api('/state', command)
    const state = response.state ?? response
    if (!Number.isInteger(state.bri) || typeof state.on !== 'boolean') throw Error('WLED did not return brightness.')
    return { on: state.on, brightness: state.on ? Math.max(1, Math.round(state.bri * 100 / 255)) : 0 }
  }
  async function read() {
    const device = describeController(await api(''))
    return { ...device, host: origin ? new URL(origin).hostname + ':8443' : host }
  }
  server.middlewares.use('/api/wled', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    const reply = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)) }
    const authority = req.headers.host
    const allowedHost = origin ? 'https://' + authority === origin : /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(authority)
    if (!allowedHost ||
        req.headers['x-tree-builder'] !== '1' ||
        (req.method === 'POST' && req.headers.origin !== (origin || 'http://' + authority)))
      return reply(403, { error: 'Use the authorized Mega Tree Builder.' })
    try {
      if (req.method === 'GET' && req.url === '/brightness') return reply(200, await brightness())
      if (req.method === 'GET' && req.url === '/') return reply(200, await read())
      if (req.method !== 'POST') return reply(405, { error: 'Unsupported method.' })
      const parts = []
      let size = 0
      for await (const part of req) {
        size += part.length
        if (size > (playback && req.url === '/look' ? 8388608 : 24576)) return reply(413, { error: 'Frame too large.' })
        parts.push(part)
      }
      const body = Buffer.concat(parts)
      if (req.url === '/brightness') {
        const { brightness: percent } = JSON.parse(body)
        if (!Number.isInteger(percent) || percent < 0 || percent > 100)
          return reply(400, { error: 'Brightness must be a whole percent.' })
        const command = percent === 0 ? { on: false } : { on: true, bri: Math.round(percent * 255 / 100) }
        return reply(200, await brightness({ ...command, v: true, tt: 0 }))
      }
      if (playback && ['/frame', '/look', '/stop', '/keepalive'].includes(req.url)) {
        playback.control(req.headers['x-tree-session'], Number(req.headers['x-tree-sequence']), req.url, body)
        res.statusCode = 204
        return res.end()
      }
      if (req.url === '/frame') {
        if (!frameBytes || body.length !== frameBytes) throw Error('Reconnect before streaming.')
        await send(body)
        return reply(204)
      }
      if (req.url === '/start') {
        const device = await read()
        const cfg = await api('/cfg')
        const live = cfg.if?.live
        if (!live?.en || live.mso || live.maxbri || live.offset || live.dmx?.addr !== 1)
          throw Error('Check WLED realtime input, mapping, offset and brightness overrides.')
        if (!device.on) throw Error('Turn on WLED before streaming.')
        if (device.live) throw Error('WLED is receiving live data. Stop that source first.')
        if (playback) device.session = playback.start(device)
        gamma = streamGamma(cfg)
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
        (origin ? 'The Mac cannot reach WLED. Check the controller connection and retry.' : 'Cannot reach WLED at ' + host + '. Check the network and retry.') : error.message })
    }
  })
}
