import assert from 'node:assert/strict'
import { test } from 'node:test'
import { frameOffsets, samplingLayout } from '../src/wled/catalog.js'

test('serpentine strip turns at the tip, while adjacent matrix columns stay upright', () => {
  const layout = samplingLayout(3, 4)
  const addresses = matrix => [...frameOffsets(3, 4, 1, layout, matrix)].map(offset => offset / 3)
  assert.deepEqual(addresses(false), [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11])
  assert.deepEqual(addresses(true), [9, 6, 3, 0, 10, 7, 4, 1, 11, 8, 5, 2])
})

test('sampled builds preserve physical pixel addresses and stay inside the effect buffer', () => {
  const s = 26, rows = 1401, skip = 3
  for (const matrix of [false, true]) {
    const layout = samplingLayout(s, rows)
    const sampled = frameOffsets(s, rows, skip, layout, matrix)
    const full = frameOffsets(s, rows, 1, layout, matrix)
    assert.deepEqual(sampled, full.filter((_, i) => i % rows % skip === 0))
    const size = matrix ? layout.width * layout.height : layout.length
    assert.ok(sampled.every(offset => offset >= 0 && offset + 2 < size * 3))
  }
})
