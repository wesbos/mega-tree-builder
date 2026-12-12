import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effects, isArtwork } from '../src/wled/catalog.js'
import { makeSimulation } from '../src/wled/simulator.js'
import { liveFrame } from '../src/wled/output.js'

const characters = effects.filter(effect => effect.theme && effect.id !== -100)
const sim = (id, angle = 360, width = 24) => makeSimulation({ id, angle, width, height: 50, length: width * 50 })
const key = frame => Buffer.from(frame).toString('base64')

test('each character has a distinct animated pose and fits the front of a 24 × 50 tree', () => {
  assert.equal(characters.length, 21)
  const poses = new Set()
  for (const { id, name } of characters) {
    assert.ok(isArtwork(id))
    const full = sim(id)
    const half = sim(id, 180, 12)
    const first = full.frame(320).slice()
    poses.add(key(first))
    const front = half.frame(320)
    assert.ok(first.some(c => c > 180), name)
    for (let row = 0; row < 50; row++) {
      const line = first.subarray(row * 72, row * 72 + 72)
      assert.ok(!line.slice(0, 18).some(Boolean) && !line.slice(54).some(Boolean), name)
      assert.deepEqual(line.slice(18, 54), front.slice(row * 36, row * 36 + 36))
    }
    const frames = new Set(Array.from({ length: 30 }, (_, i) => key(full.frame(i * 120))))
    assert.ok(frames.size > 2, name)
    assert.deepEqual(full.frame(320), first)
    const live = liveFrame({ w: 24, h: 50, extra: 40 }, first, true, 1)
    assert.deepEqual(live.slice(3, 72), first.slice(0, 69))
    assert.equal(live.length, 3720)
  }
  assert.equal(poses.size, characters.length)
})

test('Pixel Parade visits the original cast once and loops every 90 seconds', () => {
  const parade = sim(-100)
  assert.ok(isArtwork(-100))
  const classics = characters.filter(c => c.theme !== 'Christmas')
  assert.equal(classics.length, 15)
  const cast = new Set(classics.map(({ id }) => key(sim(id).frame(320))))
  for (let i = 0; i < classics.length; i++) assert.ok(cast.delete(key(parade.frame(6000 * i + 320))))
  assert.equal(cast.size, 0)
  assert.equal(key(parade.frame(90320)), key(parade.frame(320)))
})
