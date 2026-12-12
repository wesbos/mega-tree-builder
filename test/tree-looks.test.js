import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effects, isArtwork } from '../src/wled/catalog.js'
import { liveFrame } from '../src/wled/output.js'
import { makeSimulation } from '../src/wled/simulator.js'
import { treeLookColor } from '../src/wled/tree-looks.js'

test('custom looks coexist with the WLED registry, including native Aurora', () => {
  const ids = effects.map(effect => effect.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(effects.filter(effect => effect.id < 0 && !effect.theme).length, 31)
  assert.equal(effects.find(effect => effect.name === 'Singing Grinch').id, -8)
  assert.equal(effects.find(effect => effect.name === 'Singing Christmas Monster').id, -11)
  assert.equal(effects.find(effect => effect.name === 'Aurora').id, 38)
  assert.equal(effects.filter(effect => effect.id >= 0).length, 216)
})

test('custom tree animations loop, move, and match the still looks on both wrap angles', () => {
  const width = 26, height = 50
  for (const angle of [180, 360]) {
    for (const [id, pattern, period] of [[-1, 'aurora', 14000], [-2, 'candy', 5200]]) {
      const sim = makeSimulation({ id, width, height, angle, length: width * height })
      assert.equal(sim.matrix, true)
      const first = sim.frame(0).slice()
      const rgb = treeLookColor(pattern, 1, -angle * Math.PI / 360)
      assert.deepEqual([...first.subarray(0, 3)], [rgb >> 16, (rgb >> 8) & 255, rgb & 255])
      assert.notDeepEqual(sim.frame(period / 2), first)
      assert.deepEqual(sim.frame(period), first)
    }
  }
})

test('holiday looks produce distinct, animated, repeatable matrix frames on partial and full cones', () => {
  for (const angle of [180, 270, 360]) {
    const width = 26, height = 50
    const frames = new Set()
    for (const id of [-3, -4, -5, -6, -7, -8, -9, -10, -11, -12]) {
      const sim = makeSimulation({ id, width, height, angle })
      const first = sim.frame(1000).slice()
      assert.equal(sim.matrix, true)
      assert.equal(first.length, 3 * width * height)
      assert.ok(first.some(byte => byte > 128))
      assert.notDeepEqual(sim.frame(4400), first)
      assert.deepEqual(sim.frame(1000), first)
      frames.add(Buffer.from(first).toString('base64'))
    }
    assert.equal(frames.size, 10)
  }
})

test('Monster mouth follows phoneme cues, rests between words and repeats the track', () => {
  const cues = [{ start: 200, end: 400, shape: 'ai' }, { start: 600, end: 800, shape: 'o' }]
  const sim = makeSimulation({ id: -11, width: 26, height: 50, angle: 360, cues })
  const mouth = time => sim.frame(time).slice(30 * 26 * 3, 38 * 26 * 3)
  assert.deepEqual(mouth(0), mouth(500))
  assert.deepEqual(mouth(250), mouth(1050))
  assert.notDeepEqual(mouth(0), mouth(250))
  assert.notDeepEqual(mouth(250), mouth(650))
})

test('snow builds a bank at the base and a garland stays lit after landing', () => {
  const width = 26, height = 50
  const snow = makeSimulation({ id: -5, width, height, angle: 360 })
  const base = time => snow.frame(time).slice(-width * 3)
  const icy = frame => frame.filter((value, i) => i % 3 === 2 && value > 180).length
  assert.ok(icy(base(10000)) > icy(base(0)))
  assert.ok(icy(base(15000)) < icy(base(10000)))
  const rings = makeSimulation({ id: -3, width, height, angle: 360 })
  const lowestRing = time => rings.frame(time).slice(-width * 3 * 5)
  assert.deepEqual(lowestRing(2300), lowestRing(5500))
})

test('monster eyes blink and one-strand rotation wraps across the 24-column seam', () => {
  const settings = { id: -11, width: 24, height: 50, angle: 360 }
  const sim = makeSimulation(settings)
  const frame = (time, shift = 0) => liveFrame({ w: 24, h: 50, extra: 0 }, sim.frame(time), true, shift)
  const eyes = time => frame(time).slice(17 * 72, 24 * 72)
  assert.notDeepEqual(eyes(500), eyes(0))
  assert.notDeepEqual(eyes(0), eyes(1300))
  const center = frame(625), rotated = frame(625, 1)
  assert.deepEqual(rotated, frame(625, -23))
  for (let i = 0; i < center.length; i += 72) {
    assert.deepEqual(center.slice(i, i + 69), rotated.slice(i + 3, i + 72))
    assert.deepEqual(center.slice(i + 69, i + 72), rotated.slice(i, i + 3))
  }
})

test('directional artwork gets rotation controls, repeating patterns do not', () => {
  for (const id of [-8, -11, 53, 82, 122, 186]) assert.ok(isArtwork(id))
  for (const id of [undefined, -2, -1, 9, 83, 84]) assert.ok(!isArtwork(id))
})

test('candy stripes use pure red and evergreen branches have no blue cast', () => {
  const frame = id => makeSimulation({ id, width: 24, height: 50, angle: 360 }).frame(1000)
  const colors = rgb => new Set(Buffer.from(rgb).toString('hex').match(/.{6}/g))
  assert.deepEqual(colors(frame(-2)), new Set(['ff0000', 'ffebd9']))
  const greens = [...colors(frame(-6))].filter(hex => hex.startsWith('00'))
  assert.ok(greens.length > 5)
  assert.ok(greens.every(hex => hex.endsWith('00')))
  assert.ok(colors(frame(-9)).has('00d200'))
})
