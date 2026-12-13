import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gifLibrary, installedGifs, gifCommand, pixelParade } from '../src/wled/gif-library.js'
import { treeLooks, treeLookSimulation } from '../src/wled/tree-looks.js'
import { makeSimulation } from '../src/wled/simulator.js'

const device = { w: 24, h: 50, effects: { 53: 'Image' }, trees: [0, 2, 3], star: 1 }
test('each installed animation has its own filename, preset and source', () => {
  for (const key of ['id', 'file', 'preset']) assert.equal(new Set(gifLibrary.map(g => g[key])).size, gifLibrary.length)
  assert.deepEqual(new Set([...gifLibrary, pixelParade].map(g => g.id)), new Set(treeLooks.map(look => look.id)))
  for (const g of gifLibrary) {
    assert.match(g.file, /^mt-[a-z]+\.gif$/)
  }
  assert.equal(gifLibrary.find(g => g.id === -2).preset, 2)
})
test('Pixel Parade reuses the classic character presets in preview order without a duplicate GIF', () => {
  assert.equal(pixelParade.preset, 12)
  assert.ok(!gifLibrary.some(g => g.id === -100 || g.preset === 12 || g.file === 'mt-parade.gif'))
  const { ps, dur, transition, repeat } = pixelParade.playlist
  assert.deepEqual(ps, [13, 18, 23, 14, 19, 24, 15, 20, 25, 16, 21, 26, 17, 22, 27])
  assert.deepEqual(dur, Array(15).fill(60))
  assert.deepEqual(transition, Array(15).fill(0))
  assert.equal(repeat, 0)
  const parade = treeLookSimulation('sprite-100', 24, 50)
  ps.forEach((preset, i) => {
    const { id } = gifLibrary.find(g => g.preset === preset)
    assert.deepEqual(parade.frame(i * 6000 + 320), treeLookSimulation('sprite' + id, 24, 50).frame(320))
  })
})
test('Singing Grinch plays from storage without renumbering installed presets', () => {
  const [grinch] = installedGifs(device, [{ name: 'mt-grinch.gif', size: 1234 }])
  assert.equal(gifLibrary.find(g => g.id === -14).preset, 30)
  assert.deepEqual([grinch.id, grinch.preset, grinch.shift], [-8, 31, 10])
  assert.equal(gifCommand(device, grinch).seg.find(s => s.id === 0).n, 'mt-grinch.gif')
})
test('only offer installed files on a matching matrix', () => {
  const files = [{ name: 'mt-candy.gif', size: 14932 }, { name: 'mt-pip.gif', size: 0 }]
  assert.deepEqual(installedGifs(device, files).map(g => g.id), [-2])
  assert.deepEqual(installedGifs({ ...device, w: 26 }, files), [])
  assert.deepEqual(installedGifs({ ...device, effects: {} }, files), [])
})
test('onboard GIF spans the tree, preserves global brightness and animates the star', () => {
  const cmd = gifCommand(device, gifLibrary[0])
  assert.equal(cmd.bri, undefined)
  assert.deepEqual(cmd.seg.slice(0, 2), [{ id: 2, stop: 0 }, { id: 3, stop: 0 }])
  const tree = cmd.seg[2], star = cmd.seg[3]
  assert.deepEqual([tree.id, tree.stop, tree.stopY, tree.fx, tree.n, tree.ix], [0,24,50,53,'mt-candy.gif',0])
  assert.deepEqual([star.id, star.fx, star.col[0]], [1,15,[255,9,39]])
})

test('each saved GIF has a moving star in both the WLED command and the stream', () => {
  for (const gif of gifLibrary) {
    const cmd = gifCommand(device, gif)
    const star = cmd.seg.find(s => s.id === 1)
    assert.ok(star.on && !star.frz && star.fx > 0 && star.fx !== 53, gif.file)
    assert.deepEqual(star.col, gif.star.col)
    assert.equal(gifCommand({ ...device, star: null }, gif).seg.length, 3)
    const sim = makeSimulation({ id: gif.id, width: 24, height: 50, angle: 360 })
    const frames = new Set()
    for (let time = 0; time < 3200; time += 100) {
      sim.frame(time)
      assert.equal(sim.star.length, 120)
      frames.add(Buffer.from(sim.star).toString('hex'))
    }
    assert.ok(frames.size > 1, gif.file)
  }
})

