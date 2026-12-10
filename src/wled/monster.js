// A silent xLights phoneme track. The first populated phoneme layer wins.
const mouths = {
  rest: [3.6, .65], mbp: [2.6, .6], ai: [3.65, 5], e: [4.1, 2.65],
  o: [2.3, 4.75], u: [1.8, 3.2], wq: [1.45, 2], fv: [3.2, 1.65],
  l: [3.1, 3.9], etc: [3.7, 2.1],
}

export function readLyricTiming(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw Error('Could not read the xLights timing file.')
  for (const track of doc.querySelectorAll('timing')) {
    const layers = Array.from(track.children).filter(el => el.localName === 'EffectLayer')
    // Full exports contain phrases, words, then phonemes. Some files export just the mouth cues.
    for (const layer of layers.length >= 3 ? layers.slice(2) : layers) {
      const cues = []
      for (const effect of layer.children) {
        const shape = effect.getAttribute('label')?.trim().toLowerCase()
        const start = Number(effect.getAttribute('starttime') ?? NaN)
        const end = Number(effect.getAttribute('endtime') ?? NaN)
        if (Object.hasOwn(mouths, shape) && Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start)
          cues.push({ start, end, shape })
      }
      if (cues.length) return cues.sort((a, b) => a.start - b.start)
    }
  }
  throw Error('Choose an xLights track with phoneme timings.')
}

const demo = ['rest','mbp','ai','ai','e','l','o','o','u','rest','fv','e','etc','mbp','ai','l','wq','o','e','rest','rest']
function shapeAt(time, cues) {
  if (!cues?.length) return demo[Math.floor(time / 185) % demo.length]
  const t = time % cues.at(-1).end
  let lo = 0, hi = cues.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (cues[mid].start <= t) lo = mid + 1
    else hi = mid
  }
  const cue = cues[lo - 1]
  return cue && t < cue.end ? cue.shape : 'rest'
}

// Bramble, a violet snow beast. Draw in a 12-column by 50-row face grid,
// centered between the middle two strands so both pupils have room to move.
export function monsterFrames(width, angle, cues, offset = 0) {
  const faceWidth = width * Math.min(1, 180 / angle)
  const xs = Array.from({ length: width }, (_, col) =>
    (((col - offset) % width + width) % width + .5 - width / 2) * 12 / faceWidth)
  const night = 0x020315, ice = 0x85faff, cream = 0xfff4d6, plum = 0x380b75
  return time => {
    const shape = shapeAt(time, cues)
    const [radius, opening] = mouths[shape]
    const gaze = [0, 1, 0, -1, 0][Math.floor(time / 1070) % 5]
    const eyelid = Math.min(1, Math.abs((time + 1350) % 3700 - 1850) / 145)
    const brow = Math.sin(time / 380) * .75
    return (h, _angle, col) => {
      const x = xs[col], ax = Math.abs(x), y = (1 - h) * 49
      // Crimson knitted scarf with diagonal gold stitches and a trailing end.
      if (y >= 40 && y < 45 || (y >= 45 && ax < 6 && x > 2 && x < 5))
        return (Math.floor(x + y * .55) % 4 + 4) % 4 === 0 ? 0xffb42a : 0xc50931
      if (ax >= 6 || y >= 45) return night
      if (y < 12) {
        const horn = 4.75 - .165 * y
        if (Math.abs(ax - horn) < .45 + .105 * y)
          return Math.floor(y / 2.7) % 2 ? 0xff334e : cream
        if (y < 8 + ax * .7 + (ax < 1 ? -2 : 0)) return night
      }
      const edge = 5.85 - Math.max(0, 15 - y) * .27 - Math.max(0, y - 35) * .25
      if (ax > edge) return night
      if (y < 13 && ax < 2.1) return ice
      if (Math.abs(y - (14 + ax * .24 + brow)) < .85 && ax > .8 && ax < 4.8) return plum
      const eye = ((ax - 2.45) / 2.06) ** 2 + ((y - 20.2) / 4.3) ** 2
      if (eye < 1.34) {
        if (eye > 1 || Math.abs(y - 20.2) > 4.4 * eyelid) return 0x080520
        const pupil = x - (Math.sign(x) * 2.5 + gaze)
        if (Math.abs(pupil) < .79 && y > 18 && y < 23) return 0x080520
        return cream
      }
      if (ax < 1.1 && y >= 24 && y < 26) return 0xff9628
      if (ax > 3.9 && y >= 25 && y < 28) return 0xff377c
      const dy = y - (32 - 2.35 * (ax / 4) ** 2)
      const lip = opening * Math.sqrt(Math.max(0, 1 - (ax / radius) ** 2))
      if (ax <= radius && Math.abs(dy) <= lip) {
        if ((shape === 'e' || shape === 'fv') && dy < -.15 * lip) return cream
        if (ax > 1.8 && ax < 3 && dy + lip < 2.1 && opening > 2) return cream
        if (dy > (shape === 'l' ? -.4 : .37) * lip && ax < radius * .74 && opening > 1.8) return 0xff416b
        return 0x070218
      }
      if (ax > 2 && ax < 3 && dy > lip && dy <= lip + 2 && opening < 2) return cream
      if (y > 26 && y < 39 && ax < 4.6) return 0x2a91cc
      if (ax > edge - 1 || y < 12) return 0x5020bc
      return 0x783df4
    }
  }
}
