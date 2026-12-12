// One tile spans half the installed tree. Repeat it around the back so the
// bells and sweater motifs read from both sides. Rows run from crown to base.
const colors = {
  b: 0x06134a, n: 0x030727, w: 0xfff3dc, i: 0x5edbff, a: 0xff8608,
  y: 0xffd228, r: 0xff0526, d: 0xa60021, g: 0x00dd62, t: 0x007540,
}

const knit = [
  'rwrwrwrwrwrw',
  'rrrrrrrrrrrr',
  'wwrrwwwrrwww',
  'rwrwrwrwrwrw',
  'rrwrrrwrrrwr',
  'rrrrrrrrrrrr',
  'wwwwwwwwwwww',
  'tttttttttttt',
  'ttwtttwtttwt',
  'tttwtwwwtwtt',
  'ttwwwtwtwwwt',
  'tttttwwwtttt',
  'twwwwwwwwwww',
  'tttttwwwtttt',
  'ttwwwtwtwwwt',
  'tttwtwwwtwtt',
  'ttwtttwtttwt',
  'tttttttttttt',
  'wwwwwwwwwwww',
  'rrrrrrrrrrrr',
  'rrwrrrwrrrwr',
  'rwrwrwrwrwrw',
  'wwrrwwwrrwww',
  'rrrrrrrrrrrr',
  'wrwrwrwrwrwr',
]
function sweater(x, y, beat) {
  // Opposing bands slide past a fixed snowflake stitched in evergreen.
  const offset = y < 7 ? beat : y > 17 ? -beat : 0
  const stitch = knit[y][(x + offset + 12) % 12]
  return colors[stitch === 'w' && y > 6 && y < 18 && Math.abs(y - 12) === beat % 6 ? 'i' : stitch]
}

const bell = [
  '...rr..rr...',
  '..rddrrddr..',
  '..rrrrrrrr..',
  '...rdyydr...',
  '...ryyyyr...',
  '...ywwyya...',
  '..ywwyyyya..',
  '..ywyyyyya..',
  '..ywyyyyya..',
  '..yyyyyyya..',
  '.ayyyyyyyya.',
  '.wwyyyyyyya.',
  '.aaaaaaaaaa.',
]
function bells(x, y, beat) {
  const swing = [0, 1, 1, 1, 0, -1, -1, -1][beat % 8]
  const lip = swing * Math.round(Math.max(0, y - 8) / 12)
  const key = bell[y - 5]?.[x - lip]
  if (colors[key]) return colors[key]
  if ((y === 18 || y === 19) && Math.abs(x - 5.5 - 2 * swing) < 1) return colors.y
  if (y < 5 || y > 19) {
    const dx = Math.abs(x - (beat < 4 ? 3 : 9))
    const dy = Math.abs(y - (y < 5 ? 2 : 22))
    if (dx + dy <= [0, 1, 2, 1][beat % 4] && !(dx && dy)) return dx + dy ? colors.i : colors.w
  }
  return colors.b
}

const bulbs = [0xff0931, 0xffc01a, 0x00f26a, 0x228aff, 0xff36a5, 0x00e0ff]
function lights(x, y, beat) {
  const swag = Math.round(1 - Math.cos(x * Math.PI / 6))
  const row = y - swag
  const strand = Math.floor(row / 6)
  const socket = row % 6
  if (socket === 0) return colors.t
  if (row < 0 || socket > 3 || x % 2 !== 0) return colors.n
  const index = (x / 2 + strand * 2) % 6
  if (index === beat % 6) return socket === 1 ? colors.y : colors.w
  return bulbs[index]
}

const peppermint = 'rrrdwwgwwdrr'
function pinwheel(x, y, beat) {
  const twist = Math.floor(y * .65 + 1.7 * Math.sin(y * Math.PI / 8))
  return colors[peppermint[(x + twist + beat) % 12]]
}

const patterns = {
  sweater: [sweater, 210, 12],
  bells: [bells, 180, 8],
  lights: [lights, 195, 6],
  peppermint: [pinwheel, 130, 12],
}

export function christmasFrames(pattern, width, angle) {
  const spec = patterns[pattern]
  if (!spec) return
  const [pixel, interval, beats] = spec
  const tiles = angle > 270 ? 2 : 1
  const columns = Array.from({ length: width }, (_, col) =>
    (Math.floor((col + .5) * 12 * tiles / width) + (tiles === 2 ? 6 : 0)) % 12)
  return time => {
    const beat = Math.floor(time / interval) % beats
    return (h, _a, x) => pixel(columns[x], Math.min(24, Math.floor((1 - h) * 25)), beat)
  }
}
