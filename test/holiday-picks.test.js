import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auditionFrame } from '../scripts/holiday-auditions/render.js'
import { gifLibrary, gifCommand } from '../src/wled/gif-library.js'
import { liveFrame } from '../src/wled/output.js'
import { makeSimulation } from '../src/wled/simulator.js'

const device = { w: 24, h: 50, extra: 40, trees: [0, 2, 3], star: 1 }
const numbers = [1, 2, 6, 8, 10, 11, 12, 16, 17, 18, 19, 21]

test('holiday presets use one GIF with a separate animated star', () => {
  for (const [index, number] of numbers.entries()) {
    const gif = gifLibrary.find(g => g.preset === 42 + index)
    assert.equal(gif.id, -300 - number)
    const { seg } = gifCommand(device, gif)
    assert.equal(seg.filter(s => s.fx === 53).length, 1)
    const star = seg.find(s => s.id === 1)
    assert.ok(star.fx > 0 && star.fx === gif.star.fx)
    assert.deepEqual(star.col, gif.star.col)
  }
})

test('holiday streams match all 24 poses of each selected preview, including the 40 star LEDs', () => {
  for (const number of numbers) {
    const gif = gifLibrary.find(g => g.id === -300 - number)
    const sim = makeSimulation({ id: gif.id, width: 24, height: 50, angle: 360 })
    const stars = new Set()
    for (let i = 0; i <= 24; i++) {
      const ms = i * gif.step * 10
      const frame = liveFrame(device, sim.frame(ms), sim.matrix, gif.shift, sim.star)
      assert.deepEqual(frame, auditionFrame(number, ms), gif.file + ' at ' + ms)
      stars.add(Buffer.from(sim.star).toString('hex'))
    }
    assert.ok(stars.size > 1, gif.file)
  }
})
