// Half-width and opening of each xLights mouth shape, in face coordinates.
const mouths = {
  rest: [.79, .027], mbp: [.63, .028], ai: [.48, .108], e: [.70, .066],
  o: [.33, .102], u: [.29, .069], wq: [.24, .055], fv: [.58, .043],
  l: [.48, .082], etc: [.56, .058],
}

export function readLyricTiming(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw Error('Could not read the xLights timing file.')
  for (const track of doc.querySelectorAll('timing')) {
    const layers = Array.from(track.children).filter(el => el.tagName === 'EffectLayer')
    // xLights lyric tracks contain phrase, word and phoneme layers in that order.
    for (const layer of layers.slice(2)) {
      const cues = []
      for (const effect of layer.children) {
        const shape = effect.getAttribute('label')?.trim().toLowerCase()
        const start = Number(effect.getAttribute('starttime') ?? NaN)
        const end = Number(effect.getAttribute('endtime') ?? NaN)
        if (Object.hasOwn(mouths, shape) && Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start) {
          cues.push({ start, end, shape })
        }
      }
      if (cues.length) return cues.sort((a, b) => a.start - b.start)
    }
  }
  throw Error('Choose an xLights lyric track with phoneme timings.')
}

// A short silent vocal phrase for preview before a lyric track is loaded.
const demoShapes = ['mbp', 'e', 'etc', 'ai', 'rest', 'wq', 'o', 'o', 'fv', 'ai', 'l', 'e', 'mbp', 'u', 'rest', 'rest']
function shapeAt(time, cues) {
  if (!cues?.length) return demoShapes[Math.floor(time / 200) % demoShapes.length]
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

export function grinchFrames(angle, cues) {
  const front = Math.min(1.48, angle * Math.PI / 360)
  return time => {
    const shape = shapeAt(time, cues)
    const [mouthWidth, opening] = mouths[shape]
    const blink = time % 4600 > 4380
    const glance = .065 * Math.sin(time / 740)
    return (h, a) => {
      const x = a / front, side = Math.abs(x)
      // The cap folds to one side, with a white pompom at its tip.
      if (((x - .72) / .17) ** 2 + ((h - .81) / .049) ** 2 < 1) return 0xffedcc
      if (h > .74 && h < .96 - .13 * Math.abs(x - .23) && side < .79) {
        return h < .784 + .016 * x ? 0xffedcc : 0xd81b34
      }
      const cheek = .64 + .39 * Math.exp(-((h - .435) ** 2) / .012)
      if (h < .14 + .16 * side ** 1.5 || h > .79 || side > cheek) return 0x020b12
      const eyeY = .588 + side * .084
      const eyeX = side - .41
      if (Math.abs(h - eyeY - .060) < .024 && side > .10 && side < .75) return 0x142004
      if ((eyeX / .31) ** 2 + ((h - eyeY) / (blink ? .012 : .059)) ** 2 < 1) {
        const pupil = Math.abs(x - Math.sign(x) * .38 - glance) < .11 && Math.abs(h - eyeY) < .036
        return pupil ? 0x702008 : 0xffdd20
      }
      if (side < .18 && Math.abs(h - .528 - side * .07) < .022) return 0x274508
      const smile = .357 + .104 * x * x + .021 * x
      const lip = opening * Math.sqrt(Math.max(0, 1 - (x / mouthWidth) ** 2))
      if (side < mouthWidth && Math.abs(h - smile) < lip) {
        if ((shape === 'l' || shape === 'ai') && h < smile - lip * .42) return 0xf26a63
        if ((shape === 'e' || shape === 'fv') && h > smile + lip * .25) return 0xffebbc
        return 0x190f15
      }
      if (side > .69 && side < .86 && Math.abs(h - (.425 + .22 * (side - .69) + .02 * x)) < .014) return 0x1d4710
      return side > cheek - .15 || h < .24 ? 0x255011 : 0x49a922
    }
  }
}
