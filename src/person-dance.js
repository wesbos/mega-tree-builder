// These joints are shared by the skin, suit, shoes and facial meshes.
export function createDancer(figure) {
  const joint = name => figure.getObjectByName('Dance' + name)
  const hips = joint('Hips'), chest = joint('Chest'), head = joint('Head')
  const sides = ['L', 'R'].map(side =>
    ['Shoulder', 'Elbow', 'Hip', 'Knee', 'Ankle'].map(name => joint(name + side)))
  const origin = hips.position.clone()
  let move = -1, direction = 1, beatLength = 0.5, beats = 8, elapsed = 0

  function pose(time, amount) {
    const beat = time * 2 * Math.PI / beatLength
    const swing = Math.sin(beat) * direction
    const bounce = Math.sin(beat * 2)
    hips.position.copy(origin)
    hips.position.x += .035 * swing * amount
    hips.position.y -= .022 * (1 - bounce) * amount
    hips.rotation.y = .14 * swing * amount
    chest.rotation.set(-.06 * amount, -.23 * swing * amount, .11 * swing * amount)
    head.rotation.set(.13 * bounce * amount, .23 * swing * amount, -.18 * swing * amount)
    sides.forEach(([shoulder, elbow, hip, knee, ankle], index) => {
      const sign = index ? -1 : 1
      const step = Math.max(0, swing * sign)
      hip.rotation.x = -(.09 + .42 * step) * amount
      knee.rotation.x = (.18 + .65 * step) * amount
      ankle.rotation.x = -(.09 + .18 * step) * amount
      let lift, bend, forward
      switch (move) {
        case 0: // Alternating disco points.
          lift = .24 + 2.35 * step
          bend = -.34 * (1 - step)
          forward = -.16
          break
        case 1: // Chicken wings: elbows out, fists tucked, double flap.
          lift = .72 + .34 * bounce
          bend = -2.05
          forward = -.42
          break
        case 2: // Robot arms lock on each beat.
          lift = .48 + .28 * Math.tanh(4 * swing * sign)
          bend = -1.45
          forward = -.62 - .54 * Math.tanh(4 * swing * sign)
          break
        default: // Two-handed sprinkler, then sweep back.
          lift = sign === direction ? 1.12 : .67
          bend = sign === direction ? -.12 : -1.82
          forward = -.78 + .29 * swing
      }
      shoulder.rotation.set(forward * amount, .17 * swing * amount, sign * lift * amount)
      elbow.rotation.set(bend * amount, 0, -sign * .15 * amount)
    })
  }
  return {
    start() {
      move = (move + 1 + Math.floor(Math.random() * (move < 0 ? 4 : 3))) % 4
      direction = Math.random() < .5 ? -1 : 1
      beatLength = .43 + Math.random() * .23
      beats = Math.random() < .5 ? 6 : 8
      elapsed = 0
    },
    advance(dt) {
      elapsed += dt
      const remaining = beatLength * beats - elapsed
      const fade = Math.max(0, Math.min(1, elapsed / .35, remaining / .4))
      pose(elapsed, fade * fade * (3 - 2 * fade))
      return remaining > 0
    },
    reset() { pose(0, 0) },
  }
}
