// Each pose is a fresh overlay on a 12 × 24 sprite. Coordinates start at the top left.
function stamp(set, x, y, rows) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) set(x + dx, y + dy, row[dx])
  })
}

export const forest = [
  {
    name: 'Fern the Trail Fox',
    palette: {
      f: 0xff6925, r: 0xc62c16, h: 0xffab36, w: 0xffedc2, k: 0x09021b,
      p: 0xff5982, t: 0x00edcc, b: 0x11729d, g: 0xffd731, l: 0xffffec,
    },
    rows: [
      '............',
      '............',
      '............',
      '..r......r..',
      '..ff....ff..',
      '..fpf..fpf..',
      '..fphhhfpf..',
      '..fffhhfff..',
      '.ffwwffwwff.',
      '.fwkkwwkkwf.',
      '.wwklwwlkww.',
      '..wwwkkwww..',
      '...wwwwww...',
      '...bttttb...',
      '..tttggtt...',
      '..bfbtbff...',
      '...fbbtfr...',
      '...ftbbfr...',
      '...bggrrb...',
      '...bbffbb...',
      '...rf..fr...',
      '...kk..kk...',
      '..rkk..kkr..',
      '............',
    ],
    animate(time, set) {
      const phase = Math.floor(time / 180) % 8
      const sway = [0, 0, 1, 2, 2, 2, 1, 0][phase]
      // White-tipped tail swings beside the satchel.
      stamp(set, 9, 12 + sway, ['..w', '.ww', '.wf', 'hff', 'ffr', 'fr.', 'r..'])
      if (sway < 2) stamp(set, 9, 19, ['r..'])
      // A lantern swings opposite the tail, dangling from the left paw.
      stamp(set, 0, 15, ['.gg', '.g.'])
      const y = 16 + (sway === 0 ? 1 : 0)
      stamp(set, 0, y, ['.g.', 'rrr', 'ghg', 'rrr'])
      set(1, y + 2, phase % 3 === 0 ? 'g' : 'l')
      if (time % 2880 < 180) {
        stamp(set, 7, 9, ['kk', 'ww'])
        stamp(set, 8, 3, ['..', 'fff'])
      }
      const spark = Math.floor(time / 240) % 6
      set(5 + (spark % 2), 5 - spark, spark % 2 ? 'l' : 'g')
    },
  },
  {
    name: 'Fig the Spore Mage',
    palette: {
      r: 0xb71c5a, f: 0xff3351, p: 0xff86a3, w: 0xfff6cb, g: 0xffbc42,
      k: 0x16082a, t: 0x35fae6, b: 0x3082f7, v: 0x6529bd, a: 0xc18aff,
    },
    rows: [
      '............',
      '............',
      '............',
      '....rffr....',
      '...fppwff...',
      '..fpffwwfr..',
      '..fwwffffr..',
      '.fwwfffpwfr.',
      '.ffffwwfwfr.',
      'rfffrffrrffr',
      'rggggggggggr',
      '...wwwwwg...',
      '...wkwwkg...',
      '...wkwwkg...',
      '...pwwwwp...',
      '....gwwg....',
      '...vaaatv...',
      '..bvgttgvb..',
      '..abvgtvba..',
      '...bvavvb...',
      '..bavvavvb..',
      '..vvtvvvtv..',
      '...gg..gg...',
      '............',
    ],
    animate(time, set) {
      // Two motes lift off the palms and meet in a burst above the cap.
      const beat = Math.floor(time / 145) % 20
      const lift = beat < 6 ? Math.floor(beat / 2) : 2
      for (const side of [0, 1]) {
        const hand = side ? 10 : 1
        for (let y = 17 - lift; y <= 18; y++) set(hand, y, 'v')
        set(hand, 16 - lift, 'w')
        const x = [1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4][beat]
        if (x !== undefined) {
          set(side ? 11 - x : x, 15 - beat + Math.floor(beat / 8), beat % 2 ? 'w' : 't')
        }
      }
      if (beat >= 16) {
        stamp(set, 4, 0, beat === 17 ? ['.tt.', 'twwt', '.tt.'] : ['....', '.ww.', '....'])
        if (beat > 17) for (const x of [3, 8]) set(x, beat - 18, 'a')
      }
      if (beat > 15) stamp(set, 3, 12, ['wwwwwg', 'kkwwkk'])
      set(6, 18, beat % 4 < 2 ? 't' : 'w')
    },
  },
  {
    name: 'Atlas the Book Owl',
    palette: {
      v: 0x6030ad, b: 0x375de9, a: 0xba85ff, w: 0xffedb7, g: 0xffb124,
      k: 0x100329, y: 0xffea48, t: 0x16e4c1, l: 0xfffffa,
    },
    rows: [
      '............',
      '............',
      '............',
      '............',
      '.a........a.',
      '.va......av.',
      '.vvaavvaavv.',
      '..bbbaabbb..',
      '.bwwwbbwwwb.',
      '.wyyywwyyyw.',
      '.wykkvvkkyw.',
      '.wylkvvklyw.',
      '.vwwwggwwwv.',
      '..bwaggawb..',
      '..bvawwavb..',
      '.bvvvaavvvb.',
      '.btt....ttb.',
      '.atwttttwta.',
      '.vtwwwgwwtv.',
      '.vtwwwgwwtv.',
      '..ttwwgwtt..',
      '...vttttv...',
      '..ggg..ggg..',
      '............',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 210) % 16
      // Read from left to right until a page curls up over the spine.
      const gaze = Math.min(2, Math.floor(beat / 4))
      for (const x of [2, 7]) {
        stamp(set, x, 10, ['yyy', 'yyy'])
        if (beat === 14) stamp(set, x, 11, ['kkk'])
        else stamp(set, x + gaze, 10, ['k', 'k'])
      }
      if (beat < 12) {
        set(3 + (beat % 3), 18 + Math.floor(beat / 6), 'g')
        set(7 + (beat % 2), 19, 'g')
      } else {
        const x = 8 - (beat - 12)
        stamp(set, x, 15, ['l', 'lw', 'ww', 'ww', 'ww'])
        set(6, 19, 'g')
      }
      // A little crescent and two blinking stars.
      stamp(set, 4, 0, ['.gy', 'y..', 'yyg'])
      set(2, 2, beat % 4 ? 'a' : 'l')
      set(9, 3, beat % 5 ? 'b' : 'y')
    },
  },
  {
    name: 'Cinder the Hatchling',
    palette: {
      d: 0x156091, t: 0x00d7a1, m: 0x96ff9b, g: 0xffc036, w: 0xffffc9,
      k: 0x090423, v: 0x8037dc, p: 0xfb5fa7, r: 0xff361c, f: 0xff8b12,
    },
    rows: [
      '............',
      '............',
      '............',
      '...g....g...',
      '...wg..gw...',
      '...ggttgg...',
      '..dttmmttd..',
      '.tdttttttdt.',
      '.dtwwttwwtd.',
      '..twkttkwt..',
      '..tmkttkmt..',
      '...tmmmmt...',
      '...mkmmkm...',
      '...dttttd...',
      '....tggt....',
      '....tgwt....',
      '...dtggtd...',
      '...ttwwtt...',
      '...dtggtd...',
      '...tmmmmt...',
      '...td..dt...',
      '..dtt..ttd..',
      '..ggg..ggg..',
      '............',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 140) % 24
      const flap = [0, 1, 2, 2, 1, 0][beat % 6]
      for (let y = 0; y < 6; y++) {
        const wing = ['..d', '.dv', 'dvp', 'vpp', 'v.v', '...'][y]
        for (let x = 0; x < 3; x++) {
          set(x, 11 + y + flap, wing[2 - x])
          set(11 - x, 11 + y + flap, wing[2 - x])
        }
      }
      // A deep breath, then a tiny column of sparks.
      if (beat >= 8 && beat < 12) stamp(set, 4, 14, ['mmmg', 'mwwg', 'mwwg'])
      if (beat >= 12 && beat < 20) {
        stamp(set, 4, 13, ['krrk', 'tfft'])
        const length = [1, 2, 3, 4, 5, 4, 3, 1][beat - 12]
        for (let i = 0; i < length; i++) {
          const x = 5 + ((beat + i) % 2)
          set(x, 14 + i, i + 1 === length ? 'r' : 'w')
          set(11 - x, 14 + i, 'f')
          if (i > 0 && i + 1 < length) {
            set(4, 14 + i, 'r')
            set(7, 14 + i, 'r')
          }
        }
        set(4 + beat % 4, 15 + length, 'g')
      }
      if (beat === 21 || beat === 22) stamp(set, 3, 8, ['tttttt', 'kkttkk', 'mttttm'])
    },
  },
]
