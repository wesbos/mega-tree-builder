import { createDrawing, drawingId, stroke } from './wled/drawing.js'

const $ = id => document.getElementById(id)
const storageKey = 'mega-tree-paint-v1'
const colors = ['#ff254c', '#ff8215', '#ffe533', '#25f675', '#00eaff', '#316aff', '#af56ff', '#ff49ad', '#ffffff']
const erase = [0, 0, 0]

export function mountDrawing({ choose, preview, wrap }) {
  const drawing = createDrawing()
  const { width, height, rgb } = drawing
  const undo = [], redo = []
  const panel = $('draw-editor'), grid = $('draw-grid'), stage = $('canvas')
  $('draw-map').open = !matchMedia('(max-width: 820px)').matches
  const ctx = grid.getContext('2d')
  const cell = 16
  grid.width = width * cell
  grid.height = height * cell
  let tool = 'brush', color = colors[0], size = 1, gesture, raf
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved?.length === rgb.length) rgb.set(saved)
  } catch { /* Local storage can be unavailable. */ }

  function refresh() {
    raf = 0
    ctx.fillStyle = '#070e0e'
    ctx.fillRect(0, 0, grid.width, grid.height)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = 3 * (x + y * width)
      const lit = rgb[i] || rgb[i + 1] || rgb[i + 2]
      ctx.fillStyle = lit ? 'rgb(' + rgb.subarray(i, i + 3).join(',') + ')' :
        x >= 6 && x < 18 ? '#344943' : '#1d2d2c'
      ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2)
    }
    $('draw-undo').disabled = !undo.length
    $('draw-redo').disabled = !redo.length
    if (!panel.hidden) preview()?.refreshDrawing()
  }
  function changed() {
    drawing.revision++
    if (!raf) raf = requestAnimationFrame(refresh)
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...rgb]))
      $('draw-save').textContent = 'Saved locally'
    } catch { $('draw-save').textContent = 'Session only' }
  }
  function remember(before) {
    undo.push(before)
    if (undo.length > 60) undo.shift()
    redo.length = 0
  }
  function history(source, target) {
    if (!source.length || gesture) return
    target.push(rgb.slice())
    rgb.set(source.pop())
    changed()
    save()
  }
  $('draw-undo').onclick = () => history(undo, redo)
  $('draw-redo').onclick = () => history(redo, undo)
  $('draw-clear').onclick = () => {
    if (!rgb.some(Boolean) || gesture) return
    remember(rgb.slice())
    rgb.fill(0)
    changed()
    save()
  }
  function selectTool(next) {
    tool = next
    for (const button of panel.querySelectorAll('[data-pen]'))
      button.setAttribute('aria-pressed', button.dataset.pen === tool)
    stage.classList.toggle('painting', !panel.hidden && tool !== 'orbit')
    $('draw-tip').textContent = tool === 'orbit' ? 'Drag the tree to turn it. The grid still paints.' :
      'Draw on the tree or grid. Drag outside the tree to turn it.'
  }
  function selectColor(value) {
    color = value
    $('draw-color').value = color
    for (const button of $('draw-palette').querySelectorAll('button'))
      button.setAttribute('aria-pressed', color === button.dataset.color)
    selectTool('brush')
  }
  for (const value of colors) {
    const button = document.createElement('button')
    button.dataset.color = value
    button.style.backgroundColor = value
    button.setAttribute('aria-label', 'Paint ' + value)
    button.onclick = () => selectColor(value)
    $('draw-palette').insertBefore(button, $('draw-color'))
  }
  $('draw-color').oninput = e => selectColor(e.target.value)
  for (const b of panel.querySelectorAll('[data-pen]')) b.onclick = () => selectTool(b.dataset.pen)
  $('draw-size').onchange = e => { size = Number(e.target.value) }

  function point(event, tree) {
    if (tree) return preview()?.pickPixel(event.clientX, event.clientY, width, height)
    const rect = grid.getBoundingClientRect()
    const x = Math.floor((event.clientX - rect.left) * width / rect.width)
    const y = Math.floor((event.clientY - rect.top) * height / rect.height)
    return x >= 0 && x < width && y >= 0 && y < height ? { x, y } : null
  }
  function move(p) {
    const g = gesture
    if (p && stroke(drawing, g.last || p, p, g.color, size, g.wrap)) {
      if (g.before) { remember(g.before); g.before = null }
      changed()
    }
    g.last = p
  }
  function end() {
    if (!gesture) return
    if (!gesture.before) save()
    if (raf) { cancelAnimationFrame(raf); refresh() }
    gesture = null
  }
  for (const surface of [stage, grid]) {
    const tree = surface === stage
    surface.addEventListener('pointerdown', event => {
      if (panel.hidden || gesture || !event.isPrimary || event.button !== 0 || (tree && tool === 'orbit')) return
      const p = point(event, tree)
      if (!p) return
      event.preventDefault()
      event.stopPropagation()
      surface.setPointerCapture(event.pointerId)
      gesture = { id: event.pointerId, before: rgb.slice(), wrap: tree && wrap(),
        color: tool === 'erase' ? erase : color.slice(1).match(/../g).map(c => parseInt(c, 16)) }
      move(p)
    }, true)
    surface.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return
      event.stopPropagation()
      move(point(event, tree))
    }, true)
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      surface.addEventListener(type, event => {
        if (gesture?.id !== event.pointerId) return
        event.stopPropagation()
        if (type === 'pointerup') move(point(event, tree))
        end()
      }, true)
  }
  function open(value) {
    end()
    panel.hidden = !value
    $('draw-open').setAttribute('aria-pressed', value)
    $('studio').classList.toggle('drawing', value)
    if (value) {
      if ($('inspect').getAttribute('aria-pressed') === 'true') $('inspect').click()
      if ($('hardware-view').value !== 'tree') preview()?.fit()
      choose(drawingId)
      refresh()
    }
    selectTool('brush')
  }
  $('draw-open').onclick = () => open(panel.hidden)
  $('draw-done').onclick = () => open(false)
  window.addEventListener('keydown', event => {
    if (panel.hidden || event.target.matches('input,select,textarea') || document.querySelector(':popover-open,dialog[open]')) return
    if (event.key === 'Escape') open(false)
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (event.shiftKey) history(redo, undo)
      else history(undo, redo)
    }
  })
  selectColor(color)
  return { drawing,
    applyDesign(pixels) {
      end()
      remember(rgb.slice())
      rgb.set(pixels)
      changed()
      save()
      open(true)
    },
    close() { if (!panel.hidden) open(false) } }
}
