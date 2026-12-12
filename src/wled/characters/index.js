import { christmas } from './christmas.js'
import { winter } from './winter.js'
import { forest } from './forest.js'
import { cosmic } from './cosmic.js'
import { yeti } from './yeti.js'
import { trio } from './trio.js'
import { beetle } from './beetle.js'

// Keep each sprite's ID stable across saved builds. Append new art to a collection.
const collections = [
  { first: -101, theme: 'Winter', sprites: [...winter, yeti] },
  { first: -121, theme: 'Woodland', sprites: [...forest, trio] },
  { first: -141, theme: 'Space', sprites: [...cosmic, beetle] },
  { first: -161, theme: 'Christmas', sprites: christmas },
]
const cast = collections.flatMap(({ first, theme, sprites }) =>
  sprites.map((sprite, index) => ({ id: first - index, name: sprite.name, theme, sprite, index })))
const parade = { id: -100, name: 'Pixel Parade', theme: 'Classic' }
export const characterLooks = [parade, ...cast].map(({ id, name, theme, sprite }) =>
  ({
    id, name, theme, artwork: true, pattern: 'sprite' + id, keywords: sprite?.keywords,
    previewMs: sprite ? sprite.previewMs ?? 320 : 12320,
  }))

// Interleave the three classic collections to match the installed 90-second Pixel Parade.
const lineup = cast.filter(actor => actor.theme !== 'Christmas').sort((a, b) => a.index - b.index)
const sceneMs = 6000
export const paradeScenes = lineup.map(({ id }) => ({ id, durationMs: sceneMs }))
const byPattern = new Map(characterLooks.map((look, i) => [look.pattern, i ? [cast[i - 1]] : lineup]))

export function characterFrames(pattern, width, angle) {
  const actors = byPattern.get(pattern)
  if (!actors) return
  // A full wrap uses the front semicircle. A half tree uses every strand.
  const visible = Math.max(1, Math.round(width * Math.min(1, 180 / angle)))
  const left = Math.floor((width - visible) / 2)
  const columns = Array.from({ length: width }, (_, x) =>
    x < left || x >= left + visible ? -1 : Math.floor((x - left + .5) * 12 / visible))
  const art = new Uint32Array(12 * 24)
  const bases = actors.map(({ sprite }) => Uint32Array.from(sprite.rows.join(''), key => sprite.palette[key] ?? 0))
  let palette
  function set(x, y, key) {
    if (x >= 0 && x < 12 && y >= 0 && y < 24) art[y * 12 + x] = palette[key] ?? 0
  }
  function colorAt(h, _a, x) {
    const col = columns[x]
    if (col < 0) return 0
    return art[Math.min(23, Math.floor((1 - h) * 24)) * 12 + col]
  }
  return time => {
    const index = Math.floor(time / sceneMs) % actors.length
    const { sprite } = actors[index]
    palette = sprite.palette
    art.set(bases[index])
    sprite.animate(actors.length === 1 ? time : time % sceneMs, set)
    return colorAt
  }
}
