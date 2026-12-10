// Each animation paints over a fresh 12 × 24 sprite. Coordinates are zero-based.
export const cosmic = [
  {
    name: 'Dialtone Bot',
    palette: {
      W: 0xfff7cb, Y: 0xffc324, O: 0xff5a13, R: 0xd51b41,
      A: 0x91fff8, C: 0x00d2ef, B: 0x0863b5, D: 0x07164a,
    },
    rows: [
      '............',
      '.....YY.....',
      '.....OO.....',
      '.....CC.....',
      '..WYYYYYYO..',
      '.WYYYYYYYYO.',
      '.YWCCCCCCYO.',
      '.YCDDDDDDBO.',
      'OYCDADDADBOR',
      'OYCDADDADBOR',
      '.YCDDDDDDBO.',
      '.YCDDCCDDBO.',
      '.YBDBBBBDRO.',
      '.OYYYYYYYOR.',
      '..ORRRRRRR..',
      '....BCCB....',
      '..BAACCCCB..',
      '.CBBDDDDBBC.',
      '.B.BDDDDB.B.',
      'OO.BCCCCB.OO',
      'YY..BBBB..YY',
      '...CO..OC...',
      '..WYY..YYW..',
      '..OOO..OOO..',
    ],
    animate(time, set) {
      // Transmission light, scanning eyes, and two rows of VU meters.
      const beat = Math.floor(time / 130)
      const glance = [0, 1, 0, -1, 0, 0][Math.floor(time / 630) % 6]
      for (const x of [5, 6]) set(x, 1, beat % 6 < 2 ? 'W' : 'O')
      for (const x of [4, 7]) {
        for (const y of [8, 9]) {
          set(x, y, 'D')
          if (time % 3500 < 3320 || y === 9) set(x + glance, y, 'A')
        }
      }
      const levels = [2, 4, 3, 1, 2, 3, 1, 4]
      for (let y = 17; y <= 18; y++) {
        const bars = levels[(beat + (y - 17) * 3) % levels.length]
        for (let i = 0; i < bars; i++) set(4 + i, y, 'AYOR'[i])
      }
      if (beat % 8 < 4) {
        for (const x of [2, 3, 4]) {
          set(x, 22, '.')
          set(x, 23, '.')
          set(x - 1, 22, 'O')
          set(x - 1, 21, 'Y')
        }
      }
    },
  },
  {
    name: 'Orbit Visitor',
    palette: {
      W: 0xfafaff, L: 0xc2ff42, G: 0x40d74f, T: 0x048879,
      V: 0xbd61ff, P: 0x6522b7, D: 0x17083e, Y: 0xffdf29, O: 0xff6926,
    },
    rows: [
      '............',
      '............',
      '............',
      '............',
      '.....LL.....',
      '....LWWL....',
      '....LDDG....',
      '..LLGWWGGL..',
      '.LGGGGGGGGG.',
      '.LWWWGGWWWG.',
      '.LWDWGGWDWG.',
      'GLWWWGGWWWGG',
      '.TGGGGGGGGT.',
      '..TGDDDDGT..',
      '...TGTTGT...',
      '..VVTGGTVV..',
      '.VPPVYYVPPV.',
      'PPG.POOP.GPP',
      '.GT.PVVP.TG.',
      '...VVPPVV...',
      '..VVPPPPVV..',
      '...PGPPGP...',
      '...GT..TG...',
      '..LLG..GLL..',
    ],
    animate(time, set) {
      // The two lower eyes track the little solar system above the crown.
      const phase = time * Math.PI / 1500
      const sun = Math.round(5.5 + 4.5 * Math.sin(phase))
      const y = Math.round(1.5 + Math.cos(phase))
      for (let i = 1; i <= 3; i++) {
        const a = phase - i * .32
        set(Math.round(5.5 + 4.5 * Math.sin(a)), Math.round(1.5 + Math.cos(a)), 'P')
      }
      set(sun, y, 'Y')
      set(sun + (sun < 6 ? 1 : -1), y, 'O')
      const glance = Math.round(Math.sin(phase))
      for (const eye of [3, 8]) {
        set(eye, 10, 'W')
        set(eye + glance, 10, 'D')
      }
      if (y === 1) {
        for (const x of [5, 6]) {
          set(x, 5, 'G')
          set(x, 7, 'G')
        }
      }
      if (Math.cos(phase) > .5) {
        set(4, 13, 'G')
        set(7, 13, 'G')
        set(5, 14, 'O')
        set(6, 14, 'O')
      }
      for (const x of [4, 7]) set(x, 18, y < 2 ? 'Y' : 'V')
    },
  },
  {
    name: 'Nova Jet',
    palette: {
      W: 0xfff6df, S: 0x8aaee5, A: 0x6fffff, C: 0x009df0,
      B: 0x13358e, D: 0x060c2e, R: 0xff2245, M: 0xae1047,
      Y: 0xffd832, O: 0xff781e,
    },
    rows: [
      '.....RR.....',
      '.....WR.....',
      '....WWRR....',
      '....WWRR....',
      '...WWWMRR...',
      '...WSSSSS...',
      '..WWACCCCS..',
      '..WACBBBBC..',
      '.SWABWWWWBC.',
      '.SWCBYDDYBC.',
      '.SWCBYDDYBC.',
      '.SWCBOOOOBC.',
      '..WSBBBBBS..',
      '..RWSSSSSR..',
      '.RRWWRRWSRR.',
      '.RMWWRRWSMR.',
      'RRMSSRRSSMRR',
      'RM..SSSS..MR',
      'M...BBBB...M',
      '....WYYW....',
      '.....YY.....',
      '.....OO.....',
      '............',
      '............',
    ],
    animate(time, set) {
      // Staggered exhaust pulses and stars streaking down either side.
      const tick = Math.floor(time / 85)
      for (let x = 4; x <= 7; x++) {
        const core = x === 5 || x === 6
        const size = (core ? 3 : 1) + [0, 1, 2, 1, 0, 2, 0][(tick + x * 3) % 7]
        for (let i = 0; i < size; i++) set(x, 19 + i, 'WYORM'[Math.min(4, i + (core ? 0 : 2))])
      }
      for (const x of [0, 2, 9, 11]) {
        const y = (tick + x * 7) % 28
        if (y < (x === 0 || x === 11 ? 15 : 6) || (y >= 19 && y < 24)) {
          if (y > 0 && y !== 19) set(x, y - 1, 'B')
          set(x, y, 'A')
        }
      }
      const glint = Math.floor(time / 130) % 18
      if (glint < 4) set(4 + glint, 7, 'A')
      if (tick % 10 < 5) {
        set(0, 16, 'W')
        set(11, 16, 'W')
      }
    },
  },
  {
    name: 'Volt Jelly',
    palette: {
      W: 0xffffff, A: 0x79fff6, C: 0x00c9ff, B: 0x0756d6,
      D: 0x180c53, V: 0xa244ff, P: 0xff46d8, Y: 0xffdd57,
    },
    rows: [
      '............',
      '............',
      '............',
      '.....AA.....',
      '...AAWWAC...',
      '..AWAACCCC..',
      '.AWACCBBCBC.',
      '.AACBCBBCBB.',
      'ACBBDDDDBBBC',
      'CBDWWDDWWDBC',
      'CBDWWDDWWDBC',
      'CBDDDDDDDDBC',
      '.VPPDWWDPPV.',
      'VCCVVVVVVCCV',
      '.AA.VPPV.AA.',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
    ],
    animate(time, set) {
      // Four separate currents travel down the waving filaments.
      const pulse = Math.floor(time / 115)
      for (let i = 0; i < 4; i++) {
        const base = 1 + i * 3
        const size = i === 1 || i === 2 ? 9 : 6
        for (let j = 0; j < size; j++) {
          const x = base + Math.round(Math.sin(j * .7 - time / 400 + i * 1.4))
          const flare = (pulse + i * 3) % 12 === j
          set(x, 15 + j, flare ? 'W' : j === size - 1 ? 'Y' : i % 2 ? 'P' : 'C')
        }
      }
      for (let x = 2; x <= 9; x++) {
        if ((x + pulse) % 4 === 0) set(x, 13, 'A')
      }
      if (pulse % 28 === 0) {
        for (const x of [3, 4, 7, 8]) set(x, 9, 'D')
      }
      // A small cluster of bubbles above the jelly.
      for (const x of [2, 6, 9]) {
        const y = 3 - (Math.floor(time / 235) + x * 2) % 9
        if (y >= 0 && (y < 3 || x !== 6)) set(x, y, y ? 'C' : 'A')
      }
    },
  },
]
