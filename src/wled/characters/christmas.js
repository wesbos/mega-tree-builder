// Twelve front-facing strands, doubled rows. Each beat redraws from the base pose.
const palette = {
  w: 0xfff8df, i: 0x82dfff, k: 0x06031a, b: 0x3059df, n: 0x202587,
  r: 0xff0835, d: 0xa00624, p: 0xff6297, s: 0xff9b62, y: 0xffcc28,
  a: 0xff9428, c: 0xbc440d, f: 0x7f250b, g: 0x00e95b, t: 0x008756,
  m: 0x0bffd9, v: 0x9c42ff, l: 0xec8aff,
}

function stamp(set, x, y, rows) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) set(x + i, y + j, row[i])
  })
}

function sparkle(set, x, y, wide, color) {
  if (wide) {
    set(x - 1, y, color)
    set(x + 1, y, color)
    set(x, y - 1, color)
    set(x, y + 1, color)
  }
  set(x, y, 'w')
}

export const christmas = [
  {
    name: 'Biscuit the Rescue Pup',
    keywords: 'dog puppy snow rescue',
    palette,
    rows: [
      '............',
      '............',
      '.....aa.....',
      '....ayra....',
      '...mmmmmm...',
      '..bmbbbbmb..',
      '.ccwwwwwwcc.',
      'acawwwwaaaca',
      'cawwkwakawac',
      'cfwwkwakawfc',
      '.fpwwkkwwpf.',
      '..wwwkkwww..',
      '...wkkkkw...',
      '....wppw....',
      '...bmmmmb...',
      '..mbbyybbm..',
      '..mbywwybm..',
      '..mbbyybbm..',
      '..bbbbbbbb..',
      '...mm..mm...',
      '...aw..wa...',
      '...ww..ww...',
      '..www..www..',
      '..iii..iii..',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 160) % 12
      const paw = [0, 1, 2, 3, 2, 3, 2, 3, 2, 1, 0, 0][beat]
      stamp(set, 0, 16, ['aw', 'ww', 'ii'])
      for (let j = 0; j < paw; j++) set(10, 17 - j, 'a')
      stamp(set, 10, 16 - paw, ['ww', 'pp', 'wi'])
      const flash = beat % 6
      if (flash < 4) sparkle(set, 3 + flash * 2, flash % 3 === 0 ? 3 : 1, flash === 1 || flash === 2, 'y')
      if (beat % 4 < 2) stamp(set, 5, 14, ['pp'])
      if (beat === 10) { set(4, 8, 'w'); set(7, 8, 'a') }
    },
  },
  {
    name: 'Pecan the Singing Chipmunk',
    keywords: 'squirrel carol music',
    palette,
    rows: [
      '............',
      '............',
      '............',
      '............',
      '....mmmm....',
      '..ca....ac..',
      '.cpsaffaspc.',
      '.caaaffaacc.',
      'vvaawffwaavv',
      'lvwkwccwkwvl',
      'lvwkwaawkwvl',
      'vvaawkkwaavv',
      'awwwwwwwwwwa',
      'aswwkkkkwwsa',
      '.awwwwwwwwa.',
      '..caaaaaac..',
      '..vvvvllvv..',
      '.cllvvllvlc.',
      '.acwwwwvlca.',
      '..awwwwvlc..',
      '..cawwwllc..',
      '...cc..cc...',
      '..aaa..aaa..',
      '..cff..ffc..',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 180) % 12
      const mouth = [1, 2, 1, 0, 2, 2, 1, 2, 1, 0, 0, 0][beat]
      if (mouth === 2) stamp(set, 4, 13, ['kwwk', 'kppk', 'ckkc'])
      if (mouth === 1) stamp(set, 4, 13, ['wkkw', 'wppw'])
      if (mouth === 0) stamp(set, 4, 14, ['awwa'])
      if (beat === 4 || beat === 5) { set(3, 9, 'w'); set(8, 9, 'w') }
      const lift = beat % 3 === 0 ? 1 : 0
      stamp(set, 1, 18 - lift, ['aa', 'ac'])
      stamp(set, 9, 18 - lift, ['aa', 'ca'])
      // Two eighth notes rise past the earmuffs on alternating beats.
      for (const [x, offset, color] of [[0, 0, 'y'], [9, 6, 'm']]) {
        const phase = (beat + offset) % 12
        if (phase < 7) stamp(set, x, 4 - phase, ['.' + color + color, '.' + color, color + color])
      }
    },
  },
  {
    name: 'Santa Waves',
    keywords: 'claus father christmas',
    palette,
    rows: [
      '............',
      '.....rrr....',
      '....prrrr...',
      '...prrrdrr..',
      '..prrrrr..ww',
      '..wwwwww..iw',
      '.iwwwwwww...',
      '..wsssssww..',
      '..wskssksw..',
      '.wwpsrrspww.',
      '.wwwwsswwww.',
      '..wwwkkwww..',
      '.rwiwwwwiwr.',
      '.rrwwwwwwrr.',
      '.drriwwirrd.',
      '.wrrrwwrrrw.',
      '.wkkkkkkkkw.',
      '..kkykkykk..',
      '..rrryyrrr..',
      '..wwwwwwww..',
      '...rr..rr...',
      '...dd..dd...',
      '..nnn..nnn..',
      '.bbnn..nnbb.',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 185) % 12
      const wave = [0, 1, 3, 4, 3, 4, 3, 4, 2, 1, 0, 0][beat]
      if (wave) {
        for (let i = 0; i < wave; i++) set(1, 15 - i, 'r')
        stamp(set, 0, 14 - wave, ['ww', 'wi', 'rr'])
      }
      stamp(set, 10, 16, ['ww', 'ii'])
      if (beat === 5 || beat === 6) stamp(set, 6, 8, ['ks'])
      if (beat % 4 < 2) stamp(set, 5, 11, ['kk', 'pp'])
      if (beat < 4) sparkle(set, 2, 2, beat === 1, 'y')
      if (beat >= 6 && beat < 10) sparkle(set, 9, 1, beat === 7, 'i')
    },
  },
  {
    name: 'Nutcracker Drumroll',
    keywords: 'soldier toy drummer',
    palette,
    rows: [
      '.....rr.....',
      '....prr.....',
      '.....d......',
      '...yyyyyy...',
      '...bnnnnb...',
      '...bnyynb...',
      '...bnyynb...',
      '..yyyyyyyy..',
      '..wskssksw..',
      '..wskssksw..',
      '..sskrrkss..',
      '...kkkkkk...',
      '...swwwws...',
      '..yyrrrryy..',
      '..rrryyrrr..',
      '...rdyydr...',
      '...yyyyyy...',
      '...bwiwib...',
      '...biwiwb...',
      '...yyyyyy...',
      '...bn..nb...',
      '...bn..nb...',
      '...nn..nn...',
      '..byy..yyb..',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 135) % 8
      for (const left of [true, false]) {
        const lift = [0, 1, 3, 2][(beat + (left ? 0 : 2)) % 4]
        const x = left ? 1 : 10, dx = left ? 1 : -1
        set(x, 15, 'r')
        set(x, 16 - Math.floor(lift / 2), 'w')
        set(x + dx, 15 - Math.floor(lift / 2), 'a')
        set(x + 2 * dx, 16 - lift, 'y')
        if (!lift) {
          set(x + 2 * dx, 16, 'w')
          set(x - dx, 13, 'y')
          set(x - dx, 12, 'w')
        }
        if (beat === (left ? 2 : 6)) stamp(set, left ? 2 : 7, 22, ['byb', '...'])
      }
      set(beat < 4 ? 3 : 7, 1, 'p')
    },
  },
  {
    name: 'Frost the Snow Dragon',
    keywords: 'ice wings winter',
    palette,
    rows: [
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      '.....ll.....',
      '..i..vv..i..',
      '..wiimmiiw..',
      '..immmmmmi..',
      '.mmwwmmwwmm.',
      '.tmwkmmkwmt.',
      '..mmkmmkmm..',
      '..tmiiiimt..',
      '...ikiiki...',
      '...tmmmmt...',
      '....twwt....',
      '...tmwwmt...',
      '...miwwim...',
      '...tiyyit...',
      '...mtwwtm...',
      '...tm..mt...',
      '..imm..mmi..',
      '..wwi..iww..',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 170) % 12
      const lift = [0, 1, 2, 3, 2, 1][beat % 6]
      for (const x of [0, 11]) {
        const dx = x ? -1 : 1
        for (let j = 0; j < 5; j++) {
          set(x, 15 + j - lift, j === 0 ? 'l' : 'v')
          set(x + dx, 16 + j - lift, j % 2 ? 'v' : 'b')
          set(x + dx * 2, 17 + j - Math.floor(lift / 2), 'v')
        }
      }
      // A little cloud freezes into a pair of stars.
      if (beat < 5) stamp(set, 5, 14, ['ww', 'ii'])
      if (beat < 7) {
        sparkle(set, 5 - Math.floor(beat / 2), 10 - beat * 2, beat > 2, 'i')
        if (beat > 1) sparkle(set, 6 + Math.floor(beat / 2), 12 - beat * 2, beat > 3, 'm')
      }
      if (beat === 9) { set(4, 11, 'w'); set(7, 11, 'w') }
    },
  },
  {
    name: 'Sprig the Surprise Elf',
    keywords: 'present gift toy box',
    previewMs: 1050,
    palette,
    rows: [
      ...Array(16).fill('............'),
      '.ddrryyrrdd.',
      '.dprryyrrrd.',
      '.drrryyrrrd.',
      '.drrryyrrrd.',
      '.drrryyrrrd.',
      '.drrryyrrrd.',
      '.drrryyrrrd.',
      '.ddddyydddd.',
    ],
    animate(time, set) {
      const beat = Math.floor(time / 210) % 14
      const rise = [0, 4, 9, 11, 10, 10, 10, 10, 10, 10, 8, 3, 0, 0][beat]
      const elf = ['.....gg.....', '....gggg....', '...gggggt...', '..tttttttt..',
        '.saccccccas.', '.ssskssksss.', '..spssssps..',
        '...sskkss...', '....wwww....', '...ggyygg...', '...tgyygt...']
      stamp(set, 0, 16 - rise, elf.slice(0, rise))
      const lid = 14 - rise
      stamp(set, 0, lid - 2, ['...yy..yy...', '...ayyyya...', 'rrrrryyrrrrr', 'dppppyyppppd'])
      if (rise >= 8) {
        stamp(set, 1, 15, ['ww', 'wi'])
        stamp(set, 9, 15, ['ww', 'iw'])
        sparkle(set, beat % 4 < 2 ? 1 : 10, 2, beat % 2 === 0, 'y')
      }
    },
  },
]
