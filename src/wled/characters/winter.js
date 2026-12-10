// Original 12 × 24 sprites. Only the moving pixels are painted over each pose.
export const winter = [
  {
    name: 'Pip the Penguin',
    palette: {
      b: 0x1747ab, B: 0x328bff, i: 0x77dcff, w: 0xfffaff, k: 0x01010b,
      r: 0xef1450, p: 0xff6881, y: 0xffb21b, o: 0xf56408,
    },
    rows: [
      '......ww....',
      '.....wiw....',
      '.....rr.....',
      '....prrr....',
      '...prrrrr...',
      '..pprrprrr..',
      '..wwwwwwww..',
      '..iBbbbbBi..',
      '.bBwwbbwwBb.',
      '.bwwwwwwwwb.',
      '.bwkkwwkkwb.',
      '.BwkkwwkkwB.',
      '.BwpwyywpwB.',
      '..iwwowwwi..',
      '..rrpprrpr..',
      '..pprrprrr..',
      '..BiwwwwrB..',
      '..BwwwwwpB..',
      '..BwwwwwrB..',
      '..biwwwwib..',
      '...biiiib...',
      '....bbbb....',
      '...yy..yy...',
      '..yyo..oyy..',
    ],
    animate(time, set) {
      // Alternate flipper lifts and toe taps, then bring both up on the fourth beat.
      const beat = Math.floor(time / 260) % 8
      for (const left of [true, false]) {
        const raised = beat === (left ? 0 : 2) || beat === 4 || beat === 6
        const tip = left ? 0 : 11, shoulder = left ? 1 : 10
        set(shoulder, 16, 'B')
        set(shoulder, raised ? 15 : 17, 'b')
        set(tip, raised ? 14 : 18, 'B')
        set(tip, raised ? 15 : 17, 'b')
        if (raised && beat < 4) {
          set(left ? 2 : 9, 23, '.')
          set(left ? 2 : 9, 22, 'y')
        }
      }
      if (beat === 6) {
        for (const x of [3, 4, 7, 8]) set(x, 10, 'w')
        set(6, 13, 'o')
      }
    },
  },
  {
    name: 'Gingerbread Baker',
    palette: {
      w: 0xfff5df, i: 0x8bdafa, y: 0xffae3e, c: 0xd75a11, b: 0x8d3007,
      k: 0x150513, p: 0xff3064, g: 0x00e499, t: 0x018679, s: 0xffd447,
    },
    rows: [
      '.....ww.....',
      '...wwwww....',
      '..wwwwwwww..',
      '.wwwwwiwwwi.',
      '.iwwiwwiwwi.',
      '..iiiiiiii..',
      '...wwwwww...',
      '...wiiiiw...',
      '..cyyyyyyc..',
      '.cycccccccb.',
      '.cyckcckccb.',
      '.ccckcckccb.',
      '.cpcwccwcpc.',
      '..ccwwwwcb..',
      '...bccccb...',
      '..cyggggyc..',
      '.cyccttccyc.',
      '.cwcwwwwcwc.',
      '..cggggggc..',
      '...gttttg...',
      '...cttttc...',
      '...wc..cw...',
      '..cyc..cyc..',
      '..bbb..bbb..',
    ],
    animate(time, set) {
      const phase = Math.floor(time / 150) % 8
      // A wooden spoon travels around the rim, disappearing behind the icing.
      const x = [3, 4, 5, 6, 7, 6, 5, 4][phase]
      const y = phase < 5 ? 15 : 16
      set(x, y, 's')
      set(x, y + 1, 'b')
      set(x + Math.sign(5 - x), 17, 's')
      set(10 - x, 18, 'w')
      const left = phase < 4
      const puffX = left ? 1 : 10
      const puffY = 15 - phase % 4
      if (phase % 4 < 3) set(puffX, puffY, 'w')
      if (phase % 4 === 2) set(left ? 0 : 11, puffY - 1, 'y')
    },
  },
  {
    name: 'Snowball Juggler',
    palette: {
      n: 0x3320a6, v: 0x804bff, l: 0xd790ff, a: 0x0b8be2, i: 0x61d7ff,
      w: 0xeeffff, k: 0x030920, o: 0xff720d, r: 0xff1d43, y: 0xffc22e,
    },
    rows: [
      '............',
      '............',
      '............',
      '....vvvv....',
      '....vlln....',
      '....vvvn....',
      '....ryrr....',
      '..vvvvvvvn..',
      '...wwwwwi...',
      '..wwkwwkwi..',
      '..wwkwwkwi..',
      '..wwoowwwi..',
      '..wkwwwkwi..',
      '...wkkkwi...',
      '...ryrryr...',
      '..iryrryri..',
      '..wwrkwwwi..',
      '..wwywwwwi..',
      '.iwwrkwwwwa.',
      '.iwwwwwwwwa.',
      '.iwwwkwwwwa.',
      '..iwwwwwwa..',
      '...iiiaaa...',
      '..iaaaaaai..',
    ],
    animate(time, set) {
      // Two snowballs follow staggered parabolic throws between raised mittens.
      const phase = time % 3200 / 3200
      for (const t of [phase, (phase + .5) % 1]) {
        const x = Math.round(11 * t)
        const y = Math.round(13 - 12.7 * 4 * t * (1 - t))
        set(x, y, 'w')
        set(x, y + 1, 'i')
      }
      for (const x of [0, 11]) {
        const arm = x ? 10 : 1
        const lift = phase % .5 < .1 ? 1 : 0
        set(arm, 16, 'y')
        set(x, 15, 'r')
        set(x, 14 - lift, 'r')
        set(arm, 15 - lift, 'r')
      }
      if (phase > .4 && phase < .52) {
        set(4, 9, 'w')
        set(7, 9, 'w')
      }
    },
  },
  {
    name: 'Tinsel the Fawn',
    palette: {
      y: 0xffc449, a: 0xe37619, b: 0x833007, c: 0xff9634, p: 0xff6287,
      w: 0xffebbb, k: 0x0b0415, g: 0x00f595, t: 0x00886b, v: 0xb95eff,
    },
    rows: [
      '............',
      '..y......y..',
      '..y.y..y.y..',
      '.ay.a..a.ya.',
      '..yaa..aay..',
      '...a....a...',
      'aa.a....a.aa',
      'cpaccccccapc',
      '.bcywccwycb.',
      '..cyccccac..',
      '..wkaccakw..',
      '..wkaccckw..',
      '..pcwwwwcp..',
      '...wwkkww...',
      '...awwwwb...',
      '....baab....',
      '...gggggg...',
      '...tgyygt...',
      '...acwwca...',
      '..acwwwcca..',
      '..acwwwwca..',
      '...aa..aa...',
      '...ca..ac...',
      '...kk..kk...',
    ],
    animate(time, set) {
      const step = Math.floor(time / 180)
      const bulbs = ['p', 'g', 'v', 'w']
      for (const [index, x] of [2, 4, 7, 9].entries())
        set(x, x === 2 || x === 9 ? 0 : 1, bulbs[(step + index) % bulbs.length])
      // Flick alternate ears and swing the brass bell below the collar.
      if (step % 6 < 2) {
        const x = step % 12 < 6 ? 0 : 11
        set(x, 5, 'c')
        set(x, 6, 'p')
        set(x, 7, '.')
      }
      const bell = [4, 5, 6, 7, 6, 5][step % 6]
      set(5, 17, 'g')
      set(6, 17, 'g')
      set(bell, 17, 'y')
      set(bell, 18, 'y')
      set(bell + 1, 18, 'y')
      if (step % 15 === 9) {
        set(3, 10, 'w')
        set(8, 10, 'w')
      }
    },
  },
]
