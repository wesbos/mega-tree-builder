// Effect IDs, labels and defaults from WLED v16.0.1, wled00/FX.cpp setupEffectData().
import { drawingId } from './drawing.js'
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
}).concat(treeLooks, { id: drawingId, name: 'My drawing', artwork: true })

// Faces, images, lettering and figurative effects have a viewing direction.
const artwork = new Set([
  drawingId,
  ...treeLooks.filter(look => look.artwork).map(look => look.id),
  -8, -11, // singing faces
  53, 122, // GIF and scrolling text
  58, 82, 186, // ICU, Halloween Eyes and Akemi
  118, 119, 120, 126, 151, 200, // spaceships, bees, riders, octopus and arcade artwork
  -6, // decorated evergreen
])
export const isArtwork = id => artwork.has(id)

// On the installed 24-run tree, WLED column 22 sits under the star.
// Keep the controller coordinates intact and map them to the model's front (12).
export const frontOffset = 10
export function previewShift(id, shift, strands, angle) {
  const installedLayout = strands === 24 && angle === 360
  // Other builds still show the default artwork facing the viewer, but have
  // no known wiring offset for ordinary patterns.
  return shift - (installedLayout || isArtwork(id) ? frontOffset : 0)
}

export function samplingLayout(strands, rows) {
  // Preserve full resolution for ordinary trees, bound work on huge calculator designs.
  const scale = Math.min(1, Math.sqrt(8192 / (strands * rows)), 255 / Math.max(strands, rows))
  return {
    width: Math.max(1, Math.round(strands * scale)),
    height: Math.max(1, Math.round(rows * scale)),
    length: Math.min(strands * rows, 8192),
  }
}

export function frameOffsets(strands, rows, skip, layout, matrix, shift = 0) {
  const offsets = new Uint32Array(strands * Math.ceil(rows / skip))
  let i = 0
  for (let dest = 0; dest < strands; dest++) {
    const s = ((dest - shift) % strands + strands) % strands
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
