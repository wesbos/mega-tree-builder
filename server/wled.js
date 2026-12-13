import { wledClient } from './wled-client.js'
import { gifCommand, gifLibrary, installedGifs, pixelParade } from '../src/wled/gif-library.js'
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
  const api = wledClient(host)
  let catalog, files
  async function brightness(command) {
    const response = await api('/state', command)
    const state = response.state ?? response
    if (!Number.isInteger(state.bri) || typeof state.on !== 'boolean') throw Error('WLED did not return brightness.')
    if (command && (state.on !== command.on || (state.on && state.bri !== command.bri)))
      throw Error('WLED did not confirm this brightness. Refresh to check.')
    return { on: state.on, brightness: state.on ? Math.max(1, Math.round(state.bri * 100 / 255)) : 0 }
  }
  async function read(withFiles = false) {
    const data = await api(catalog ? '/si' : '')
    const key = [data.info.mac, data.info.ver, data.info.vid].join('/')
    if (catalog?.key !== key || data.info.uptime < catalog.uptime) {
      files = undefined
      catalog = { key, effects: data.effects ?? await api('/eff') }
    }
    catalog.uptime = data.info.uptime
    data.effects = catalog.effects
    const device = describeController(data)
    const tree = data.state.seg.find(s => s.id === device.trees[0])
    const playing = tree.fx === 53 && gifLibrary.find(g => g.file === tree.n)
    if (data.state.pl === pixelParade.preset) device.current = 'Pixel Parade'
    else if (playing) device.current = effects.find(e => e.id === playing.id)?.name ?? tree.n
    if (withFiles && device.w === 24 && device.h === 50 && device.effects[53]) {
      const stamp = [key, data.info.fs?.u, data.info.fs?.pmt].join('/')
      if (files?.stamp !== stamp || Date.now() >= files.until) {
        try {
          const list = await api('/files')
          const gifs = installedGifs(device, list)
          const parade = list.some(f => f.name === 'presets.json' && f.size > 0) &&
            pixelParade.playlist.ps.every(ps => gifs.some(g => g.preset === ps))
          files = { stamp, gifs, parade, until: Date.now() + 600000 }
        } catch { /* The controller may still be able to run native effects. */ }
      }
      if (files?.stamp === stamp) {
        device.gifs = files.gifs
        if (files.parade) device.parade = { id: pixelParade.id, shift: pixelParade.shift }
      }
    }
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
      if (req.method === 'GET' && req.url === '/') return reply(200, await read(true))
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
        const { id, star, auto, warm } = JSON.parse(body)
        const effect = effects.find(f => f.id === id)
        if (!effect) throw Error('Unknown effect.')
        const device = await read(true)
        if (device.live) throw Error('Wait for realtime input to end and try again.')
        if (auto && !device.on) return reply(409, { error: 'The tree is off. Raise the dimmer to turn it on.' })
        if (id === pixelParade.id && device.parade) {
          const response = await api('/state', { ps: pixelParade.preset, on: true, v: true })
          let state = response.state ?? response
          // WLED may acknowledge before it finishes loading the preset from flash.
          if (state.pl !== pixelParade.preset) {
            await new Promise(resolve => setTimeout(resolve, 250))
            state = await api('/state')
          }
          if (!state.on || state.pl !== pixelParade.preset)
            throw Error('WLED did not confirm the Pixel Parade playlist. Check preset 12.')
          return reply(200, { ...device, current: effect.name, on: true })
        }
        const gif = device.gifs?.find(g => g.id === id)
        if (gif) {
          const response = await api('/state', gifCommand(device, gif))
          const state = response.state ?? response
          if (!state.on || !state.seg?.some(s => s.id === device.trees[0] && s.fx === 53 && s.n === gif.file && s.on))
            throw Error('WLED did not confirm GIF playback. Refresh to check.')
          return reply(200, { ...device, trees: [device.trees[0]], current: effect.name, on: true })
        }
        if (id < 0 && !device.gifs) return reply(502, { error: 'WLED is online but its GIF list timed out. Refresh to retry.' })
        if (id === pixelParade.id) return reply(409, { error: 'Pixel Parade requires all 15 character GIFs and playlist 12.' })
        if (id < 0) return reply(409, { error: 'Saved GIF unavailable. Refresh WLED or stream the preview.' })
        const command = nativeCommand(device, effect, star === true)
        if (warm && id === 0) for (const segment of command.seg) segment.col = [[255, 184, 105]]
        const response = await api('/state', command)
        const result = response.state ?? response
        if (!result.on || !command.seg.every(s => result.seg?.some(r => r.id === s.id && r.fx === id && r.on)))
          throw Error('WLED did not confirm the requested effect. Refresh to check.')
        return reply(200, { ...device, current: effect.name, on: result.on })
      }
      reply(404, { error: 'Unknown WLED action.' })
    } catch (error) {
      reply(502, { error: error.name === 'TimeoutError' || error instanceof TypeError || error instanceof SyntaxError ?
        (origin ? 'The Mac lost contact with WLED after retrying. Check the tree’s Wi-Fi.' : 'Cannot reach WLED at ' + host + '. Check the network and retry.') : error.message })
    }
  })
}
