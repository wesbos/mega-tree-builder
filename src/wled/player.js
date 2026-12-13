import { samplingLayout, frameOffsets, previewShift } from './catalog.js'

export function createPlayer(onError) {
  let redraw, worker, raf = 0, paused = false, last = 0, elapsed = 0, pending = false
  function stop() {
    worker?.terminate()
    redraw = null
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
    const layout = settings.drawing || samplingLayout(strands, rows)
    let offsets, latest, shift = settings.shift || 0
    redraw = value => {
      shift = value
      offsets = null
      if (latest) paint(latest)
    }
    function paint(data) {
      offsets ??= frameOffsets(strands, rows, skip, layout, data.matrix,
        previewShift(settings.id, shift, strands, settings.angle))
      draw(data.rgb, offsets, data.star)
    }
    if (settings.drawing) {
      latest = { matrix: true, rgb: settings.drawing.rgb }
      redraw = () => paint(latest)
      redraw()
      return
    }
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
      pending = false
      if (paused && latest) return
      latest = data
      paint(data)
    }
    pending = true
    worker.postMessage({ time: 0, settings: { ...settings, ...layout } })
    if (!paused) raf = requestAnimationFrame(tick)
  }
  return { start, stop, rotate(shift) { redraw?.(shift) }, refreshDrawing() { if (!worker) redraw?.() }, pause(value) {
    paused = value
    cancelAnimationFrame(raf)
    last = 0
    if (!paused && worker) raf = requestAnimationFrame(tick)
  } }
}
