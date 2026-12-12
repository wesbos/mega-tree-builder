import { holidayPicks, holidaySimulation } from './holiday-picks.js'
import { christmasFrames } from './christmas-patterns.js'
import { logoFrames } from './logo-looks.js'
import { characterFrames, characterLooks } from './characters/index.js'
import { sproutFrames } from './sprout.js'
import { monsterFrames } from './monster.js'
import { grinchFrames } from './grinch.js'
import { holidayFrames } from './holiday-looks.js'
import { strandAngle } from '../model.js'

// Negative IDs identify local looks in saved builds. Firmware IDs start at zero.
export const treeLooks = [
  { id: -1, name: 'Aurora · custom', pattern: 'aurora', previewMs: 0 },
  { id: -2, name: 'Candy cane · custom', pattern: 'candy', previewMs: 0 },
  { id: -3, name: 'Stacking garlands', pattern: 'garlands', previewMs: 4650 },
  { id: -4, name: 'Crossed spirals', pattern: 'spirals', previewMs: 1700 },
  { id: -5, name: 'Snow accumulation', pattern: 'snowbank', previewMs: 9400 },
  { id: -6, name: 'Decorated evergreen', pattern: 'evergreen', previewMs: 2100 },
  { id: -7, name: 'Icicle meteors', pattern: 'icicles', previewMs: 3200 },
  { id: -8, name: 'Singing Grinch', pattern: 'grinch', previewMs: 1000 },
  { id: -9, name: 'Rainbow bands', pattern: 'rainbow-bands', previewMs: 2200 },
  { id: -10, name: 'Gold and white shimmer', pattern: 'gold-shimmer', previewMs: 1200 },
  { id: -11, name: 'Singing Christmas Monster', pattern: 'monster', previewMs: 625 },
  { id: -12, name: 'Sprout the Green Monster', pattern: 'sprout', artwork: true, previewMs: 450 },
  { id: -13, name: 'OpenAI Blossom Orbit', pattern: 'openai-orbit', artwork: true, previewMs: 0 },
  { id: -14, name: 'Codex Cloud Orbit', pattern: 'codex-orbit', artwork: true, previewMs: 0 },
  { id: -15, name: 'Christmas Sweater', pattern: 'sweater', artwork: true, previewMs: 420 },
  { id: -16, name: 'Christmas Bells', pattern: 'bells', artwork: true, previewMs: 360 },
  { id: -17, name: 'Christmas Lights', pattern: 'lights', previewMs: 390 },
  { id: -18, name: 'Peppermint Pinwheel', pattern: 'peppermint', keywords: 'Christmas candy', previewMs: 260 },
  ...holidayPicks.map(({ id, name, pattern, previewMs, number }) => ({
    id, name, pattern, previewMs, artwork: true, keywords: 'Holiday picks #' + String(number).padStart(2, '0'),
  })),
  ...characterLooks,
]

const auroraStops = [0x00ff00, 0x00b8ff, 0x203bff, 0xa42bff, 0xfb2999, 0x6644ff, 0x00ff00]
const tau = Math.PI * 2

function toLinear(byte) {
  const channel = byte / 255
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}
function toByte(linear) {
  const channel = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055
  return Math.round(255 * channel)
}

// Match the tree renderer's linear-light gradient while sending byte RGB to its worker.
const auroraPalette = new Uint32Array((auroraStops.length - 1) * 256)
for (let i = 0; i < auroraPalette.length; i++) {
  const stop = Math.floor(i / 256)
  const mix = (i % 256) / 256
  for (const shift of [16, 8, 0]) {
    const from = toLinear((auroraStops[stop] >> shift) & 255)
    const to = toLinear((auroraStops[stop + 1] >> shift) & 255)
    auroraPalette[i] |= toByte(from + (to - from) * mix) << shift
  }
}

export function treeLookColor(pattern, heightRatio, angleRadians, timeMs = 0) {
  if (pattern === 'warm') return 0xffb869
  if (pattern === 'candy') {
    const stripe = heightRatio * 19 + angleRadians * 2 - tau * ((timeMs % 5200) / 5200)
    return Math.sin(stripe) > 0 ? 0xff0000 : 0xffebd9
  }
  const phase = heightRatio * 1.32 + angleRadians / tau * 0.72 + 0.04 - (timeMs % 14000) / 14000
  return auroraPalette[Math.floor((phase - Math.floor(phase)) * auroraPalette.length)]
}

export function treeLookSimulation(pattern, width, height, angle = 360, cues) {
  if (pattern.startsWith('holiday-')) return holidaySimulation(pattern, width, height, angle)
  const pixels = new Uint8Array(width * height * 3)
  const shape = { strands: width, angle }
  const angles = Array.from({ length: width }, (_, x) => width === 1 ? 0 : strandAngle(shape, x))
  const prepare = pattern === 'sprout' ? sproutFrames(width, angle)
    : pattern === 'monster' ? monsterFrames(width, angle, cues)
    : pattern === 'grinch' ? grinchFrames(angle, cues)
    : christmasFrames(pattern, width, angle) ?? logoFrames(pattern, angles) ??
      characterFrames(pattern, width, angle) ?? holidayFrames(pattern, width, height)
  return {
    matrix: true,
    frame(timeMs) {
      const colorAt = prepare ? prepare(timeMs) : (h, a) => treeLookColor(pattern, h, a, timeMs)
      let offset = 0
      for (let y = 0; y < height; y++) {
        const heightRatio = 1 - y / Math.max(1, height - 1)
        for (let x = 0; x < width; x++) {
          const rgb = colorAt(heightRatio, angles[x], x)
          pixels[offset++] = rgb >> 16
          pixels[offset++] = (rgb >> 8) & 255
          pixels[offset++] = rgb & 255
        }
      }
      return pixels
    },
  }
}
