import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effects, frameOffsets, samplingLayout, previewShift } from '../src/wled/catalog.js'
import { describeController, nativeCommand, isNative, liveFrame } from '../src/wled/output.js'
import { ddpPackets, streamGamma } from '../server/wled.js'

const fixture = {
  info: { leds: { matrix: { w: 26, h: 50 }, count: 1340 }, ver: '0.15.4' },
  state: { on: true, bri: 128, seg: [
    { id: 3, start: 0, stop: 26, startY: 0, stopY: 50, fx: 9 },
    { id: 6, start: 1300, stop: 1340 },
  ] },
  effects: { 9: 'Rainbow', 77: 'Meteor Smooth', 122: 'Scrolling Text' },
}
const device = describeController(fixture)
const find = id => effects.find(effect => effect.id === id)

test('targets physical segment IDs, preserves power and excludes star unless requested', () => {
  assert.equal(device.brightness, 50)
  assert.equal(device.extra, 40)
  const command = nativeCommand(device, find(9), false)
  assert.deepEqual(command.seg.map(s => s.id), [3])
  assert.equal(command.seg[0].fx, 9)
  assert.deepEqual(Object.keys(command).sort(), ['on', 'seg', 'v'])
  assert.deepEqual(nativeCommand(device, find(9), true).seg.map(s => s.id), [3, 6])
  assert.throws(() => describeController({ ...fixture, state: { seg: [] } }))
})
test('rejects firmware mismatches, custom effects and name-changing text', () => {
  for (const id of [-1, 77, 122, 219]) {
    assert.equal(isNative(device, find(id)), false)
    assert.throws(() => nativeCommand(device, find(id), false))
  }
})
test('stream preserves matrix order and unwinds 1D serpentine strands', () => {
  const d = { w: 2, h: 3, extra: 1 }
  const rgb = Uint8Array.from([1,2,3,4,5,6].flatMap(v => [v,0,0]))
  assert.deepEqual([...liveFrame(d, rgb, true)], [...rgb, 255, 219, 165])
  assert.deepEqual([...liveFrame(d, rgb, false)].filter((_,i) => i % 3 === 0), [3,4,2,5,1,6,255])
})
test('1340 RGB pixels fit three DDP packets, with push only on the last packet', () => {
  const rgb = Buffer.from(Array.from({ length: 4020 }, (_, i) => i % 256))
  const packets = ddpPackets(rgb)
  assert.deepEqual(packets.map(p => p[0]), [0x40, 0x40, 0x41])
  assert.deepEqual(packets.map(p => p.readUInt32BE(4)), [0, 1440, 2880])
  assert.deepEqual(packets.map(p => p.readUInt16BE(8)), [1440, 1440, 1140])
  assert.deepEqual(Buffer.concat(packets.map(p => p.subarray(10))), rgb)
})

test('local bridge sends only validated native commands and checks confirmation', async t => {
  const { installWled } = await import('../server/wled.js')
  const { Readable } = await import('node:stream')
  let handle, posted
  installWled({ middlewares: { use(path, fn) { handle = fn } } })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (!options.body) return Response.json(fixture)
    assert.ok(url.endsWith('/json/state'))
    posted = JSON.parse(options.body)
    return Response.json({ on: true, seg: posted.seg })
  })
  async function send(id, origin = 'http://127.0.0.1:5173') {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ id, star: false, bri: 255 }))]), {
      url: '/effect', method: 'POST', headers: { host: '127.0.0.1:5173', origin, 'x-tree-builder': '1' },
    })
    const res = { setHeader() {}, end(data) { this.data = JSON.parse(data) } }
    await handle(req, res)
    return res
  }
  assert.equal((await send(9, 'https://example.com')).statusCode, 403)
  assert.equal((await send(77)).statusCode, 502)
  assert.equal(posted, undefined)
  assert.equal((await send(9)).data.current, 'Rainbow')
  assert.deepEqual(posted, nativeCommand(device, find(9), false))
})

test('three GPIO panels tile the matrix in spatial order while the star stays independent', () => {
  const seg = [
    { id: 0, start: 0, stop: 8, startY: 0, stopY: 50, fx: 9 },
    { id: 1, start: 1300, stop: 1340 },
    { id: 2, start: 8, stop: 17, startY: 0, stopY: 50, fx: 9 },
    { id: 3, start: 17, stop: 26, startY: 0, stopY: 50, fx: 9 },
  ]
  const read = () => describeController({ ...fixture, state: { ...fixture.state, seg } })
  const split = read()
  assert.deepEqual(nativeCommand(split, find(9), false).seg.map(s => s.id), [0, 2, 3])
  assert.deepEqual(nativeCommand(split, find(9), true).seg.map(s => s.id), [0, 2, 3, 1])
  assert.equal(split.current, 'Rainbow')
  seg[3].fx = 1
  assert.equal(read().current, 'Mixed effects')
  for (const start of [16, 18]) {
    seg[3].start = start
    assert.throws(read)
  }
  seg[3].start = 17
  seg[3].stopY = 49
  assert.throws(read)
})

