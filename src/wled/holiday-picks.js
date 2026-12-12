import { selection } from '../../scripts/holiday-auditions/seasonal.js'
import { pose } from '../../scripts/holiday-auditions/render.js'
import { palette } from '../../scripts/holiday-auditions/pixels.js'

// Selection number, storage name, native star effect, speed, foreground, background.
// Keep the installed order stable. The stream uses the original per-pixel star track.
const picks = [
  [1, 'reindeerbox', 28, 105, 0xffc421, 0x462507],
  [2, 'stucksanta', 28, 110, 0xff0735, 0x47040d],
  [6, 'carols', 12, 140, 0xffdf60, 0x60caff],
  [8, 'chimney', 28, 110, 0x00df51, 0x023908],
  [10, 'presents', 28, 105, 0xffdc24, 0x462507],
  [11, 'snowbuddy', 6, 110, 0x00ffd0, 0x16457e],
  [12, 'bunnyski', 6, 110, 0x77eaff, 0x123c99],
  [16, 'snowglobe', 20, 130, 0x00dcc1, 0x146995],
  [17, 'snowdeer', 10, 100, 0xff0735, 0x620924],
  [18, 'winteraurora', 12, 95, 0x00ffd0, 0x922dff],
  [19, 'snowedin', 20, 110, 0xffdc24, 0xa64d0b],
  [21, 'countdown', 55, 130, 0xff0735, 0x00df51],
]
const rgb = c => [c >> 16, c >> 8 & 255, c & 255]
export const holidayPicks = picks.map(([number, slug, fx, sx, primary, secondary]) => {
  const scene = selection[number - 1]
  return {
    number, id: -300 - number, slug, pattern: 'holiday-' + number, name: scene.name,
    step: scene.delay, previewMs: scene.peak * scene.delay * 10,
    star: { fx, sx, ix: 90, col: [rgb(primary), rgb(secondary), [255, 245, 204]] },
  }
})

export function holidaySimulation(pattern, width, height, angle) {
  const pick = holidayPicks.find(p => p.pattern === pattern)
  if (!pick) return
  const rgb = new Uint8Array(width * height * 3)
  const star = new Uint8Array(120)
  const visible = Math.max(1, Math.round(width * Math.min(1, 180 / angle)))
  const left = Math.floor((width - visible) / 2)
  let previous = -1
  return {
    matrix: true, star,
    frame(ms) {
      const tick = Math.floor(ms / (pick.step * 10)) % 24
      if (tick === previous) return rgb
      previous = tick
      const pixels = pose(pick.number, tick)
      for (let x = 0; x < width; x++) {
        const col = Math.floor((x - left + .5) * 12 / visible)
        if (!pixels[340] && (col < 0 || col >= 12)) continue
        for (let y = 0; y < height; y++) {
          const value = palette[pixels[Math.floor(y * 25 / height) * 12 + (col + 12) % 12]]
          const i = (y * width + x) * 3
          rgb[i] = value >> 16
          rgb[i + 1] = value >> 8
          rgb[i + 2] = value
        }
      }
      for (let i = 0; i < 40; i++) star.set(rgbBytes[pixels[300 + i]], 3 * i)
      return rgb
    },
  }
}
const rgbBytes = palette.map(rgb)
