// Drawing coordinates run left to right, top to bottom, with the audience in the middle.
export const drawingId = -200
export const drawingWidth = 24
export const drawingHeight = 50

export function createDrawing() {
  return { width: drawingWidth, height: drawingHeight, rgb: new Uint8Array(drawingWidth * drawingHeight * 3), revision: 0 }
}

export function drawingPixels(drawing, width, height) {
  if (width === drawing.width && height === drawing.height) return drawing.rgb
  const rgb = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y * drawing.height / height)
    for (let x = 0; x < width; x++) {
      const i = 3 * (row * drawing.width + Math.floor(x * drawing.width / width))
      rgb.set(drawing.rgb.subarray(i, i + 3), 3 * (y * width + x))
    }
  }
  return rgb
}

// Interpolate sparse pointer events. On the cone, take the short way across the seam.
export function stroke(drawing, from, to, color, size, wrap) {
  const { width, height, rgb } = drawing
  let dx = to.x - from.x
  if (wrap && Math.abs(dx) > width / 2) dx -= Math.sign(dx) * width
  const dy = to.y - from.y
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1)
  const radius = (size - 1) / 2
  let changed = false
  for (let i = 0; i <= steps; i++) {
    const cx = Math.round(from.x + dx * i / steps)
    const cy = Math.round(from.y + dy * i / steps)
    for (let y = cy - radius; y <= cy + radius; y++) {
      if (y < 0 || y >= height) continue
      for (let x = cx - radius; x <= cx + radius; x++) {
        if (!wrap && (x < 0 || x >= width)) continue
        if ((x - cx) ** 2 + (y - cy) ** 2 > (radius + .25) ** 2) continue
        const at = (y * width + (x + width) % width) * 3
        if (rgb[at] === color[0] && rgb[at + 1] === color[1] && rgb[at + 2] === color[2]) continue
        rgb.set(color, at)
        changed = true
      }
    }
  }
  return changed
}
