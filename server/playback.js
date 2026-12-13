import { randomUUID } from 'node:crypto'
import { effects } from '../src/wled/catalog.js'
import { makeSimulation } from '../src/wled/simulator.js'
import { treeLookSimulation } from '../src/wled/tree-looks.js'
import { liveFrame } from '../src/wled/output.js'

// A phone sends effect changes, not a continuous video feed. Hold a short lease
// across cellular handoffs, then release WLED if the controlling tab disappears.
export function createPlayback(send, clock = Date.now) {
  let active, timer, sending = false
  function clear() {
    active = null
    clearInterval(timer)
  }
  function current(key) {
    if (!active || active.key !== key) throw Error('Stream expired. Start streaming again.')
    return active
  }
  async function tick() {
    const s = active
    if (!s || clock() >= s.until) return clear()
    if (sending || (!s.sim && !s.frame)) return
    sending = true
    try {
      const now = clock()
      if (s.sim && (!s.frame || !s.paused)) {
        if (!s.paused) s.time += Math.min(150, now - s.last)
        s.last = now
        s.rgb = s.sim.frame(s.time)
        s.frame = liveFrame(s.device, s.rgb, s.sim.matrix, s.shift, s.sim.star)
      }
      await send(s.frame)
    } catch (error) {
      if (s === active) clear()
      console.error('Playback stopped', error.message)
    } finally { sending = false }
  }
  return {
    start(device) {
      if (active) throw Error('Another tab is streaming.')
      active = { key: randomUUID(), device, until: clock() + 45000, sequence: -1 }
      timer = setInterval(tick, 50)
      timer.unref()
      return active.key
    },
    control(key, sequence, path, body) {
      const s = current(key)
      if (!Number.isSafeInteger(sequence) || sequence <= s.sequence) return
      s.sequence = sequence
      if (path === '/stop') return clear()
      if (path === '/frame') {
        if (body.length !== (s.device.w * s.device.h + s.device.extra) * 3) throw Error('Wrong frame size.')
        s.sim = null
        s.frame = body
      } else if (path === '/look') {
        const { id, angle, staticPattern, cues, shift, paused, version } = JSON.parse(body)
        if (!effects.some(f => f.id === id) || !Number.isSafeInteger(shift) ||
            !Number.isSafeInteger(version) || !(angle > 0 && angle <= 360) ||
            (staticPattern && !['warm', 'aurora', 'candy'].includes(staticPattern)))
          throw Error('Invalid effect settings.')
        if (!s.sim || s.version !== version) {
          const { w, h } = s.device
          s.sim = staticPattern ? treeLookSimulation(staticPattern, w, h, angle) :
            makeSimulation({ id, angle, cues, width: w, height: h, length: w * h })
          s.version = version
          s.time = 0
          s.frame = s.rgb = null
          s.last = clock()
        }
        if (s.paused !== paused) s.last = clock()
        s.paused = !!(paused || staticPattern)
        s.shift = shift
        if (s.rgb) s.frame = liveFrame(s.device, s.rgb, s.sim.matrix, shift, s.sim.star)
      } else if (path !== '/keepalive') throw Error('Unknown playback command.')
      s.until = clock() + 45000
    },
    tick, clear,
  }
}
