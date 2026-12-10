import { samplingLayout, frameOffsets } from './catalog.js'

export function createPlayer(onError) {
  let worker, raf = 0, paused = false, last = 0, elapsed = 0, pending = false
  function stop() {
    worker?.terminate()
    worker = null
    cancelAnimationFrame(raf)
    last = elapsed = 0
    pending = false
  }
  function tick(now) {
    if (!worker || paused) return
    raf = requestAnimationFrame(tick)
    if (pending || (last && now - last < 1000 / 30)) return
    // Start where we left off after a tab was hidden or a frame took a long time.
    if (last) elapsed += Math.min(now - last, 100)
    last = now
    pending = true
    worker.postMessage({ time: elapsed })
  }
  function start(settings, strands, rows, skip, draw) {
    stop()
    if (!settings) return
    const layout = samplingLayout(strands, rows)
    let offsets
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    worker.onerror = event => {
      stop()
      onError(event.message || 'The effect worker stopped.')
    }
    worker.onmessage = ({ data }) => {
      if (data.error) {
        stop()
        onError(data.error)
        return
      }
      offsets ??= frameOffsets(strands, rows, skip, layout, data.matrix)
      draw(data.rgb, offsets)
      pending = false
    }
    pending = true
    worker.postMessage({ time: 0, settings: { ...settings, ...layout } })
    if (!paused) raf = requestAnimationFrame(tick)
  }
  return { start, stop, pause(value) {
    paused = value
    cancelAnimationFrame(raf)
    last = 0
    if (!paused && worker) raf = requestAnimationFrame(tick)
  } }
}
