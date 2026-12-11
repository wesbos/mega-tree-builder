// Sprout, a one-eyed lime monster in violet earmuffs. One 4.8 s silent loop.
export function sproutFrames(width, angle) {
  const span = width * Math.min(1, 180 / angle)
  const ice = 0x66fff0, white = 0xfffbe8, ink = 0x020222
  const purple = 0x822bff, lilac = 0xe78aff, lime = 0x63f500
  return time => {
    const t = time % 4800
    const beat = Math.floor(t / 200)
    const jaw = [0, 2, 5, 3, 1, 0, 4, 6, 5, 2, 0, 0, 3, 5, 3, 1, 4, 2, 0, 4, 6, 2, 0, 0][beat]
    const gaze = [0, -1, -1, 0, 1, 1, 0, 0][Math.floor(t / 600)]
    const blink = Math.min(1, Math.abs(t % 2400 - 2100) / 150)
    const bounce = Math.sin(t * Math.PI / 600)
    return (h, _angle, col) => {
      const x = (col + .5 - width / 2) * 12 / span
      const ax = Math.abs(x)
      const y = (1 - h) * 49 - bounce
      if (ax >= 6) return 0
      if (y >= 41 && y < 46 && ax < 5) return Math.floor(x + y / 2) % 3 ? 0xff4800 : 0xffb718
      if (y >= 46 && y < 49 && ax < 4) return 0x009523
      if (y >= 1 && y < 12 && Math.abs(ax - (4.8 - .22 * y)) < .48 + y * .074)
        return Math.floor(y / 2) % 2 ? ice : 0x2372ff
      if (ax >= 4 && y > 15 && y < 30) return ax > 5 || y < 17 || y > 28 ? purple : lilac
      if (y < 9 + ax * ax * .28 || y > 42 - ax * ax * .29 || ax > 5) return 0
      if (y < 12 + ax * ax * .28) return purple
      const eye = (x / 3.9) ** 2 + ((y - 21) / 7.5) ** 2
      if (eye < 1.16) {
        if (eye > 1 || Math.abs(y - 21) > 7.5 * blink) return 0x006637
        const pupil = ((x - gaze) / 2.4) ** 2 + ((y - 21) / 5.5) ** 2
        if (Math.abs(x - gaze + .5) < .5 && Math.abs(y - 19) < 1.3) return white
        return pupil < .37 ? ink : pupil < 1 ? 0x00a7ff : white
      }
      if (ax > 3 && Math.abs(y - 30) < 1.6) return 0xff598d
      const lip = 32 - .14 * x * x
      if (ax < 3 && y >= lip && y < lip + 1.7 + jaw) {
        if (ax > 1 && ax < 2 && y < lip + 2.5) return white
        return jaw > 2 && ax < 2 && y > lip + jaw - 1 ? 0xff3377 : ink
      }
      return ax > 4 || y > 39 ? 0x00aa29 : lime
    }
  }
}
