export const beetle = {
  name: 'Thunder Beetle',
  palette: {
    W: 0xeaffff, A: 0x71fff0, C: 0x00dde7, T: 0x008ea3,
    I: 0x4531ce, V: 0x9262ff, D: 0x110948, Y: 0xffef50, O: 0xff8e16,
  },
  rows: [
    '............',
    '..AA....AA..',
    '..CC....CC..',
    '...T....T...',
    '....T..T....',
    '...ACCCCT...',
    '..CTIIIITT..',
    '..TIWDDWIT..',
    'C.TIYDDYIT.C',
    'VT.TIIIIT.TV',
    '.IIACCCCAII.',
    '..CATDDTAC..',
    '.CACTDDTCAC.',
    '.CTCIDDICTC.',
    'VITVIDDIVTIV',
    'I.IICTTCII.I',
    'A.ICAYYACI.A',
    '..ITCOOCTI..',
    '.VTICYYCITV.',
    '.I.ITCCTI.I.',
    'I..TIYYIT..I',
    'A...ITTI...A',
    '.....II.....',
    '............',
  ],
  animate(time, set) {
    // The dark seam opens into a warm wave from the thorax to the tail.
    const charge = Math.floor(time / 105) % 15
    for (let y = 13; y <= 21; y++) {
      const distance = Math.abs(charge - (y - 12))
      const color = 'WYOC'[distance] ?? (y < 16 ? 'D' : 'T')
      set(5, y, color)
      set(6, y, color)
      if (distance === 0 && y < 20) {
        set(4, y, 'A')
        set(7, y, 'A')
      }
    }
    // A forked discharge jumps the two antenna tips as the shell recharges.
    const tick = Math.floor(time / 75) % 21
    if (tick < 6 || tick === 9) {
      for (let x = 3; x <= 8; x++) {
        const y = x === 3 || x === 8 ? 1 : [0, 1, 2, 1][(x + tick) % 4]
        set(x, y, x === 4 + tick % 4 ? 'W' : 'A')
      }
      for (const x of [2, 9]) set(x, 1, 'W')
    }
    // Alternating tripods lift on opposite sides of the shell.
    const step = Math.floor(time / 310) % 2
    for (const [i, y] of [8, 16, 21].entries()) {
      const x = (step + i) % 2 ? 0 : 11
      set(x, y, '.')
      set(x, y - 1, 'A')
      if (i === 0) set(x, y, 'I')
    }
    if (time % 3700 > 3530) {
      for (const x of [4, 7]) {
        set(x, 7, 'I')
        set(x, 8, 'A')
      }
    }
  },
}
