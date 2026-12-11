import { openai, codex } from './logo-masks.js'

export const logoPeriodMs = 8000
const masks = new Map([['openai-orbit', openai], ['codex-orbit', codex]].map(([name, rows]) =>
  [name, rows.map(row => Uint8Array.from(row, digit => parseInt(digit, 16) / 15 * 255))]))

// Sample between LEDs as the emblem passes from one strand to the next.
function coverage(mask, u, v) {
  const x = u * 32 - .5, y = v * 32 - .5
  const left = Math.floor(x), top = Math.floor(y)
  const pixel = (dx, dy) => mask[top + dy]?.[left + dx] ?? 0
  const mix = (a, b, t) => a + (b - a) * t
  return mix(mix(pixel(0, 0), pixel(1, 0), x - left),
    mix(pixel(0, 1), pixel(1, 1), x - left), y - top)
}

export function logoFrames(pattern, angles) {
  const mask = masks.get(pattern)
  if (!mask) return
  const halfTurn = Math.PI
  const halfWidth = halfTurn * .48
  const columns = new Float64Array(angles.length)
  return time => {
    const progress = Math.max(0, (time % logoPeriodMs - 2000) / (logoPeriodMs - 2000))
    const rotation = 2 * halfTurn * progress * progress * (3 - 2 * progress)
    for (let x = 0; x < angles.length; x++) {
      const angle = angles[x] - rotation
      const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle))
      columns[x] = .5 + wrapped / (2 * halfWidth)
    }
    return (height, _angle, x) => {
      const v = (.64 - height) / .46, u = columns[x]
      if (v < 0 || v > 1 || u < 0 || u > 1) return 0
      const ink = coverage(mask, u, v)
      if (pattern === 'openai-orbit') return Math.round(ink) * 0x010101
      // Codex's lavender-to-blue cloud and bright terminal prompt.
      // Widen the prompt for the roughly twelve visible columns on the real tree.
      const inside = u > .19 && u < .82 && v > .27 && v < .74
      const chevron = Math.abs(u - (.44 - Math.abs(v - .49) * 1.05))
      const dash = Math.max(Math.abs(v - .63), Math.abs(u - .63) - .068)
      const distance = Math.min(Math.max(chevron, Math.abs(v - .49) - .12), dash)
      const prompt = inside ? Math.min(1, Math.max(0, (.055 - distance) / .027)) : 0
      const cloud = inside ? 255 : ink
      const white = 255 * prompt
      const channel = (start, end) => Math.round(white + (1 - prompt) * cloud * (start + (end - start) * v) / 255)
      return channel(177, 57) << 16 | channel(167, 65) << 8 | channel(255, 255)
    }
  }
}
