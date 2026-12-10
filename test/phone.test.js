import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayback } from '../server/playback.js'
import { installedTree as defaults, defaults as sample, restoreBuild, calculate } from '../src/model.js'

const device = { w: 24, h: 50, extra: 40 }
test('fresh builds match the installed frame and WLED matrix', () => {
  const m = calculate(defaults)
  assert.deepEqual([defaults.height, defaults.base, defaults.top, defaults.pitch, defaults.angle], [47.77, 31.85, 10, 1, 360])
  assert.deepEqual([defaults.strands, m.perStrand, m.total], [device.w, device.h, 1240])
  assert.equal(m.total - m.treePixels, device.extra)
})

test('Mac playback keeps moving through a phone dropout and expires after 45 seconds', async t => {
  let now = 0
  const frames = []
  const p = createPlayback(frame => frames.push(frame), () => now)
  t.after(p.clear)
  const key = p.start(device)
  const look = { id: -2, shift: 0, angle: 360, version: 1 }
  assert.throws(() => p.control('wrong', 1, '/stop'))
  assert.throws(() => p.start(device))
  p.control(key, 1, '/look', JSON.stringify(look))
  await p.tick()
  now = 18000
  await p.tick()
  assert.notDeepEqual(frames[0], frames[1])
  assert.equal(frames[1].length, 3720)
  p.control(key, 2, '/look', JSON.stringify({ ...look, paused: true }))
  now += 15000
  await p.tick()
  assert.deepEqual(frames[1], frames[2])
  p.control(key, 3, '/keepalive')
  now += 44000
  await p.tick()
  assert.equal(frames.length, 4)
  now += 1001
  await p.tick()
  assert.equal(frames.length, 4)
  assert.throws(() => p.control(key, 4, '/keepalive'), /expired/)
})

test('latest phone frame wins and explicit stop releases the tree', async t => {
  const sent = []
  const p = createPlayback(frame => sent.push(frame))
  t.after(p.clear)
  const key = p.start(device)
  p.control(key, 2, '/frame', Buffer.alloc(3720, 12))
  p.control(key, 1, '/frame', Buffer.alloc(3720, 40))
  await p.tick()
  assert.equal(sent[0][0], 12)
  p.control(key, 3, '/stop')
  await p.tick()
  assert.equal(sent.length, 1)
  assert.notEqual(p.start(device), key)
})

test('only migrate the previous default size once, preserving user settings', () => {
  const saved = { params: { ...sample, watts: 750 }, artworkOffsets: { '-101': 11 }, brightness: 30 }
  assert.deepEqual(restoreBuild(saved), { ...saved, params: { ...defaults, watts: 750 } })
  const custom = { params: { ...sample, base: 42 } }
  assert.equal(restoreBuild(custom), custom)
  const deliberate = { ...saved, installedSizeVersion: 1 }
  assert.equal(restoreBuild(deliberate), deliberate)
})
