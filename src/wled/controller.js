import { syncBrightness } from './brightness.js'
import { drawingPixels } from './drawing.js'
import { isNative, liveFrame } from './output.js'

async function request(path = '', body, session) {
  const response = await fetch('/api/wled' + path, {
    method: body ? 'POST' : 'GET', body, signal: AbortSignal.timeout(path === '/effect' ? 22500 : path === '/start' || !path ? 15500 : 10000),
    keepalive: path === '/stop',
    headers: { 'X-Tree-Builder': '1', ...(session?.key && {
      'X-Tree-Session': session.key, 'X-Tree-Sequence': String(++session.sequence),
    }) },
  })
  if (response.status === 204) return
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Restart npm run dev to load the local WLED bridge.')
  const result = await response.json()
  if (!response.ok) throw Object.assign(Error(result.error || 'WLED request failed.'), { rejected: true })
  return result
}

export function mountController(selection) {
  const el = name => document.getElementById('wled-' + name)
  let device, busy = false, stream
  el('open').hidden = false
  const remote = !!document.querySelector('meta[name="tree-bridge"]')
  const auto = el('auto')
  const preference = localStorage.getItem('mega-tree-auto-send')
  auto.checked = preference === null ? remote : preference === 'true'
  let pending, timer, sending = false, leavingStream = false
  function cancelPending() {
    clearTimeout(timer)
    pending = null
  }
  auto.onchange = () => {
    localStorage.setItem('mega-tree-auto-send', String(auto.checked))
    if (!auto.checked) cancelPending()
    status()
    render()
  }
  if (remote) {
    el('link').href = 'https://' + location.hostname + ':8443/'
    el('link').hidden = false
  }
  function status(message = '', error = false) {
    el('status').textContent = message
    el('status').dataset.error = error
  }
  function render() {
    const { name, effect, settings } = selection()
    const gif = device?.gifs?.find(g => g.id === effect.id)
    const saved = device?.parade?.id === effect.id ? device.parade : gif
    const native = device && !settings.staticPattern && !settings.shift && isNative(device, effect)
    const live = !!stream
    el('open').dataset.live = live
    el('open').querySelector('span').textContent = live ? 'Live' : sending || pending ? 'Sending…' :
      el('status').dataset.error === 'true' ? 'Retry' : 'WLED'
    el('auto-row').hidden = live
    el('device').textContent = device ?
      (remote ? 'Via Tailscale' : device.host) + ' · v' + device.version + ' · ' + (device.on ? device.brightness + '% brightness' : 'Off') +
      '\n' + device.w + ' × ' + device.h + ' tree' + (device.trees.length > 1 ? ' (' + device.trees.length + ' sections)' : '') + (device.extra ? ' + ' + device.extra + ' star pixels' : '') +
      '\n' + (live ? (stream.look.paused ? 'Paused · ' : 'Streaming ') + stream.look.name : device.live ? 'Realtime input active' : 'Controller effect · ' + device.current)
      : busy ? 'Connecting…' : 'Controller offline'
    el('selected').textContent = name
    el('target').hidden = !native || live || !device.extra
    el('send').hidden = !(native || saved) || live
    el('send').textContent = gif ? 'Play saved GIF' : saved ? 'Play playlist' : 'Send to tree'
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
      saved ? (device.extra ? 'Plays on WLED with an animated star. Stream preview for the exact star timing.' :
        'Plays on WLED. You can close this tab.') +
        (saved.shift !== settings.shift || settings.cues?.length ? ' Stream for your current rotation or custom cues.' : '') :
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
    finally { busy = false; render(); if (pending) schedule() }
  }
  function refresh() {
    run(async () => {
      device = await request()
    })
  }
  el('panel').addEventListener('toggle', event => {
    if (event.newState === 'open' && !stream) refresh()
  })
  el('refresh').onclick = refresh
  function reconnect() {
    if (!document.hidden && !stream && el('panel').matches(':popover-open')) refresh()
  }
  window.addEventListener('online', reconnect)
  document.addEventListener('visibilitychange', reconnect)
  async function sendSelection(look, automatic) {
    const { effect, name, settings } = look
    const star = el('star').checked && !!device?.extra
    sending = true
    render()
    try {
      device = await request('/effect', JSON.stringify({
        id: effect.id, star, ...(automatic && { auto: true }), ...(settings.staticPattern === 'warm' && { warm: true }),
      }))
      const saved = device.parade?.id === effect.id || device.gifs?.some(g => g.id === effect.id)
      status(saved ? name + ' is playing from WLED storage.' : name + ' confirmed on ' + (star ? 'tree and star.' : 'tree.'))
    } finally { sending = false }
  }
  function needsStream(look) {
    return [53, 77, 122, 219].includes(look.effect.id) || !!look.settings.cues?.length
  }
  // Serialize changes and replace queued taps with the latest committed choice.
  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!pending || busy || stream) return
      const look = pending
      pending = null
      run(async () => {
        if (leavingStream) {
          leavingStream = false
          for (let i = 0; i < 6; i++) {
            await new Promise(resolve => setTimeout(resolve, 500))
            if (!auto.checked) return
            device = await request()
            if (!device.live) break
          }
        }
        if (pending || !auto.checked) return
        if (needsStream(look)) return startStream(true)
        return sendSelection(look, true)
      })
    }, 130)
  }
  el('send').onclick = () => {
    cancelPending()
    run(() => sendSelection(selection(), false))
  }
  function stop(error) {
    if (!stream) return
    clearTimeout(stream.timer)
    if (stream.key) request('/stop', '{}', stream).catch(() => {})
    stream.worker.terminate()
    stream = null
    status(error || 'Stream stopped. WLED resumes after its realtime timeout.', !!error)
    render()
  }
  el('stop').onclick = () => stop()
  window.addEventListener('pagehide', () => { cancelPending(); stop() })
  el('stream').onclick = () => {
    cancelPending()
    run(() => startStream(false))
  }
  async function startStream(automatic) {
    device = await request('/start', '{}')
    if (automatic && (!auto.checked || pending || !needsStream(selection()))) {
      if (device.session) await request('/stop', '{}', { key: device.session, sequence: 0 })
      return
    }
    const { w, h } = device
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    const session = stream = { automatic, worker, look: selection(), key: device.session, sequence: 0, version: 0 }
    let nextCheck = performance.now() + 1000
    // One worker request or frame upload at a time. A newer selection supersedes
    // any pending render, including a GIF that is still loading.
    let rendering
    function tick() {
      if (session !== stream) return
      const look = session.look
      const now = performance.now()
      const drawing = look.settings.drawing
      if (session.key && !drawing && ![53, 122].includes(look.settings.id)) {
        if (rendering !== look) {
          rendering = look
          look.version = ++session.version
        }
        const change = look.version + '/' + look.settings.shift + '/' + look.paused
        if (change !== session.sent) {
          return send(look, '/look', JSON.stringify({ ...look.settings, version: look.version, paused: look.paused }), change)
        }
        return idle()
      }
      if (drawing) {
        // Read the newest stroke at the existing DDP cadence. No worker restarts
        // or extra HTTP requests per pointer event, even during fast drags.
        rendering = look
        if (look.revision !== drawing.revision) {
          look.frame = liveFrame(device, drawingPixels(drawing, w, h), true, look.settings.shift)
          look.revision = drawing.revision
        }
        if (session.key && session.sent === look.frame) return idle()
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
          rendering.frame = liveFrame(device, data.rgb, data.matrix, rendering.settings.shift, data.star)
        }
        send(rendering)
      } catch (error) { stop(error.message) }
    }
    function idle() {
      if (performance.now() >= session.nextPing) return send(session.look, '/keepalive', '{}', session.sent)
      session.timer = setTimeout(tick, 40)
    }
    async function send(look, path = '/frame', body = look.frame, change = body) {
      const now = performance.now()
      try {
        await request(path, body, session)
        session.sent = change
        session.nextPing = performance.now() + 4000
        if (session.retry) { status('Reconnected.'); session.retry = undefined }
        if (session !== stream) return
        if (now >= nextCheck) {
          nextCheck = now + 12000
          request().then(result => {
            if (session !== stream) return
            if (!result.live || !result.on) stop('WLED did not detect the stream. Check UDP port 4048.')
            else status('WLED confirmed realtime input.')
          }).catch(error => {
            if (session === stream && !session.key) stop(error.message)
          })
        }
        session.timer = setTimeout(tick, Math.max(0, 50 - (performance.now() - now)))
      } catch (error) {
        if (session !== stream) return
        if (!session.key || error.rejected) return stop(error.message)
        session.retry ??= performance.now()
        if (performance.now() - session.retry > 42000) return stop('Connection lost. Start streaming again.')
        status('Connection interrupted. Retrying…')
        session.timer = setTimeout(tick, 800)
      }
    }
    tick()
  }
  return {
    commit() {
      // Initialization, hover, file imports and restoring saved parameters never call this.
      cancelPending()
      if (!auto.checked || (stream && !stream.automatic)) return
      const look = selection()
      if (look.settings.drawing) { if (stream?.automatic) stop(); return }
      if (stream) {
        if (needsStream(look)) return
        stop()
        leavingStream = true
      }
      pending = look
      schedule()
      render()
    },
    bindBrightness(apply) {
      return syncBrightness(request, apply, (state, result) => {
        const label = document.getElementById('brightness-sync')
        label.textContent = { synced: 'WLED', sending: 'Syncing…', offline: 'Preview only' }[state]
        label.dataset.state = state
        // A successful poll after a failed connection means the Mac can reach WLED again.
        if (!device && result && !busy) reconnect()
        if (device && result) {
          Object.assign(device, result)
          render()
        }
      })
    },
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
        if (look.source) look.frame = liveFrame(device, look.source.rgb, look.source.matrix, shift, look.source.star)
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
