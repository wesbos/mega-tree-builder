// WLED 16 effects for the 40 LEDs around the star. Keep each background
// visible between sweeps and use the third colour for the second moving light.
const sweep = 6, scan = 10, dualScan = 11, fade = 12, running = 15, sparkle = 20
const chase = 28, dualRunning = 52, triWipe = 55, triFade = 56
const red = 0xff0927, green = 0x00e950, gold = 0xffbd21, warm = 0xffebad
const ice = 0xc0faff, blue = 0x1557d0, mint = 0x00ffbc, violet = 0x9e36ff

// Effect, speed, foreground, background and optional accent.
const styles = {
  candy: [running, 113, red, warm],
  aurora: [triFade, 88, mint, blue, violet],
  garlands: [triWipe, 106, green, red, gold],
  spirals: [dualRunning, 119, red, gold],
  snowbank: [sparkle, 145, ice, 0x174598],
  evergreen: [chase, 105, gold, 0x035a22, red],
  icicles: [sweep, 118, ice, blue],
  rainbow: [triFade, 120, red, green, blue],
  shimmer: [sparkle, 131, warm, 0xae5608],
  monster: [dualScan, 124, green, 0x570923, gold],
  pip: [scan, 116, ice, 0x204abd],
  baker: [chase, 95, warm, 0x88300b, red],
  juggler: [dualScan, 142, ice, 0x123c94, 0x42dfff],
  tinsel: [sparkle, 130, warm, 0xbb3a0a],
  yeti: [sweep, 100, ice, 0x3661ca],
  fern: [running, 102, 0xff7417, 0x006538],
  fig: [fade, 115, violet, mint],
  atlas: [sparkle, 104, gold, 0x402590],
  cinder: [dualRunning, 124, 0xff6013, 0x98120b],
  owlets: [dualScan, 96, gold, 0x34257d, warm],
  bot: [scan, 142, mint, 0x362083],
  visitor: [triFade, 105, green, violet, mint],
  jet: [chase, 145, ice, 0x102780, 0xff731c],
  jelly: [fade, 100, mint, violet],
  beetle: [dualScan, 138, gold, blue, ice],
  sprout: [sweep, 105, green, 0x09612a],
  openai: [fade, 89, ice, 0x007163],
  codex: [running, 99, ice, blue],
  grinch: [chase, 118, 0x9bff11, 0x7e0618, warm],
  biscuit: [dualScan, 121, gold, 0x1143a0, red],
  pecan: [running, 126, warm, 0xc5151b],
  santa: [sweep, 112, red, warm],
  drummer: [dualRunning, 136, red, gold],
  frost: [sweep, 114, mint, blue],
  sprig: [chase, 127, green, 0x84111a, gold],
  sweater: [dualRunning, 90, red, warm],
  bells: [dualScan, 108, warm, 0x9c4106, gold],
  lights: [triWipe, 132, red, green, gold],
  peppermint: [running, 135, red, ice],
}

const rgb = color => [color >> 16, color >> 8 & 255, color & 255]
export function starEffect(slug) {
  const [fx, sx, foreground, background, accent = warm] = styles[slug]
  return { fx, sx, ix: 90, col: [foreground, background, accent].map(rgb) }
}
