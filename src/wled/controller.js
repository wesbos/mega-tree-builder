import { drawingPixels } from './drawing.js'
import { isNative, liveFrame } from './output.js'

async function request(path = '', body) {
  const response = await fetch('/api/wled' + path, {
    method: body ? 'POST' : 'GET', body, signal: AbortSignal.timeout(9500),
    headers: { 'X-Tree-Builder': '1' },
  })
  if (response.status === 204) return
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Restart npm run dev to load the local WLED bridge.')
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'WLED request failed.')
  return result
}

export function mountController(selection) {
  const el = name => document.getElementById('wled-' + name)
  let device, busy = false, stream
  el('open').hidden = false
  function status(message = '', error = false) {
    el('status').textContent = message
    el('status').dataset.error = error
  }
  function render() {
    const { name, effect, settings } = selection()
    const native = device && !settings.staticPattern && !settings.shift && isNative(device, effect)
    const live = !!stream
    el('open').dataset.live = live
    el('open').querySelector('span').textContent = live ? 'Live' : 'WLED'
    el('device').textContent = device ?
      device.host + ' · v' + device.version + ' · ' + (device.on ? device.brightness + '% brightness' : 'Off') +
      '\n' + device.w + ' × ' + device.h + ' tree' + (device.trees.length > 1 ? ' (' + device.trees.length + ' sections)' : '') + (device.extra ? ' + ' + device.extra + ' star pixels' : '') +
      '\n' + (live ? (stream.look.paused ? 'Paused · ' : 'Streaming ') + stream.look.name : device.live ? 'Realtime input active' : 'Controller effect · ' + device.current)
      : busy ? 'Connecting…' : 'Controller offline'
    el('selected').textContent = name
    el('target').hidden = !native || live || !device.extra
    el('send').hidden = !native || live
    el('stream').hidden = live || !device
    el('stop').hidden = !live
    for (const id of ['refresh', 'star', 'send', 'stream']) el(id).disabled = busy
    el('refresh').hidden = live
    if (settings.drawing) {
      el('help').textContent = live ? 'Your strokes are live. Keep this tab open. Stop to resume the previous WLED effect.' :
        device ? 'Stream preview sends your drawing as you paint. The star stays warm white.' : ''
      return
    }
    el('help').textContent = live ? 'Choose an effect or use the playback buttons to update the tree. Hover to preview here. Keep this tab open.' :
      !device ? '' :
      (native ? 'Send runs on WLED and turns it on at its saved brightness. ' : '') +
      (native && device.trees.length > 1 ? 'Native effects repeat per section. ' : '') +
      'Stream spans the whole tree from this tab at controller brightness' + (device.extra ? ' with a warm white star.' : '.') +
      (native && effect.audio ? ' Native playback uses WLED’s audio input.' : '')
  }
  async function run(task) {
    if (busy || stream) return
    busy = true
    status()
    render()
    try { await task() }
    catch (error) { status(error.message, true) }
    finally { busy = false; render() }
  }
  function refresh() {
    run(async () => {
      device = null
      render()
      device = await request()
    })
  }
  el('panel').addEventListener('toggle', event => {
    if (event.newState === 'open' && !stream) refresh()
  })
  el('refresh').onclick = refresh
  el('send').onclick = () => run(async () => {
    const { effect, name } = selection()
    const star = el('star').checked && !!device.extra
    device = await request('/effect', JSON.stringify({ id: effect.id, star }))
    status(name + ' confirmed on ' + (star ? 'tree and star.' : 'tree.'))
  })
  function stop(error) {
    if (!stream) return
    clearTimeout(stream.timer)
    stream.worker.terminate()
    stream = null
    status(error || 'Stream stopped. WLED resumes after its realtime timeout.', !!error)
    render()
  }
  el('stop').onclick = () => stop()
  window.addEventListener('pagehide', () => stop())
  el('stream').onclick = () => run(async () => {
    device = await request('/start', '{}')
    const { w, h } = device
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    const session = stream = { worker, look: selection() }
    let nextCheck = performance.now() + 1000
    // One worker request or frame upload at a time. A newer selection supersedes
    // any pending render, including a GIF that is still loading.
    let rendering
    function tick() {
      if (session !== stream) return
      const look = session.look
      const now = performance.now()
      const drawing = look.settings.drawing
      if (drawing) {
        // Read the newest stroke at the existing DDP cadence. No worker restarts
        // or extra HTTP requests per pointer event, even during fast drags.
        rendering = look
        if (look.revision !== drawing.revision) {
          look.frame = liveFrame(device, drawingPixels(drawing, w, h), true, look.settings.shift)
          look.revision = drawing.revision
        }
        send(look)
      } else if (rendering !== look) {
        rendering = look
        look.time = 0
        look.last = now
        worker.postMessage({ time: 0, settings: { ...look.settings, width: w, height: h, length: w * h } })
      } else if (look.paused || look.settings.staticPattern) {
        // Keep DDP alive with the exact last frame, even for random effects.
        send(look)
      } else {
        look.time += now - look.last
        look.last = now
        worker.postMessage({ time: look.time })
      }
    }
    worker.onerror = () => { if (session === stream) stop('The stream worker failed.') }
    worker.onmessage = ({ data }) => {
      if (session !== stream) return
      if (rendering !== session.look) return tick()
      if (data.error) return stop(data.error)
      try {
        if (!rendering.paused || !rendering.frame) {
          rendering.source = data
          rendering.frame = liveFrame(device, data.rgb, data.matrix, rendering.settings.shift)
        }
        send(rendering)
      } catch (error) { stop(error.message) }
    }
    async function send(look) {
      const now = performance.now()
      try {
        await request('/frame', look.frame)
        if (session !== stream) return
        if (now >= nextCheck) {
          nextCheck = now + 12000
          request().then(result => {
            if (session !== stream) return
            if (!result.live || !result.on) stop('WLED did not detect the stream. Check UDP port 4048.')
            else status('WLED confirmed realtime input.')
          }).catch(error => { if (session === stream) stop(error.message) })
        }
        session.timer = setTimeout(tick, Math.max(0, 50 - (performance.now() - now)))
      } catch (error) { if (session === stream) stop(error.message) }
    }
    tick()
  })
  return {
    update() {
      const look = selection()
      if (!stream) status()
      else stream.look = look
      render()
    },
    rotateArtwork(shift) {
      // Remap the unshifted frame, even when paused, without resetting the clock.
      if (stream) {
        const look = stream.look
        look.settings.shift = shift
        if (look.source) look.frame = liveFrame(device, look.source.rgb, look.source.matrix, shift)
      }
      render()
    },
    pause(paused) {
      if (!stream) return
      stream.look.paused = paused
      stream.look.last = performance.now()
      render()
    },
  }
}
