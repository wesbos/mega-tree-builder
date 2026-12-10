import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import { once } from 'node:events'
import { controllerServer } from '../server/wled-ui.js'

test('private controller checks owner and origin, then forwards only WLED headers', async t => {
  async function listen(server) {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(() => server.close())
    return server.address().port
  }
  const calls = []
  const port = await listen(createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    calls.push({ url: req.url, body, headers: req.headers })
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.end('ok')
  }))
  const host = 'tree.example.ts.net', login = 'owner'
  const proxy = await listen(controllerServer({ host, login, ip: '127.0.0.1', port }))
  const headers = { host: host + ':8443', 'tailscale-user-login': login, 'x-forwarded-proto': 'https',
    cookie: 'ignore', authorization: 'ignore' }
  const origin = 'https://' + headers.host
  const url = 'http://127.0.0.1:' + proxy + '/json/state'
  const call = (extra, method = 'GET') => new Promise((resolve, reject) => {
    const req = request(url, { headers: { ...headers, ...extra }, method }, res => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data }))
    })
    req.on('error', reject)
    req.end(method === 'POST' ? '{}' : undefined)
  })
  for (const extra of [{host}, { 'tailscale-user-login': 'other' }, { 'x-forwarded-proto': 'http' },
    {origin:'https://another.site'}, {'sec-fetch-site':'cross-site'}])
    assert.equal((await call(extra)).status, 403)
  assert.equal((await call({}, 'POST')).status, 403)
  assert.equal(calls.length, 0)
  const response = await call({})
  assert.equal('access-control-allow-origin' in response.headers, false)
  assert.equal(response.data, 'ok')
  assert.equal((await call({origin}, 'POST')).status, 200)
  assert.equal(calls[1].body, '{}')
  assert.equal(calls[0].url, '/json/state')
  for (const key of ['cookie', 'authorization', 'tailscale-user-login', 'x-forwarded-proto'])
    assert.equal(calls[0].headers[key], undefined)
})
