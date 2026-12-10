// Height runs from the base (0) to the crown (1). Angle zero faces the audience.
const tau = 2 * Math.PI
const fract = n => n - Math.floor(n)
const clamp = n => Math.max(0, Math.min(1, n))
const waveDistance = phase => Math.abs(fract(phase + 0.5) - 0.5)
const seed = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453)
const mix = (a, b, v) => Math.round(a + (b - a) * clamp(v))
function blend(a, b, value) {
  return mix(a >> 16, b >> 16, value) << 16 |
    mix(a >> 8 & 255, b >> 8 & 255, value) << 8 | mix(a & 255, b & 255, value)
}

function garlands(time) {
  const cycle = (time / 1050) % 10
  const settled = Math.min(7, Math.floor(cycle))
  const landing = settled * .13 + .05
  const drop = 1 - fract(cycle) ** 2 * (1 - landing)
  const fade = clamp(10 - cycle)
  return (h, a) => {
    const swag = .035 * Math.cos(4 * a)
    const level = (h - .05 - swag) / .13
    const ring = Math.round(level)
    const stacked = ring >= 0 && ring < settled ? Math.abs(level - ring) * .13 : 1
    const moving = settled < 7 ? Math.abs(h - drop - swag) : 1
    const distance = Math.min(stacked, moving)
    const glow = clamp(1 - distance / .045) * fade
    return blend(0x012214, Math.cos(8 * a) > .55 ? 0xffe7a0 : 0xffa220, glow)
  }
}

function spirals(time) {
  const turn = (time % 7200) / 7200
  return (h, a) => {
    const red = clamp((.15 - waveDistance(h * 2.5 + a / tau - turn)) * 17)
    const gold = clamp((.15 - waveDistance(h * 2.5 - a / tau + turn)) * 17)
    return blend(blend(blend(0x130315, 0xff1534, red), 0xffb22b, gold), 0xfff1bb, red * gold)
  }
}

const rainbowBands = [0xff2741, 0xff791e, 0xffd336, 0x1ad276, 0x16bfdc, 0x435bfa, 0xb33eef]
function rainbow(time) {
  const step = rainbowBands.length
  return h => {
    const band = fract(h - time / 12500) * step
    const i = Math.floor(band)
    return blend(rainbowBands[i], rainbowBands[(i + 1) % step], clamp((fract(band) - .8) * 5))
  }
}

function goldShimmer(time) {
  return (h, a, x) => {
    const id = Math.round(h * 800) + x * 53
    const phase = fract(seed(id) + time / (1900 + 3500 * seed(id + 10)))
    const glint = (1 - Math.abs(2 * phase - 1)) ** 6
    return blend(0x9d570e, 0xfff8da, glint)
  }
}

function evergreen(time) {
  const lights = [0xff2721, 0xffc735, 0x29aeff, 0xfd4180]
  const phase = time / 1200
  return (h, a, x) => {
    const branch = h * 5 - .38 * Math.abs(2 * fract(a * 3 / Math.PI) - 1)
    const tier = Math.floor(branch)
    const edge = fract(branch)
    if (edge < .19 && (x + tier + 6) % 3 === 0) {
      const color = lights[((x + tier + 8) % 4 + 4) % 4]
      return blend(0x573e22, color, .68 + .32 * Math.sin(phase * 3 + x + tier))
    }
    return blend(0x012517, 0x11bb4c, (1 - edge) ** 3 * (.85 + .15 * Math.sin(a * 3 - phase)))
  }
}

// Each strand gets its own deterministic fall times and speeds. Rendering an
// arbitrary frame (including after a hover or restart) reproduces the same sky.
function winterColumns(pattern, width, height) {
  const lanes = Array.from({ length: width }, (_, x) => ({
    drift: seed(x + 300),
    flakes: Array.from({ length: 4 }, (_, i) => {
      const id = x * 4 + i
      return { offset: seed(id), speed: .07 + .08 * seed(id + 111) }
    }),
  }))
  const snow = pattern === 'snowbank'
  return time => {
    const seconds = time / 1000
    const season = seconds % 15
    const accumulation = clamp(season / 11) * clamp((15 - season) / 3)
    const columns = lanes.map(({ drift, flakes }, x) => ({
      bank: accumulation * (.24 + .04 * Math.sin(x * tau / width * 3) + .025 * drift),
      heads: flakes.slice(0, snow ? 4 : 1).map(({ offset, speed }) =>
        1.15 - fract(offset + seconds * speed * (snow ? 1 : 1.8)) * (snow ? 1.25 : 1.95)),
    }))
    const radius = Math.max(.011, .53 / height)
    return (h, a, x) => {
      const { bank, heads } = columns[x]
      if (snow && h < bank) return blend(0x487fc4, 0xd9f8ff, clamp(1 - (bank - h) / .15))
      let light = 0
      for (const head of heads) {
        const d = h - head
        const value = !snow && d > 0 ? clamp(1 - d / .23) ** 2 : clamp(1 - Math.abs(d) / radius)
        light = Math.max(light, value)
      }
      return blend(blend(0x030b24, 0x398fff, light), 0xf0ffff, light ** 3)
    }
  }
}

export function holidayFrames(pattern, width, height) {
  if (pattern === 'rainbow-bands') return rainbow
  if (pattern === 'gold-shimmer') return goldShimmer
  if (pattern === 'garlands') return garlands
  if (pattern === 'spirals') return spirals
  if (pattern === 'evergreen') return evergreen
  if (pattern === 'snowbank' || pattern === 'icicles') return winterColumns(pattern, width, height)
}