test('preview and stream rotate the same whole strands without moving the star', () => {
  const w = 24, h = 50
  const rgb = Uint8Array.from({ length: 3 * w * h }, (_, i) => i % 251)
  const layout = samplingLayout(w, h)
  for (const matrix of [true, false]) {
    const d = { w, h, extra: 40 }
    const original = liveFrame(d, rgb, matrix)
    for (const shift of [-25, -1, 0, 1, 9, 10, 11, 24, 49]) {
      const output = liveFrame(d, rgb, matrix, shift)
      const preview = frameOffsets(w, h, 1, layout, matrix, previewShift(53, shift, w, 360))
      for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
        const dest = 3 * (y * w + x)
        const src = 3 * (y * w + (x - shift + 3 * w) % w)
        assert.equal(output[dest], original[src])
        // The model's front strand 12 corresponds to physical column 22.
        const modelStrand = (x - 10 + w) % w
        assert.equal(output[dest], rgb[preview[modelStrand * h + h - 1 - y]])
      }
      assert.deepEqual(output.slice(w * h * 3), original.slice(w * h * 3))
    }
  }
})

test('the star marks physical +10 while preview rotations stay relative to the audience', () => {
  for (const id of [-100, -101, 53, 122, -11]) {
    for (const shift of [9, 10, 11]) {
      assert.equal(previewShift(id, shift, 24, 360), shift - 10)
      assert.equal(previewShift(id, shift, 16, 180), shift - 10)
    }
  }
  assert.equal(previewShift(-2, 0, 24, 360), -10)
  assert.equal(previewShift(-2, 0, 16, 180), 0)
})

test('brightness reads and writes only master state, including off and invalid requests', async t => {
  const { installWled } = await import('../server/wled.js')
  const { Readable } = await import('node:stream')
  let handle
  const commands = []
  installWled({ middlewares: { use(path, fn) { handle = fn } } })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith('/json/state'))
    if (!options.body) return Response.json({ on: true, bri: 128 })
    const command = JSON.parse(options.body)
    commands.push(command)
    return Response.json({ state: { bri: 128, ...command } })
  })
  async function send(brightness) {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ brightness, seg: [0] }))]), {
      url: '/brightness', method: brightness === undefined ? 'GET' : 'POST',
      headers: { host: 'localhost', origin: 'http://localhost', 'x-tree-builder': '1' },
    })
    const res = { setHeader() {}, end(data) { this.data = JSON.parse(data) } }
    await handle(req, res)
    return res
  }
  assert.equal((await send()).data.brightness, 50)
  for (const invalid of [-1, 101, 0.5, '70']) assert.equal((await send(invalid)).statusCode, 400)
  assert.equal((await send(40)).data.brightness, 40)
  assert.equal((await send(0)).data.brightness, 0)
  assert.deepEqual(commands, [{ on: true, bri: 102, tt: 0, v: true }, { on: false, tt: 0, v: true }])
})

test('DDP matches native color gamma once and leaves held frames and packet headers intact', () => {
  const config = (col, bypass) => ({ light: { gc: { col } }, if: { live: { 'no-gc': bypass } } })
  assert.equal(streamGamma(config(2.2, false)), null)
  assert.equal(streamGamma(config(1, true)), null)
  assert.equal(streamGamma({}), null)
  const gamma = streamGamma(config(2.2, true))
  const source = Buffer.alloc(3720, Buffer.from([255, 128, 0]))
  const original = Buffer.from(source)
  const raw = ddpPackets(source)
  const corrected = ddpPackets(source, gamma)
  assert.deepEqual(source, original)
  assert.deepEqual(ddpPackets(source, gamma), corrected)
  for (const [i, packet] of corrected.entries()) {
    assert.deepEqual(packet.subarray(0, 10), raw[i].subarray(0, 10))
    assert.deepEqual([...packet.subarray(10, 13)], [255, 56, 0])
    assert.deepEqual([...packet.subarray(-3)], [255, 56, 0])
  }
})
