export function effectColors() {
  return [[255, 0, 0], [0, 0, 0], [0, 255, 0]]
}

// Only emit segment edits. Keep WLED's brightness, power limiter, mapping and outputs intact.
export function describeController({ info, state, effects }) {
  const { w, h } = info.leds.matrix ?? {}
  const star = state.seg.find(s => s.start === w * h && s.stop === info.leds.count)
  // Matrix sections are addressed by column, independent of output order and segment ID.
  const sections = state.seg.filter(s => s !== star).sort((a, b) => a.start - b.start)
  const tiled = sections.every((s, i) => s.start === (i ? sections[i - 1].stop : 0) &&
    s.stop > s.start && s.startY === 0 && s.stopY === h)
  if (!tiled || sections.at(-1)?.stop !== w || !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 ||
      w * h > info.leds.count || info.leds.count > 8192 || (!star && w * h !== info.leds.count))
    throw Error('Expected full-height tree sections without gaps or overlaps and an optional trailing star.')
  return {
    w, h, trees: sections.map(s => s.id), star: star?.id, extra: info.leds.count - w * h,
    version: info.ver, effects, on: state.on,
    current: sections.every(s => s.fx === sections[0].fx) ? effects[sections[0].fx] : 'Mixed effects',
    brightness: Math.round(state.bri / 255 * 100), live: info.live,
  }
}

export function isNative(device, effect) {
  // Text uses the segment name in WLED. Stream it to avoid renaming the physical tree.
  return effect.id >= 0 && ![53, 77, 122, 219].includes(effect.id) &&
    device.effects[effect.id] === effect.name
}

export function nativeCommand(device, effect, includeStar) {
  if (!isNative(device, effect)) throw Error('Effect unavailable on this firmware. Use streaming.')
  const s = effect.settings
  const seg = [...device.trees]
  if (includeStar && device.star != null) seg.push(device.star)
  return { on: true, v: true, seg: seg.map(id => ({
    id, on: true, frz: false, fx: effect.id, pal: s.pal ?? 6,
    sx: effect.id === 104 ? 190 : s.sx ?? 128, ix: s.ix ?? 128,
    c1: s.c1 ?? 128, c2: s.c2 ?? 128, c3: s.c3 ?? 16,
    o1: !!s.o1, o2: !!s.o2, o3: !!s.o3, m12: s.m12 ?? 0,
    col: effectColors(),
  })) }
}

// DDP uses logical row-major matrix indices. WLED handles the three physical panel maps.
export function liveFrame({ w, h, extra }, rgb, matrix, shift = 0, star) {
  if (rgb.length !== w * h * 3) throw Error('Unexpected frame size.')
  const frame = new Uint8Array((w * h + extra) * 3)
  const rotation = ((shift % w) + w) % w
  if (matrix && !rotation) frame.set(rgb)
  else for (let x = 0; x < w; x++) {
    const dest = (x + rotation) % w
    for (let y = 0; y < h; y++) {
      const src = 3 * (matrix ? y * w + x : x * h + (x % 2 ? y : h - 1 - y))
      frame.set(rgb.subarray(src, src + 3), 3 * (y * w + dest))
    }
  }
  if (star?.length === extra * 3) frame.set(star, rgb.length)
  else for (let i = rgb.length; i < frame.length; i += 3) frame.set([255, 219, 165], i)
  return frame
}
