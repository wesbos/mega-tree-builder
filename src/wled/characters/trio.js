// Three lookout owlets take turns leaning out of their stack.
export const trio = {
  name: 'The Lookout Owlets',
  palette: {
    r: 0xed3158, o: 0xff8225, s: 0xffc05a, f: 0xff8f97,
    d: 0x1465bc, t: 0x10d2ad, m: 0xa2ffbf, b: 0x27baff,
    v: 0x6732c8, a: 0xb055ff, p: 0xff60d3, l: 0xe9b8ff,
    w: 0xfff6c9, y: 0xffdb21, k: 0x08051a,
  },
  rows: [
    '...r....r...',
    '...roooor...',
    '..rowwwwor..',
    '..rwkwwkwr..',
    '..rowyywor..',
    '..rrossorr..',
    '...roooor...',
    '...yy..yy...',
    '..d......d..',
    '..dttttttd..',
    '.dtwwwwwwtd.',
    '.dwkwwwwkwd.',
    '.dtwwyywwtd.',
    '.ddtmmmmtdd.',
    '..dtbttbtd..',
    '...yy..yy...',
    '.v........v.',
    '.vaaaaaaaav.',
    '.vawwwwwwav.',
    '.vwkkwwkkwv.',
    '.vawwyywwav.',
    '.vpallllapv.',
    '..vpallapv..',
    '..yyy..yyy..',
  ],
  animate(time, set) {
    const step = Math.floor(time / 160)
    for (let i = 0; i < 3; i++) {
      const phase = (step + i * 6) % 18
      const top = i * 8
      const reach = 2 - Math.min(1, i)
      const lean = [0, -1, -1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0][phase]
      // Heads travel together with the wings, while the toes grip the next owl.
      const rows = trio.rows
      for (let y = 0; y < 6; y++) {
        for (let x = 0; x < 12; x++) set(x, top + y, rows[top + y][x - lean] ?? '.')
      }
      const face = ['o', 't', 'a'][i]
      const wing = ['f', 'b', 'p'][i]
      const dark = ['r', 'd', 'v'][i]
      const left = 3 + lean
      const right = 7 + lean
      for (const eye of [left, right]) {
        const wink = phase === 14 || (phase === 5 && eye === left)
        set(eye, top + 3, wink || phase < 8 ? 'k' : 'w')
        set(eye + 1, top + 3, wink || phase >= 8 ? 'k' : 'w')
        if (wink) {
          set(eye, top + 2, face)
          set(eye + 1, top + 2, face)
        }
      }
      if (phase === 3 || phase === 4) {
        set(5 + lean, top + 5, 'y')
        set(6 + lean, top + 5, 'y')
      }
      // Only the free outer wing reaches up when an owl peers sideways.
      const x = lean < 0 ? 11 - reach : reach
      const tip = lean < 0 ? x + 1 : x - 1
      if (lean) {
        const y = top + (phase % 2 ? 2 : 3)
        set(x, top + 5, dark)
        for (let j = y; j < top + 5; j++) set(x, j, wing)
        set(tip, y - 1, wing)
        set(tip, y, dark)
      } else if (phase === 16) {
        set(0, top + 4, wing)
        set(11, top + 4, wing)
        set(1, top + 5, dark)
        set(10, top + 5, dark)
      }
    }
  },
}
