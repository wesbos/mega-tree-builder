// Share concurrent reads, but never let a read started before a write confirm it.
export function wledClient(host) {
  const pending = new Map()
  async function receive(path, command, timeout) {
    const response = await fetch('http://' + host + path, {
      signal: AbortSignal.timeout(timeout), redirect: 'error',
      headers: { Connection: 'close', ...(command && { 'Content-Type': 'application/json' }) },
      ...(command && { method: 'POST', body: JSON.stringify(command) }),
    })
    if (!response.ok) throw Error('WLED returned HTTP ' + response.status)
    return response.json()
  }
  function transient(error) {
    return error instanceof TypeError || error instanceof SyntaxError || error.name === 'TimeoutError'
  }
  async function read(path, timeout) {
    if (pending.has(path)) return pending.get(path)
    const task = receive(path, null, timeout).catch(error => {
      if (!transient(error)) throw error
      return receive(path, null, timeout)
    })
    pending.set(path, task)
    try { return await task }
    finally { if (pending.get(path) === task) pending.delete(path) }
  }
  return async function api(path, command) {
    if (path === '/files') return read('/edit?list=/', 3400)
    const url = '/json' + path
    if (!command) return read(url, 3200)
    pending.clear()
    try {
      return await receive(url, command, 4200)
    } catch (error) {
      if (!transient(error)) throw error
      // A missing reply does not mean the command failed. Check the result
      // without replaying a write that could restart an animation.
      try { return await receive('/json/state', null, 3000) }
      catch { throw Error('No confirmation from WLED. Refresh to check the tree.') }
    } finally { pending.clear() }
  }
}
