import { createEffectSim, supports2D } from '@wiillownet/wled-fx-sim'
import { GifReader } from 'omggif'
import { effects } from './catalog.js'
import { effectColors } from './output.js'
import { treeLooks, treeLookSimulation } from './tree-looks.js'
import { gifLibrary, pixelParade } from './gif-library.js'

// The controller runs a separate effect on the 40 pixels around the star.
// For Pixel Parade, switch effects at the same boundaries as the character GIFs.
function withStar(tree, id) {
  if (tree.star) return tree // Holiday previews already have a per-pixel track.
  const parade = id === pixelParade.id
  const gif = gifLibrary.find(g => g.id === id)
  if (!parade && !gif) return tree
  const { ps, dur } = pixelParade.playlist
  const total = dur.reduce((sum, duration) => sum + duration, 0) * 100
  const star = new Uint8Array(40 * 3)
  let current, sim, lastTime = -1
  return {
    matrix: true, star,
    frame(time) {
      let scene = gif, elapsed = time
      if (parade) {
        elapsed %= total
        let i = 0
        while (elapsed >= dur[i] * 100) elapsed -= dur[i++] * 100
        scene = gifLibrary.find(g => g.preset === ps[i])
      }
      if (current !== scene || elapsed < lastTime) {
        current = scene
        const { fx, sx, ix, col } = scene.star
        sim = createEffectSim(fx, { width: 40, height: 1, length: 40, sx, ix, pal: 0, colors: col })
      }
      const colors = sim.frame(elapsed)
      for (let i = 0; i < colors.length; i++) star.set(colors[i], i * 3)
      lastTime = elapsed
      return tree.frame(time)
    },
  }
}

function gifFrame(bytes, width, height) {
  const gif = new GifReader(new Uint8Array(bytes))
  if (!gif.numFrames() || gif.width * gif.height > 4194304) throw Error('Choose a smaller GIF (up to 4 megapixels per frame).')
  const rgba = new Uint8Array(gif.width * gif.height * 4)
  const pixels = new Uint8Array(width * height * 3)
  let index = -1, next = 0, saved
  return time => {
    if (time >= next) {
      do {
        if (index >= 0) {
          const last = gif.frameInfo(index)
          if (last.disposal === 2) {
            for (let y = last.y; y < last.y + last.height; y++) {
              const start = 4 * (y * gif.width + last.x)
              rgba.fill(0, start, start + last.width * 4)
            }
          } else if (last.disposal === 3 && saved) rgba.set(saved)
        }
        index = (index + 1) % gif.numFrames()
        if (!index) rgba.fill(0)
        const info = gif.frameInfo(index)
        if (info.disposal === 3) saved = rgba.slice()
        gif.decodeAndBlitFrameRGBA(index, rgba)
        next += Math.max(20, (info.delay || 10) * 10)
      } while (time >= next)
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const src = 4 * (Math.floor(y * gif.height / height) * gif.width + Math.floor(x * gif.width / width))
          pixels.set(rgba.subarray(src, src + 3), 3 * (y * width + x))
        }
      }
    }
    return pixels
  }
}

function scrollingText(text, width, height) {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const size = Math.max(7, Math.min(16, height))
  ctx.font = 'bold ' + size + 'px monospace'
  ctx.textBaseline = 'middle'
  const span = Math.ceil(ctx.measureText(text).width) + width
  const pixels = new Uint8Array(width * height * 3)
  return time => {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#fff'
    ctx.fillText(text, width - 1 - (Math.floor(time / 100) % span), height / 2)
    const { data } = ctx.getImageData(0, 0, width, height)
    for (let i = 0; i < width * height; i++) pixels.fill(data[i * 4 + 3], i * 3, i * 3 + 3)
    return pixels
  }
}

export function makeSimulation({ id, width, height, length, text, gif, angle, cues }) {
  const look = treeLooks.find(look => look.id === id)
  if (look) return withStar(treeLookSimulation(look.pattern, width, height, angle, cues), id)
  if (id === 53) return { matrix: true, frame: gifFrame(gif, width, height) }
  if (id === 122) return { matrix: true, frame: scrollingText(text || 'MERRY CHRISTMAS', width, height) }
  if (id === 219) {
    const pixels = new Uint8Array(length * 3)
    // WLED's zero-minute test interval is 10 s. Alternate two preset colours.
    return { matrix: false, frame(time) {
      const mix = Math.abs((time % 20000) / 10000 - 1)
      const red = Math.round(255 * mix), green = 255 - red
      for (let i = 0; i < pixels.length; i += 3) {
        pixels[i] = red
        pixels[i + 1] = green
      }
      return pixels
    } }
  }
  // Copy Segment with neutral adjustments mirrors its source segment pixel-for-pixel.
  const sourceId = id === 77 ? 152 : id
  const { settings } = effects.find(effect => effect.id === sourceId)
  const sim = createEffectSim(sourceId, { width, height, length,
    // Sunrise has a cycling demo mode above 120. Party gives palette effects
    // distinct colours, as in the WLED effect catalogue previews.
    sx: sourceId === 104 ? 190 : settings.sx, ix: settings.ix, pal: settings.pal ?? 6,
    custom1: settings.c1 ?? 128, custom2: settings.c2 ?? 128, custom3: settings.c3 ?? 16,
    check1: !!settings.o1, check2: !!settings.o2, check3: !!settings.o3,
    colors: effectColors(),
  })
  const pixels = new Uint8Array(sim.length * 3)
  return { matrix: supports2D(sourceId), frame(time) {
    const colors = sim.frame(time)
    for (let i = 0; i < colors.length; i++) pixels.set(colors[i], i * 3)
    return pixels
  } }
}
