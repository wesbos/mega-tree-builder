import test from 'node:test'
import assert from 'node:assert/strict'
import { validateDesign } from '../server/design.js'
import { designPixels } from '../src/design.js'

const design = { declined: false, palette: Array(8).fill('ff8833'), rows: ['A...........', ...Array(24).fill('............')] }

test('only accept complete non-empty art with valid colors and rows', () => {
  assert.ok(validateDesign(design))
  for (const diff of [{ declined: true }, { rows: [] }, { palette: Array(8).fill('bad') },
    { rows: Array(25).fill('............') }, { rows: Array(25).fill('X...........') }])
    assert.equal(validateDesign({ ...design, ...diff }), false)
})

test('each logical pixel covers two rows on the front, optionally mirrored around the tree', () => {
  const front = designPixels(design), both = designPixels(design, true)
  assert.equal(front.length, 3600)
  assert.equal(front.filter(Boolean).length, 6)
  assert.equal(both.filter(Boolean).length, 12)
  for (const i of [6, 30]) {
    assert.deepEqual([...front.slice(i * 3, i * 3 + 3)], [255, 136, 51])
    assert.equal(both[(i + 12) * 3], 255)
  }
})
