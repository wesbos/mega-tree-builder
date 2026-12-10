// Delegation also covers the preset buttons rebuilt when the geometry changes.
export function installTooltips() {
  const tip = document.createElement('div')
  tip.id = 'control-tooltip'
  tip.setAttribute('role', 'tooltip')
  tip.setAttribute('popover', 'manual')
  document.body.append(tip)

  let owner, timer, held, touchStart
  const targetOf = node => node instanceof Element ? node.closest('button, [data-tooltip]') : null
  function hide() {
    clearTimeout(timer)
    if (tip.matches(':popover-open')) tip.hidePopover()
    if (owner?.getAttribute('aria-describedby') === tip.id) owner.removeAttribute('aria-describedby')
    owner = null
  }
  function show(target) {
    hide()
    if (!target.isConnected || !target.getClientRects().length) return
    const text = target.dataset.tooltip || target.getAttribute('aria-label') || target.textContent.trim()
    if (!text) return
    owner = target
    if (!target.hasAttribute('aria-describedby')) target.setAttribute('aria-describedby', tip.id)
    tip.textContent = text
    tip.showPopover()
    const rect = target.getBoundingClientRect(), box = tip.getBoundingClientRect()
    const left = Math.max(6, Math.min(innerWidth - box.width - 6, rect.left + (rect.width - box.width) / 2))
    const top = rect.bottom + 7 + box.height <= innerHeight - 6 ? rect.bottom + 7 : rect.top - box.height - 7
    tip.style.left = left + 'px'
    tip.style.top = Math.max(5, top) + 'px'
  }
  document.addEventListener('pointerover', event => {
    const target = targetOf(event.target)
    if (event.pointerType === 'touch' || !target || target.contains(event.relatedTarget)) return
    hide()
    timer = setTimeout(() => show(target), 320)
  })
  document.addEventListener('pointerout', event => {
    const target = targetOf(event.target)
    if (event.pointerType !== 'touch' && target && !target.contains(event.relatedTarget)) hide()
  })
  document.addEventListener('focusin', event => {
    const target = targetOf(event.target)
    if (target && event.target.matches(':focus-visible')) {
      hide()
      const focused = event.target
      // Opening a dialog or popover can move focus during the browser's own
      // show operation. Wait for it to finish before showing the tooltip.
      setTimeout(() => {
        if (document.activeElement === focused && focused.matches(':focus-visible')) show(target)
      }, 0)
    }
  })
  document.addEventListener('focusout', hide)
  document.addEventListener('pointerdown', event => {
    hide()
    held = touchStart = null
    const target = targetOf(event.target)
    if (event.pointerType !== 'touch' || !target) return
    touchStart = { x: event.clientX, y: event.clientY }
    timer = setTimeout(() => { held = target; show(target) }, 520)
  })
  document.addEventListener('pointermove', event => {
    if (touchStart && Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 8) {
      touchStart = null
      hide()
    }
  })
  document.addEventListener('pointerup', () => {
    if (!touchStart) return
    touchStart = null
    clearTimeout(timer)
    if (held) timer = setTimeout(hide, 1700)
  })
  document.addEventListener('pointercancel', () => { touchStart = held = null; hide() })
  document.addEventListener('click', event => {
    if (held && targetOf(event.target) === held) {
      event.preventDefault()
      event.stopPropagation()
    } else hide()
    held = null
  }, true)
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide() })
  document.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
  window.addEventListener('blur', hide)
  return { show, hide }
}
