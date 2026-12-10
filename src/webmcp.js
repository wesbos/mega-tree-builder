// Semantic page tools live alongside the UI SDK's snapshot, query and act tools.
const $ = id => document.getElementById(id)
const bool = { type: 'boolean' }
const string = { type: 'string' }
const oneOf = (...values) => ({ type: 'string', enum: values })
const number = (minimum, maximum, description) => ({ type: 'number', minimum, maximum, description })
const object = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false })

// Native callers and polyfilled callers can bypass JSON Schema validation.
function validate(input, schema) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Expected a settings object.')
  for (const key of schema.required) if (!Object.hasOwn(input, key)) throw Error('Missing ' + key)
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(schema.properties, key)) throw Error('Unknown setting: ' + key)
    const rule = schema.properties[key]
    const numeric = rule.type === 'integer' || rule.type === 'number'
    if (numeric ? !Number.isFinite(value) : typeof value !== rule.type) throw Error('Invalid type for ' + key)
    if (rule.type === 'integer' && !Number.isInteger(value)) throw Error(key + ' requires a whole number.')
    if (numeric && (value < rule.minimum || value > rule.maximum)) throw Error(key + ' is outside its supported range.')
    if (rule.enum && !rule.enum.includes(value)) throw Error('Unsupported ' + key + '. Use ' + rule.enum.join(', '))
    if (rule.maxLength !== undefined && value.length > rule.maxLength) throw Error(key + ' exceeds the size limit.')
  }
}

function numericField(input, description) {
  return {
    type: (input.step || '1') === '1' ? 'integer' : 'number',
    minimum: Number(input.min), maximum: Number(input.max), description,
  }
}

function change(id, value, event = 'input') {
  const input = $(id)
  if (input.disabled) throw Error((input.getAttribute('aria-label') || id) + ' is disabled.')
  if (input.type === 'checkbox') input.checked = value
  else input.value = value
  input.dispatchEvent(new Event(event, { bubbles: true }))
}
const pressed = id => $(id).getAttribute('aria-pressed') === 'true'
function press(id, desired) {
  if (pressed(id) !== desired) $(id).click()
}

function panels() {
  return {
    settings: $('settings').matches(':popover-open'), view: $('view-panel').matches(':popover-open'),
    effects: $('effect-picker').open, filter: $('effect-picker').query,
    tab: document.querySelector('[data-tab][aria-pressed=true]').dataset.tab,
    mountingStrip: $('stock').closest('details').open, details: $('sheet').open, frame: $('frame-dialog').open,
  }
}

