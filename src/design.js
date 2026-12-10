import { createDrawing } from './wled/drawing.js'

export function designPixels({ palette, rows }, repeat = false) {
  const colors = palette.map(hex => hex.match(/../g).map(pair => parseInt(pair, 16)))
  const { rgb, width, height } = createDrawing()
  const left = width / 4, face = width / 2
  for (let y = 0; y < height; y++) {
    const row = rows[Math.floor(y / 2)]
    for (let x = 0; x < width; x++) {
      if (!repeat && (x < left || x >= left + face)) continue
      const color = colors[row.charCodeAt((x + face - left) % face) - 65]
      if (color) rgb.set(color, (y * width + x) * 3)
    }
  }
  return rgb
}

export function mountDesign(editor) {
  const $ = id => document.getElementById('design-' + id)
  const dialog = $('dialog'), prompt = $('prompt'), go = $('go'), status = $('status')
  let design, request
  $('open').hidden = false
  $('open').onclick = () => dialog.showModal()
  $('close').onclick = () => dialog.close()
  dialog.onclose = () => request?.abort()
  $('form').onsubmit = async event => {
    event.preventDefault()
    if (!prompt.value.trim() || request) return
    request = new AbortController()
    go.disabled = prompt.disabled = true
    $('result').hidden = $('apply').hidden = true
    status.textContent = 'Drawing your design…'
    try {
      const response = await fetch('/api/design', {
        method: 'POST', signal: request.signal,
        headers: { 'Content-Type': 'application/json', 'X-Tree-Builder': '1' },
        body: JSON.stringify({ prompt: prompt.value.trim() }),
      })
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      design = result
      const ctx = $('preview').getContext('2d')
      ctx.fillStyle = '#07110e'
      ctx.fillRect(0, 0, 144, 300)
      design.rows.forEach((row, y) => [...row].forEach((pixel, x) => {
        if (pixel === '.') return
        ctx.fillStyle = '#' + design.palette[pixel.charCodeAt(0) - 65]
        ctx.fillRect(x * 12 + 1, y * 12 + 1, 10, 10)
      }))
      status.textContent = ''
      go.textContent = 'Try again'
      $('result').hidden = $('apply').hidden = false
      $('apply').scrollIntoView({ block: 'nearest' })
    } catch (error) {
      status.textContent = request.signal.aborted ? '' : error.message || 'Generation failed. Try again.'
    } finally {
      request = null
      go.disabled = prompt.disabled = false
    }
  }
  $('apply').onclick = () => {
    dialog.close()
    editor.applyDesign(designPixels(design, $('repeat').checked))
  }
}
