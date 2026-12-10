import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDrawing, drawingPixels, stroke, drawingId } from '../src/wled/drawing.js'
import { frameOffsets, previewShift, frontOffset } from '../src/wled/catalog.js'
import { liveFrame } from '../src/wled/output.js'

const red = [255, 0, 0]
const count = drawing => drawing.rgb.filter(Boolean).length

test('continuous brush strokes follow the cone seam only in the 3D view', () => {
  for (const wrap of [true, false]) {
    const art = createDrawing()
    stroke(art, { x: 23, y: 4 }, { x: 0, y: 4 }, red, 1, wrap)
    assert.equal(count(art), wrap ? 2 : 24)
  }
})
test('brush and eraser clip at grid edges and skip unchanged pixels', () => {
  const art = createDrawing(), p = { x: 0, y: 0 }
  assert.ok(stroke(art, p, p, red, 3, false))
  assert.equal(count(art), 3)
  assert.equal(stroke(art, p, p, red, 3, false), false)
  stroke(art, p, p, [0,0,0], 3, false)
  assert.equal(count(art), 0)
})
test('the preview and live stream agree on drawing orientation and preserve star pixels', () => {
  const art = createDrawing(), p = { x: 12, y: 1 }
  stroke(art, p, p, red, 1, true)
  const indexes = frameOffsets(24, 50, 1, art, true, previewShift(drawingId, frontOffset, 24, 360))
  assert.equal(art.rgb[indexes[12 * 50 + 48]], 255)
  const frame = liveFrame({ w: 24, h: 50, extra: 40 }, art.rgb, true, frontOffset)
  assert.equal(frame[(24 + 22) * 3], 255)
  assert.deepEqual([...frame.slice(-3)], [255, 219, 165])
  const scaled = drawingPixels(art, 48, 100)
  assert.equal(scaled[(2 * 48 + 24) * 3], 255)
  assert.equal(scaled.filter(Boolean).length, 4)
})
