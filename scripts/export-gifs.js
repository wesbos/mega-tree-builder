import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { GifReader, GifWriter } from 'omggif'
import { treeLooks, treeLookSimulation } from '../src/wled/tree-looks.js'
import { gifLibrary } from '../src/wled/gif-library.js'
import { liveFrame } from '../src/wled/output.js'

const dir = process.argv[2] || 'dist-gifs'
const w = 24, h = 50
await mkdir(dir, { recursive: true })

// Keep sprite colors lossless. For gradients partition the complete loop's
// color histogram along its widest channel so a color stays stable over time.
function colorTable(hist, limit) {
  const colors = [...hist.keys()]
  if (colors.length <= limit) return colors
  const channel = (color, shift) => color >> shift & 255
  function box(list) {
    let range = 0, axis = 0
    for (const shift of [16, 8, 0]) {
      let lo = 255, hi = 0
      for (const color of list) {
        const v = channel(color, shift)
        lo = Math.min(lo, v)
        hi = Math.max(hi, v)
      }
      if (hi - lo > range) { range = hi - lo; axis = shift }
    }
    return { list, range, axis }
  }
  const boxes = [box(colors)]
  while (boxes.length < limit) {
    boxes.sort((a, b) => b.range - a.range)
    const { list, axis } = boxes.shift()
    const mid = Math.floor(list.length / 2)
    list.sort((a, b) => channel(a, axis) - channel(b, axis))
    boxes.push(box(list.slice(0, mid)), box(list.slice(mid)))
  }
  return boxes.map(({ list }) => {
    const weight = list.reduce((n, c) => n + hist.get(c), 0)
    return [16, 8, 0].reduce((rgb, shift) => rgb | Math.round(
      list.reduce((sum, c) => sum + channel(c, shift) * hist.get(c), 0) / weight
    ) << shift, 0)
  })
}
function encode(spec, look) {
  const sim = treeLookSimulation(look.pattern, w, h)
  const hist = new Map(), frames = []
  const count = Math.round(spec.duration / spec.step)
  for (let i = 0; i < count; i++) {
    const start = Math.round(i * spec.duration / count)
    const rgb = liveFrame({ w, h, extra: 0 }, sim.frame(start * 10), true, spec.shift)
    const colors = new Uint32Array(w * h)
    for (let j = 0; j < colors.length; j++) {
      const c = rgb[j*3] << 16 | rgb[j*3+1] << 8 | rgb[j*3+2]
      colors[j] = c
      hist.set(c, (hist.get(c) || 0) + 1)
    }
    frames.push({ colors, delay: Math.round((i + 1) * spec.duration / count) - start })
  }
  const palette = colorTable(hist, spec.id <= -11 ? 256 : 64)
  const index = new Map(palette.map((c, i) => [c, i]))
  for (const c of hist.keys()) {
    if (index.has(c)) continue
    let best = Infinity
    for (const [i, p] of palette.entries()) {
      const d = ((c >> 16) - (p >> 16)) ** 2 + ((c >> 8 & 255) - (p >> 8 & 255)) ** 2 + ((c & 255) - (p & 255)) ** 2
      if (d < best) { best = d; index.set(c, i) }
    }
  }
  while (palette.length < 2 || (palette.length & (palette.length - 1))) palette.push(0)
  const out = Buffer.alloc(1024 + count * w * h * 2)
  const gif = new GifWriter(out, w, h, { loop: 0, palette })
  const unique = []
  for (const { colors, delay } of frames) {
    const pixels = Buffer.from(Uint8Array.from(colors, c => index.get(c)))
    if (unique.at(-1)?.pixels.equals(pixels)) unique.at(-1).delay += delay
    else unique.push({ pixels, delay })
  }
  // WLED must be able to redraw the whole display on every decoded frame.
  for (const { pixels, delay } of unique) gif.addFrame(0, 0, w, h, pixels, { delay })
  const data = out.subarray(0, gif.end())
  const reader = new GifReader(data)
  if (reader.numFrames() < 2 || reader.loopCount() !== 0 || reader.numFrames() !== unique.length) throw Error(spec.file)
  const rgba = Buffer.alloc(w * h * 4)
  for (const [i, { pixels, delay }] of unique.entries()) {
    reader.decodeAndBlitFrameRGBA(i, rgba)
    if (reader.frameInfo(i).delay !== delay) throw Error('Timing mismatch')
    for (let j = 0; j < pixels.length; j++)
      if (rgba.readUIntBE(4*j, 3) !== palette[pixels[j]]) throw Error('GIF mismatch in ' + spec.file)
  }
  return { data, frames: unique.length }
}

const manifest = []
for (const spec of gifLibrary) {
  const look = treeLooks.find(x => x.id === spec.id)
  const { data, frames } = encode(spec, look)
  const name = look.name.replace(' · custom', '')
  await writeFile(join(dir, spec.file), data)
  manifest.push({ ...spec, name, frames, bytes: data.length })
  console.log(spec.file, frames, data.length)
}
await writeFile(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log('Total bytes:', manifest.reduce((total, x) => total + x.bytes, 0))
