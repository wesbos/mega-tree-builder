import assert from 'node:assert/strict'
import { test } from 'node:test'
import { wledClient } from '../server/wled-client.js'

test('simultaneous read requests share a retry on a truncated controller response', async t => {
  const api = wledClient('192.0.2.1')
  let reads = 0
  t.mock.method(globalThis, 'fetch', async () => ++reads === 1 ? new Response('{') : Response.json({ on: true }))
  const values = await Promise.all([api('/si'), api('/si')])
  assert.equal(reads, 2)
  assert.deepEqual(values, [{ on: true }, { on: true }])
  await api('/si')
  assert.equal(reads, 3)
})

test('lost command acknowledgement checks current state without replaying the command', async t => {
  const api = wledClient('192.0.2.1')
  const methods = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.ok(url.endsWith('/json/state'))
    methods.push(init.method ?? 'GET')
    if (init.body) throw new TypeError('socket closed')
    return Response.json({ on: true, bri: 128 })
  })
  assert.deepEqual(await api('/state', { on: true, bri: 128 }), { on: true, bri: 128 })
  assert.deepEqual(methods, ['POST', 'GET'])
})

test('do not retry a rejected command', async t => {
  const api = wledClient('192.0.2.1')
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 403 }))
  await assert.rejects(api('/state', { on: true }), /403/)
  assert.equal(fetch.mock.callCount(), 1)
})
