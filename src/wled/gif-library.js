import { starEffect } from './star-effects.js'
import { holidayPicks } from './holiday-picks.js'
import { paradeScenes } from './characters/index.js'

// Times are in centiseconds. Preserve the preset 12 slot for the playlist.
// The optional last field is the calibrated clockwise column shift.
const specs = [
  [-2, 'candy', 520, 5], [-1, 'aurora', 1400, 10], [-3, 'garlands', 1050, 5],
  [-4, 'spirals', 720, 5], [-5, 'snowbank', 1500, 10], [-6, 'evergreen', 754, 10, 10],
  [-7, 'icicles', 800, 8], [-9, 'rainbow', 1250, 10], [-10, 'shimmer', 600, 10],
  [-11, 'monster', 777, 5, 11], null,
  [-101, 'pip', 208, 13, 11], [-102, 'baker', 120, 15, 10], [-103, 'juggler', 320, 5, 10],
  [-104, 'tinsel', 1080, 18, 10], [-105, 'yeti', 240, 15, 10],
  [-121, 'fern', 288, 6, 10], [-122, 'fig', 290, 5, 10], [-123, 'atlas', 336, 7, 10],
  [-124, 'cinder', 336, 7, 10], [-125, 'owlets', 288, 16, 10],
  [-141, 'bot', 390, 5, 10], [-142, 'visitor', 300, 5, 10], [-143, 'jet', 476, 8, 10],
  [-144, 'jelly', 504, 8, 10], [-145, 'beetle', 630, 5, 10],
  [-12, 'sprout', 480, 5, 10], [-13, 'openai', 800, 10, 10], [-14, 'codex', 800, 10, 10],
  [-8, 'grinch', 960, 5, 10], // Three complete 3.2 s demo phrases.
  [-161, 'biscuit', 192, 16, 10], [-162, 'pecan', 216, 18, 10], [-163, 'santa', 222, 18.5, 10],
  [-164, 'drummer', 108, 13.5, 10], [-165, 'frost', 204, 17, 10], [-166, 'sprig', 294, 21, 10],
  [-15, 'sweater', 252, 21, 10], [-16, 'bells', 144, 18, 10],
  [-17, 'lights', 117, 19.5], [-18, 'peppermint', 156, 13],
  ...holidayPicks.map(p => [p.id, p.slug, 24 * p.step, p.step, 10, p.star]),
]
export const gifLibrary = specs.flatMap((spec, i) => {
  if (!spec) return []
  const [id, slug, duration, step, shift = 0, star = starEffect(slug)] = spec
  return [{ id, file: 'mt-' + slug + '.gif', duration, step, shift, preset: i + 2, star }]
})

// WLED playlist durations are in tenths of a second.
export const pixelParade = {
  id: -100, preset: specs.indexOf(null) + 2, shift: 10,
  playlist: {
    ps: paradeScenes.map(scene => gifLibrary.find(g => g.id === scene.id).preset),
    dur: paradeScenes.map(scene => scene.durationMs / 100),
    transition: paradeScenes.map(() => 0),
    repeat: 0, end: 0, r: 0,
  },
}

// Only expose files actually present on a controller with the intended geometry.
export function installedGifs(device, files) {
  if (device.w !== 24 || device.h !== 50 || !device.effects[53] || !Array.isArray(files)) return []
  return gifLibrary.filter(g => files.some(f => f.name === g.file && f.size > 0))
}

export function gifCommand(device, gif) {
  const [tree, ...rest] = device.trees
  const seg = rest.map(id => ({ id, stop: 0 }))
  seg.push({
    id: tree, start: 0, stop: device.w, startY: 0, stopY: device.h, grp: 1, spc: 0, of: 0,
    on: true, frz: false, bri: 255, rev: false, mi: false, rY: false, mY: false, tp: false,
    n: gif.file, fx: 53, sx: 128, ix: 0, pal: 0,
  })
  if (device.star != null) seg.push({
    id: device.star, on: true, frz: false, bri: 255, pal: 0, ...gif.star,
  })
  return { on: true, mainseg: tree, tt: 0, v: true, seg }
}
