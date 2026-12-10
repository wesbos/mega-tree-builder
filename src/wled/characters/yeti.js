// Rime beats a rhythm on his shaggy chest, then throws both mittens skyward.
export const yeti = {
  name: 'Rime the Yeti',
  keywords: 'abominable snowman',
  palette: {
    w: 0xf2ffff, i: 0x72edff, b: 0x1f9ee5, a: 0x324bcc, n: 0x0d063d,
    g: 0x8aff16, y: 0xffe415, o: 0xff6804, p: 0xff096e, r: 0xb70049,
  },
  rows: [
    '.....i......',
    '.....w.i....',
    '...i.wwwi...',
    '...wwwwwi...',
    '..iwwwwwwi..',
    '..wiwwiwwi..',
    '.iwinwiiwi..',
    '.innninnnn..',
    '.agggnnggga.',
    '.nyyynnyyyn.',
    '.inooaaooni.',
    '..iannnnai..',
    '..wbaaaabi..',
    '..iwnnnnwi..',
    '.iwwwwwwwbi.',
    '.wwiwwwwiww.',
    '.ibwiwwiwbi.',
    '..bwwiiwwb..',
    '..iwiwwiwi..',
    '..biwiwiib..',
    '..bib..bib..',
    '..iwi..iwi..',
    '.iwwi..iwwi.',
    '.baba..abab.',
  ],
  animate(time, set) {
    const pose = Math.floor(time / 150) % 16
    const cheer = pose >= 9 && pose <= 13
    for (const side of [0, 1]) {
      const hit = side ? pose === 4 || pose === 5 || pose === 7 : pose === 1 || pose === 2 || pose === 7
      const x = hit ? 3 : 0
      const y = cheer ? 10 + pose % 2 : hit ? 15 : 17
      const paint = (col, row, color) => set(side ? 11 - col : col, row, color)
      // The cuff stays on the wrist as the arm swings inward or lifts.
      if (cheer) {
        paint(1, 13, 'i')
        paint(0, 14, 'b')
      } else if (hit) {
        paint(1, 16, 'w')
        paint(2, 16, 'g')
      }
      paint(x, y, 'p')
      paint(x + 1, y, 'p')
      paint(x, y + 1, 'r')
      paint(x + 1, y + 1, 'p')
      if (!hit) {
        paint(2, y + 1, 'p')
        paint(1, cheer ? y + 2 : y - 1, 'g')
      }
    }
    if (cheer) {
      for (const x of [4, 5, 6, 7]) {
        set(x, 12, 'n')
        set(x, 14, x === 4 || x === 7 ? 'n' : 'p')
      }
      set(4, 12, 'w')
      set(7, 12, 'w')
    }
    const glint = pose % 8
    if (glint < 3) for (const x of [2, 7]) {
      set(x + glint, 8, 'w')
      if (glint) set(x + glint - 1, 9, 'w')
    }
  },
}
