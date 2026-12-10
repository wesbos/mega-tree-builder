// Only an explicit slider gesture writes to WLED. Opening a tab or restoring
// local settings must never change the physical tree.
export function syncBrightness(request, apply, report) {
  let revision = 0, pending, sending = false, reading = false, timer, dragging = false
  function accept(result) {
    if (!Number.isInteger(result.brightness)) return
    report('synced', result)
    if (!dragging) apply(result.on === false ? 0 : result.brightness)
  }
  async function read() {
    if (document.hidden || reading || sending || pending !== undefined || dragging) return
    const token = revision
    reading = true
    try {
      const result = await request('/brightness')
      if (token === revision) accept(result)
    } catch { if (token === revision) report('offline') }
    finally { reading = false }
  }
  async function write() {
    if (sending || pending === undefined) return
    const value = pending, token = revision
    pending = undefined
    sending = true
    try {
      const result = await request('/brightness', JSON.stringify({ brightness: value }))
      if (token === revision) accept(result)
    } catch { if (token === revision) report('offline') }
    finally {
      sending = false
      if (pending !== undefined) schedule()
    }
  }
  function schedule() {
    if (timer || sending) return
    timer = setTimeout(() => { timer = null; write() }, 80)
  }
  read()
  const interval = setInterval(read, 4000)
  document.addEventListener('visibilitychange', read)
  return {
    change(value) {
      revision++
      pending = value
      report('sending')
      schedule()
    },
    drag(value) { dragging = value },
    destroy() {
      clearInterval(interval)
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', read)
    },
  }
}