test('Pixel Parade changes star styles with the characters', () => {
  const sim = id => makeSimulation({ id, width: 24, height: 50, angle: 360 })
  const parade = sim(pixelParade.id)
  for (const [time, id] of [[0, -101], [6000, -121], [12000, -141], [90000, -101]]) {
    const character = sim(id)
    character.frame(250)
    parade.frame(time + 250)
    assert.deepEqual(parade.star, character.star)
  }
})

test('the phone bridge plays only an installed GIF and never accepts a supplied path', async t => {
  const { installWled } = await import('../server/wled.js')
  const { Readable } = await import('node:stream')
  let handle, posted
  installWled({ middlewares: { use(_, fn) { handle = fn } } })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/edit?list=/')) return Response.json([{ name: 'mt-pip.gif', size: 2035 }])
    if (options.body) {
      posted = JSON.parse(options.body)
      return Response.json({ on: true, seg: posted.seg })
    }
    return Response.json({
      info: { leds: { matrix: { w: 24, h: 50 }, count: 1240 }, ver: '16.0.1' },
      state: { on: true, bri: 13, seg: [
        { id: 0, start: 0, stop: 24, startY: 0, stopY: 50, fx: 53, n: 'mt-candy.gif' },
        { id: 1, start: 1200, stop: 1240, fx: 0 },
      ] }, effects: device.effects,
    })
  })
  async function send(id) {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ id, file: 'other.gif', bri: 200 }))]), {
      url: '/effect', method: 'POST', headers: { host: 'localhost', origin: 'http://localhost', 'x-tree-builder': '1' },
    })
    const res = { setHeader() {}, end(data) { this.data = JSON.parse(data) } }
    await handle(req, res)
    return res
  }
  assert.equal((await send(-1)).statusCode, 409)
  assert.equal(posted, undefined)
  const res = await send(-101)
  assert.equal(res.statusCode, 200)
  assert.equal(res.data.current, 'Pip the Penguin')
  assert.equal(res.data.brightness, 5)
  assert.equal(posted.seg[0].n, 'mt-pip.gif')
  assert.equal(posted.bri, undefined)
})

test('the bridge starts Pixel Parade by preset and waits for asynchronous confirmation', async t => {
  const { installWled } = await import('../server/wled.js')
  const { Readable } = await import('node:stream')
  let handle, posted
  installWled({ middlewares: { use(_, fn) { handle = fn } } })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/edit?list=/')) return Response.json([
      { name: 'presets.json', size: 31000 }, ...gifLibrary.map(g => ({ name: g.file, size: 1000 })),
    ])
    if (options.body) {
      posted = JSON.parse(options.body)
      return Response.json({ on: true, pl: -1 })
    }
    if (url.endsWith('/state')) return Response.json({ on: true, pl: 12 })
    return Response.json({
      info: { leds: { matrix: { w: 24, h: 50 }, count: 1200 }, ver: '16.0.1' },
      state: { on: true, bri: 128, seg: [{ id: 0, start: 0, stop: 24, startY: 0, stopY: 50, fx: 53, n: 'mt-pip.gif' }] },
      effects: device.effects,
    })
  })
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ id: -100, ps: 1 }))]), {
    url: '/effect', method: 'POST', headers: { host: 'localhost', origin: 'http://localhost', 'x-tree-builder': '1' },
  })
  const res = { setHeader() {}, end(data) { this.data = JSON.parse(data) } }
  await handle(req, res)
  assert.equal(res.statusCode, 200)
  assert.deepEqual(posted, { ps: 12, on: true, v: true })
  assert.equal(res.data.current, 'Pixel Parade')
})

test('Christmas loops have stable preset slots, move and repeat at the exported duration', () => {
  const ids = [-161, -162, -163, -164, -165, -166, -15, -16, -17, -18]
  for (const [index, id] of ids.entries()) {
    const spec = gifLibrary.find(g => g.id === id)
    assert.equal(spec.preset, 32 + index)
    const { pattern, name } = treeLooks.find(look => look.id === id)
    for (const [width, angle] of [[24, 360], [12, 180]]) {
      const sim = treeLookSimulation(pattern, width, 50, angle)
      const poses = new Set()
      for (let i = 0; i < spec.duration / spec.step; i++) {
        const time = Math.round(i * spec.step) * 10
        const frame = sim.frame(time).slice()
        assert.ok(frame.some(byte => byte > 180), name)
        assert.deepEqual(sim.frame(time + spec.duration * 10), frame, name)
        poses.add(Buffer.from(frame).toString('hex'))
      }
      assert.ok(poses.size >= 6, name)
    }
  }
})