export function registerTreeTools(app) {
  const context = document.modelContext
  if (!context?.registerTool) return
  const lifetime = new AbortController()
  if (import.meta.hot) import.meta.hot.dispose(() => lifetime.abort())
  const registrations = []
  function tool(name, description, schema, run, annotations = {}) {
    registrations.push(context.registerTool({
      name: 'tree_' + name, description, inputSchema: schema, annotations,
      async execute(input = {}, options = {}) {
        try {
          validate(input, schema)
          const result = await run(input, options.signal)
          return { ok: true, result: result ?? null }
        } catch (error) {
          return { ok: false, error: error.message }
        }
      },
    }, { signal: lifetime.signal }))
  }
  const read = { readOnlyHint: true }
  const consequential = { consequentialHint: true }
  const scene = () => {
    const preview = app.preview()
    if (!preview) throw Error('This feature requires a WebGL 2 preview.')
    return preview
  }
  const state = () => ({
    ...app.state(), hardware: app.frameKit.settings(), frameGenerating: app.frameKit.busy(),
    view: { available: Boolean(app.preview()), camera: app.preview()?.cameraView(), focus: $('hardware-view').value,
      grid: pressed('grid'), snow: pressed('snow'), inspect: pressed('inspect') },
    panels: panels(), effectStatus: $('effect-note').textContent, hardwareStatus: $('hardware-status').textContent,
    frameStatus: $('frame-status').textContent,
  })
  tool('state', 'Read current tree dimensions, inventory, lighting, camera, panels, hardware and generation status.', object(), state, read)

  const fields = {}
  for (const key of Object.keys(app.limits)) {
    const el = $(key)
    const unit = el.nextElementSibling?.textContent ?? ''
    const label = el.labels[0]?.textContent ?? el.getAttribute('aria-label')
    fields[key] = numericField(el, (label + ' ' + unit).trim())
  }
  fields.star = { ...bool, description: 'Include the star topper.' }
  fields.inventory = numericField($('budget'), 'Available pixels, including the topper.')
  fields.fullStrands = numericField($('full-strands'), 'Target runs at 360 degrees.')
  tool('configure', 'Update any combination of tree, strip, star, inventory and power settings in one change.', object(fields),
    changes => { app.configure(changes); return app.state().parameters })
  tool('reset', 'Restore the default tree configuration and static Aurora lighting, as with Reset configuration.', object(),
    () => { $('reset').click(); return app.state() }, consequential)
  tool('presets', 'List builds that fit the current pixel inventory, including each preset index, geometry and power estimate.', object(), app.presets, read)
  tool('apply_preset', 'Apply a preset index returned by tree_presets for the current inventory.', object({ index: { type: 'integer', minimum: 0 } }, ['index']),
    ({ index }) => {
      const button = $('choices').querySelector('[data-choice="' + index + '"]')
      if (!button) throw Error('No current preset with that index.')
      button.click()
      return app.state().parameters
    })
  tool('build_details', 'Read the build sheet, physical frame dimensions, strip cuts, pixel counts and electrical estimates.', object(), app.details, read)

  tool('effects', 'List or search the effect catalogue by name and category. Returns IDs usable for playback and auditions.',
    object({ search: string, category: oneOf('custom', 'wled') }), ({ search = '', category }) =>
      app.effects.map(({ id, name }) => ({ id, name, category: id < 0 ? 'custom' : 'wled' }))
        .filter(effect => (!category || category === effect.category) && effect.name.toLowerCase().includes(search.trim().toLowerCase())), read)
  const effectInput = object({ id: { type: 'integer', description: 'Effect ID from tree_effects.' } })
  function known(id) {
    if (!app.effects.some(effect => effect.id === id)) throw Error('Unknown effect ID.')
    return id
  }
  tool('select_effect', 'Select and play an effect. Omit id to restore the previous static lighting. The picker stays open when browsing.', effectInput,
    ({ id }) => { app.chooseEffect(id === undefined ? null : known(id)); return app.state() })
  tool('audition', 'Temporarily preview an effect just like hover. Omit id to restore the selected lighting.', effectInput,
    ({ id }) => { scene(); app.audition(id === undefined ? null : known(id)); return app.state() })
  tool('static_lights', 'Switch to a static tree colour pattern.', object({ pattern: oneOf('aurora', 'candy', 'warm') }, ['pattern']),
    ({ pattern }) => { document.querySelector('[data-pattern="' + pattern + '"]').click(); return app.state() })
  tool('playback', 'Pause, resume, or step through effects in gallery order.', object({ action: oneOf('pause', 'play', 'previous', 'next') }, ['action']),
    ({ action }) => {
      if (action === 'next' || action === 'previous') app.stepEffect(action === 'next' ? 1 : -1)
      else {
        if ($('effect-pause').disabled) throw Error('Select an effect first.')
        if (app.state().paused !== (action === 'pause')) $('effect-pause').click()
      }
      return app.state()
    })
  tool('scrolling_text', 'Set the message for Scrolling Text. Select effect 122 to display it.',
    object({ text: { ...string, maxLength: 120 } }, ['text']), ({ text }) => { change('effect-text', text, 'change'); return text })
  tool('gif', 'Load a GIF for Image (effect 53) using base64 file contents. Omit base64 to restore the sample.',
    object({ base64: { ...string, maxLength: Math.ceil(16 * 1024 * 1024 / 3) * 4 }, filename: string }),
    async ({ base64, filename = 'effect.gif' }) => {
      const file = base64 === undefined ? null : new File([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], filename, { type: 'image/gif' })
      await app.loadMedia('gif', file)
      return app.state().gif
    })
  tool('lyric_timing', 'Load xLights .xtiming XML for Singing Christmas Monster (effect -11). Omit xml to restore the demo.',
    object({ xml: { ...string, maxLength: 8 * 1024 * 1024 }, filename: string }),
    async ({ xml, filename = 'lyrics.xtiming' }) => {
      await app.loadMedia('lyrics', xml === undefined ? null : new File([xml], filename, { type: 'application/xml' }))
      return app.state().lyrics
    })

  tool('view', 'Set preview brightness, scale person, snowfall, grid, mounting-strip inspection and hardware focus.',
    object({ brightness: numericField($('dimmer'), 'Preview brightness in percent.'), person: bool, snow: bool, grid: bool, inspect: bool,
      focus: oneOf('tree', 'base', 'crown', 'star') }), args => {
      scene()
      if ((args.inspect ?? pressed('inspect')) && ('brightness' in args || 'person' in args))
        throw Error('Turn off strip inspection to change brightness or person visibility.')
      if ('inspect' in args) press('inspect', args.inspect)
      if ('brightness' in args) change('dimmer', args.brightness)
      if ('person' in args) change('person', args.person)
      if ('grid' in args) press('grid', args.grid)
      if ('snow' in args) press('snow', args.snow)
      if ('focus' in args) change('hardware-view', args.focus, 'change')
      return state()
    })
  tool('camera', 'Fit, orbit, pan or zoom the scene. Deltas are relative to the current view.',
    object({ fit: bool, leftDegrees: number(-360, 360, 'Rotate left in degrees.'), upDegrees: number(-180, 180, 'Rotate up in degrees.'),
      zoom: number(.01, 100, 'Magnification factor. 2 moves twice as close.'), panX: number(-10000, 10000, 'Horizontal drag pixels.'),
      panY: number(-10000, 10000, 'Vertical drag pixels.') }), async args => {
      const preview = scene()
      // Let a pending tree rebuild or refit triggered by the previous command finish.
      await new Promise(requestAnimationFrame)
      if (args.fit) preview.fit()
      preview.moveCamera(args)
      return preview.cameraView()
    })
  tool('preview_image', 'Read a JPEG image of the live 3D view, including lighting, camera and weather. Returns a data URL.',
    object({ maxEdge: { type: 'integer', minimum: 96, maximum: 1024, description: 'Maximum image dimension in pixels. Defaults to 480.' } }),
    async ({ maxEdge = 480 }) => {
      await new Promise(requestAnimationFrame)
      return scene().previewImage(maxEdge)
    }, read)
  tool('dance', 'Trigger a random dance on the visible scale person.', object(), () => {
    const result = scene().dance()
    if (result === 'unavailable') throw Error('Show the scale person and wait for the model to load.')
    return result
  })

  tool('panel', 'Open or close a studio panel. Choose a configuration tab, expand the mounting strip, or filter the effect gallery.',
    object({ panel: oneOf('settings', 'view', 'effects', 'details', 'frame'), open: bool, tab: oneOf('presets', 'geometry', 'power'),
      mountingStrip: bool, search: string }, ['panel']), ({ panel, open = true, tab, mountingStrip, search }) => {
      if ((tab || mountingStrip !== undefined) && panel !== 'settings') throw Error('Tab and mountingStrip belong to the settings panel.')
      if (search !== undefined && panel !== 'effects') throw Error('Search belongs to the effects panel.')
      const dialogs = { details: $('sheet'), frame: $('frame-dialog') }
      if (open) for (const [name, dialog] of Object.entries(dialogs)) if (name !== panel && dialog.open) dialog.close()
      if (panel === 'effects') {
        $('effect-picker').api.setOpen(open)
        if (open && search !== undefined) $('effect-picker').api.setQuery(search)
      } else if (dialogs[panel]) {
        const dialog = dialogs[panel]
        if (open && !dialog.open) $(panel === 'frame' ? 'frame-open' : 'details').click()
        if (!open && dialog.open) dialog.close()
      } else {
        const popover = $(panel === 'settings' ? 'settings' : 'view-panel')
        popover.togglePopover(open)
        if (tab || mountingStrip !== undefined) document.querySelector('[data-tab="' + (tab ?? 'geometry') + '"]').click()
        if (mountingStrip !== undefined) $('stock').closest('details').open = mountingStrip
      }
      return panels()
    })

  const controls = () => Array.from(document.querySelectorAll('button, [data-tooltip]')).filter(el => el.getClientRects().length)
  const labelOf = el => el.dataset.tooltip || el.getAttribute('aria-label') || el.textContent.trim()
  tool('controls', 'List visible button labels and tooltip targets for the current panels.', object(),
    () => controls().map(el => ({ label: labelOf(el), disabled: Boolean(el.disabled) })), read)
  tool('tooltip', 'Show the tooltip for a visible control label from tree_controls. Omit label to dismiss.',
    object({ label: string }), ({ label }) => {
      if (label === undefined) { app.tooltips.hide(); return null }
      const target = controls().find(el => labelOf(el) === label)
      if (!target) throw Error('Control is not visible.')
      app.tooltips.show(target)
      return label
    })

  const form = $('frame-options')
  const hardwareFields = Object.fromEntries(Object.keys(app.frameKit.settings()).map(key =>
    [key, numericField(form.elements[key], form.elements[key].labels[0].textContent.trim() + ' (mm)')]))
  tool('frame_hardware', 'Set measured frame hardware and print bed dimensions in millimetres.', object(hardwareFields), changes => {
    if (app.frameKit.busy()) throw Error('Wait for the current frame export or cancel it.')
    for (const [key, value] of Object.entries(changes)) form.elements[key].value = value
    form.dispatchEvent(new Event('input', { bubbles: true }))
    return { hardware: app.frameKit.settings(), status: $('frame-status').textContent }
  })
  tool('cut_sheet', 'Read the current frame cut sheet, including stock quantities and cut lengths.', object(), app.frameKit.currentCutSheet, read)
  tool('export', 'Download the build sheet, cut sheet, standard frame ZIP or a custom frame ZIP. Custom export waits for generation.',
    object({ format: oneOf('build_sheet', 'cut_sheet', 'standard_kit', 'custom_kit') }, ['format']), async ({ format }, signal) => {
      if (format === 'custom_kit') return app.frameKit.generate(signal)
      if (format === 'cut_sheet') return app.frameKit.downloadCutSheet()
      if (format === 'build_sheet') { $('export').click(); return 'mega-tree-build.txt' }
      const link = document.querySelector('.sample-kit')
      link.click()
      return link.download
    }, consequential)
  tool('cancel_export', 'Cancel the in-progress custom frame kit generation.', object(), () => {
    const active = app.frameKit.busy()
    app.frameKit.cancel()
    return { cancelled: active }
  })
  Promise.allSettled(registrations).then(results => {
    for (const result of results) if (result.status === 'rejected' && !lifetime.signal.aborted)
      console.warn('WebMCP tool registration failed.', result.reason)
  })
}
