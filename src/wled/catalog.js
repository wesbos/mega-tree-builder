// Effect IDs, labels and defaults from WLED v16.0.1, wled00/FX.cpp setupEffectData().
import { treeLooks } from './tree-looks.js'
import registry from './catalog.json' with { type: 'json' }

export const effects = registry.map(([id, metadata]) => {
  const [name, parameters = ''] = metadata.split('@')
  const [, , , flags = '', defaults = ''] = parameters.split(';')
  const settings = Object.fromEntries(defaults.split(',').filter(Boolean).map(pair => {
    const [key, value] = pair.split('=')
    return [key, Number(value)]
  }))
  return { id, name, settings, audio: /[fv]/.test(flags) }
}).concat(treeLooks)

export function samplingLayout(strands, rows) {
  // Preserve full resolution for ordinary trees, bound work on huge calculator designs.
  const scale = Math.min(1, Math.sqrt(8192 / (strands * rows)), 255 / Math.max(strands, rows))
  return {
    width: Math.max(1, Math.round(strands * scale)),
    height: Math.max(1, Math.round(rows * scale)),
    length: Math.min(strands * rows, 8192),
  }
}

export function frameOffsets(strands, rows, skip, layout, matrix) {
  const offsets = new Uint32Array(strands * Math.ceil(rows / skip))
  let i = 0
  for (let s = 0; s < strands; s++) {
    for (let r = 0; r < rows; r += skip) {
      // Geometry is built base-first. Matrix images start at the top left.
      const x = Math.floor(s * layout.width / strands)
      const y = Math.floor((rows - 1 - r) * layout.height / rows)
      const address = s * rows + (s % 2 ? rows - 1 - r : r)
      offsets[i++] = 3 * (matrix ? y * layout.width + x :
        Math.floor(address * layout.length / (strands * rows)))
    }
  }
  return offsets
}
