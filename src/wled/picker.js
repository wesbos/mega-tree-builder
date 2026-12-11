import '@ui-sdk/web/combobox'
import { createAgent, registerTools } from '@ui-sdk/web/agent'
import { drawingId } from './drawing.js'
import { treeLookSimulation } from './tree-looks.js'

function sampleThumbnail(pattern, time, character) {
  const canvas = document.createElement('canvas')
  canvas.width = character ? 12 : 56
  canvas.height = character ? 24 : 28
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(canvas.width, canvas.height)
  const rgb = treeLookSimulation(pattern, canvas.width, canvas.height, 180).frame(time)
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    image.data[j] = rgb[i]
    image.data[j + 1] = rgb[i + 1]
    image.data[j + 2] = rgb[i + 2]
    image.data[j + 3] = character && !(rgb[i] || rgb[i + 1] || rgb[i + 2]) ? 0 : 255
  }
  ctx.putImageData(image, 0, 0)
  return 'url(' + canvas.toDataURL() + ')'
}

export function mountPicker(effects, { choose, audition }) {
  const root = document.getElementById('effect-picker')
  const list = document.getElementById('effect-list')
  const caption = document.getElementById('effect-trigger-label')
  const names = new Map(effects.map(({ id, name }) => [String(id), name]))
  root.itemToLabel = value => names.get(value) ?? ''
  const groups = new Map(['Custom', '8-bit characters', 'WLED'].map(name => {
    const group = document.createElement('ui-combobox-group')
    const heading = document.createElement('ui-combobox-group-label')
    heading.textContent = name
    group.append(heading)
    return [name, group]
  }))
  for (const { id, name, pattern, thumbnail = id, previewMs, theme, keywords } of effects) {
    const category = theme ? '8-bit characters' : id < 0 ? 'Custom' : 'WLED'
    const item = document.createElement('ui-combobox-item')
    item.setAttribute('value', String(id))
    item.setAttribute('label', name)
    item.setAttribute('keywords', [category, theme && '8bit pixel art', theme, keywords].filter(Boolean).join(' '))
    if (theme) item.classList.add('sprite-card')
    if (id === drawingId) {
      item.style.setProperty('--thumb', 'linear-gradient(120deg,#d32668,#6a45c0,#00a597)')
      item.style.setProperty('--thumb-size', '100% 100%')
    } else if (previewMs !== undefined) {
      item.style.setProperty('--thumb', sampleThumbnail(pattern, previewMs, !!theme))
      item.style.setProperty('--thumb-size', '100% 100%')
    } else {
      item.style.setProperty('--thumb-x', (thumbnail % 10) / 9 * 100 + '%')
      item.style.setProperty('--thumb-y', Math.floor(thumbnail / 10) / 21 * 100 + '%')
    }
    const label = document.createElement('span')
    label.textContent = name.replace(/ · custom$/, '')
    item.append(label)
    groups.get(category).append(item)
  }
  list.replaceChildren(...groups.values())
  const panel = document.getElementById('effect-panel')
  const done = document.getElementById('effect-done')
  done.onclick = () => root.api.setOpen(false)
  // On iOS the keyboard can both shrink and pan the visible viewport.
  const viewport = window.visualViewport
  function fitPicker() {
    if (!viewport) return
    panel.style.setProperty('--picker-offset', viewport.offsetTop + 'px')
    panel.style.setProperty('--picker-height', viewport.height + 'px')
  }
  const shortcut = document.getElementById('show-characters')
  const search = document.getElementById('effect-search')
  // The SDK calls focus() during trigger presses, even without autofocus.
  // Keep the field out of focus navigation only during the opening gesture.
  const trigger = document.getElementById('effect-trigger')
  trigger.addEventListener('click', () => {
    if (root.open) return
    search.inert = true
    requestAnimationFrame(() => { search.inert = false })
  }, true)
  // WebKit can suppress the synthesized click after a combobox press.
  // Activate a completed single tap once, leaving drags and long presses alone.
  for (const button of [trigger, shortcut, done]) {
    let start
    button.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null
    }, { passive: true })
    button.addEventListener('touchend', event => {
      const end = event.changedTouches[0]
      if (!start || !event.cancelable || event.touches.length || end.identifier !== start.identifier ||
          Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 8) return
      event.preventDefault()
      button.click()
    }, { passive: false })
  }
  const syncShortcut = () => shortcut.setAttribute('aria-pressed', String(root.query === '8-bit'))
  shortcut.addEventListener('pointerdown', event => event.preventDefault())
  shortcut.onclick = () => {
    root.query = root.query === '8-bit' ? '' : '8-bit'
    syncShortcut()
    list.scrollTop = 0
  }
  search.addEventListener('input', () => queueMicrotask(syncShortcut))
  // Commit through the controller so the search, highlight and scroll position
  // stay in place while the user tries several effects.
  function selectInPlace(event, item) {
    if (!item || !root.open) return
    event.preventDefault()
    event.stopPropagation()
    root.api.setValue(item.getAttribute('value'))
  }
  // Keep typing focus through a tap without blocking touch scrolling.
  list.addEventListener('mousedown', event => {
    if (document.activeElement === search && event.target.closest('ui-combobox-item')) event.preventDefault()
  })
  list.addEventListener('click', event => {
    selectInPlace(event, event.target.closest('ui-combobox-item'))
  }, true)
  panel.addEventListener('keydown', event => {
    if (event.target.closest('button')) return
    if (event.key === 'Enter' && !event.isComposing) {
      selectInPlace(event, list.querySelector('[data-highlighted]:not([hidden])'))
    }
  }, true)
  let syncing = false
  root.addEventListener('valuechange', event => {
    if (syncing) return
    const value = event.detail.value
    if (value === null || names.has(value)) choose(value === null ? null : Number(value))
    else event.preventDefault()
  })
  root.addEventListener('openchange', ({ detail }) => {
    if (detail.value) {
      fitPicker()
      viewport?.addEventListener('resize', fitPicker)
      viewport?.addEventListener('scroll', fitPicker)
      root.query = ''
      syncShortcut()
    } else {
      viewport?.removeEventListener('resize', fitPicker)
      viewport?.removeEventListener('scroll', fitPicker)
      audition(null)
    }
  })
  root.addEventListener('highlight', ({ detail }) => {
    if (root.open) audition(names.has(detail.value) ? Number(detail.value) : null)
  })
  // Re-entering the same item may leave the SDK highlight unchanged.
  list.addEventListener('pointerover', event => {
    const item = event.target.closest('ui-combobox-item')
    if (item && event.pointerType !== 'touch') audition(Number(item.getAttribute('value')))
  })
  list.addEventListener('pointerleave', () => audition(null))
  const unregister = registerTools(createAgent(), { allow: step => !step.confirm })
  if (import.meta.hot) import.meta.hot.dispose(unregister)

  return function sync(id) {
    const value = id === null ? null : String(id)
    syncing = true
    try {
      if (root.value !== value) root.value = value
    } finally {
      syncing = false
    }
    caption.textContent = names.get(value) ?? 'Browse effects'
  }
}
