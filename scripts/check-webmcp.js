import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { unzipSync } from 'fflate'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const gif = (await readFile(new URL('../public/wled/wink.gif', import.meta.url))).toString('base64')
const xml = '<timing><EffectLayer/><EffectLayer/><EffectLayer><Effect label="AI" starttime="0" endtime="400"/></EffectLayer></timing>'

async function exercise(native) {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    args: native ? ['--enable-experimental-web-platform-features', '--enable-blink-features=WebMCPTesting'] : ['--disable-blink-features=WebMCP'] })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', acceptDownloads: true })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => { window.originalContext = document.modelContext })
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#canvas canvas') && !document.querySelector('#hardware-status').textContent, null, { timeout: 120000 })
    const names = await page.evaluate(async () => {
      const ctx = document.modelContext
      const registry = new Map((await ctx.getTools()).map(tool => [tool.name, tool]))
      window.callTree = async (name, args) => JSON.parse(await ctx.executeTool(registry.get(name), args))
      return [...registry.keys()]
    })
    assert.equal(await page.evaluate(() => window.originalContext === document.modelContext), native)
    assert.ok(['snapshot', 'act', 'query'].every(n => names.includes(n)))
    const called = new Set()
    function invoke(name, args = {}) {
      called.add('tree_' + name)
      return page.evaluate(([n, a]) => window.callTree('tree_' + n, a), [name, args])
    }
    async function run(name, args) {
      const response = await invoke(name, args)
      assert.ok(response.ok, name + ': ' + response.error)
      return response.result
    }
    const state = () => run('state')
    const defaults = (await state()).parameters
    assert.equal((await invoke('configure', { height: 100, angle: 999 })).ok, false)
    assert.deepEqual((await state()).parameters, defaults)
    await run('configure', { height: 100, angle: 270, watts: 950, inventory: 1400, fullStrands: 26, star: false })
    assert.equal(await page.locator('#height').inputValue(), '100')
    assert.equal(await page.locator('#star').isChecked(), false)
    const presets = await run('presets')
    await run('apply_preset', { index: presets[0].index })
    assert.equal((await state()).parameters.angle, presets[0].geometry.angle)
    assert.ok((await run('build_details'))['Power at full white'])
    await run('reset')
    await run('configure', { inventory: defaults.inventory, fullStrands: defaults.fullStrands })
    assert.deepEqual((await state()).parameters, defaults)

    const panel = (name, args = {}) => run('panel', { panel: name, ...args })
    await panel('settings', { tab: 'geometry', mountingStrip: true })
    assert.ok(await page.locator('#stock').isVisible())
    await panel('details')
    assert.ok(await page.locator('#sheet').isVisible())
    await panel('frame')
    assert.equal(await page.locator('#sheet').isVisible(), false)
    await run('frame_hardware', { bed: 255 })
    assert.equal(await page.locator('[name=bed]').inputValue(), '255')
    await panel('frame', { open: false })
    assert.match(await run('cut_sheet'), /EMT/i)
    await panel('view')
    const controls = await run('controls')
    const label = controls.find(c => c.label === 'Make him dance').label
    assert.equal(await run('tooltip', { label }), label)
    assert.ok(await page.locator('#control-tooltip').isVisible())
    await run('tooltip')
    await panel('view', { open: false })
    await run('view', { brightness: 31, person: true, grid: true, snow: true })
    assert.equal(await page.locator('#brightness-value').textContent(), '31%')
    assert.equal(await page.locator('#snow').getAttribute('aria-pressed'), 'true')
    assert.equal(await run('dance'), 'started')
    await run('view', { inspect: true })
    assert.ok(await page.locator('#person').isDisabled())
    await run('view', { inspect: false, focus: 'base' })
    const camera = await run('camera', { fit: true })
    const moved = await run('camera', { leftDegrees: 45, upDegrees: 5, panX: 8, panY: -5, zoom: 1.3 })
    assert.notDeepEqual(camera.position, moved.position)
    assert.notDeepEqual(camera.target, moved.target)
    const image = await run('preview_image', { maxEdge: 320 })
    assert.equal(Math.max(image.width, image.height), 320)
    assert.match(image.image, /^data:image\/jpeg;base64,\/9j/)

    const custom = await run('effects', { category: 'custom', search: 'monster' })
    assert.equal(custom.length, 1)
    await panel('effects', { search: 'monster' })
    assert.equal(await page.locator('#effect-list [role=option]:visible').count(), 1)
    await run('select_effect', { id: custom[0].id })
    assert.equal((await state()).panels.effects, true)
    await panel('effects', { open: false })
    await run('audition', { id: 38 })
    assert.equal((await state()).auditionId, 38)
    await run('audition')
    await run('playback', { action: 'pause' })
    assert.equal((await state()).paused, true)
    for (const action of ['play', 'next', 'previous']) await run('playback', { action })
    assert.equal((await state()).selectedEffect, custom[0].id)
    await run('lyric_timing', { xml })
    assert.equal((await state()).lyrics, 'lyrics.xtiming')
    assert.equal((await invoke('lyric_timing', { xml: '<broken>' })).ok, false)
    assert.equal((await state()).lyrics, 'lyrics.xtiming')
    await run('lyric_timing')
    await run('gif', { base64: gif })
    assert.equal((await state()).gif, 'effect.gif')
    await run('select_effect', { id: 53 })
    await run('gif')
    await run('scrolling_text', { text: 'Happy holidays!' })
    await run('select_effect', { id: 122 })
    assert.equal(await page.locator('#effect-text').inputValue(), 'Happy holidays!')
    await run('select_effect')
    assert.equal((await state()).selectedEffect, null)
    await run('static_lights', { pattern: 'warm' })
    assert.equal((await state()).pattern, 'warm')

    for (const format of ['build_sheet', 'cut_sheet', 'standard_kit', ...(native ? [] : ['custom_kit'])]) {
      const [download, filename] = await Promise.all([page.waitForEvent('download', { timeout: 150000 }), run('export', { format })])
      assert.equal(download.suggestedFilename(), filename)
      const file = await readFile(await download.path())
      if (format.endsWith('kit')) assert.ok(unzipSync(file, { filter: ({ name }) => name === 'CUT-SHEET.txt' })['CUT-SHEET.txt'])
      else assert.ok(file.length > 100)
    }
    const pending = invoke('export', { format: 'custom_kit' })
    await page.waitForFunction(() => document.querySelector('#frame-generate').disabled)
    assert.deepEqual(await run('cancel_export'), { cancelled: true })
    assert.equal((await pending).ok, false)
    assert.equal((await state()).frameGenerating, false)
    assert.deepEqual([...called].sort(), names.filter(n => n.startsWith('tree_')).sort())
    assert.deepEqual(errors, [])
    console.log((native ? 'Native WebMCP' : 'Polyfill') + ' passed. Exercised ' + called.size + ' app tools.')
  } finally { await browser.close() }
}
try {
  await exercise(false)
  await exercise(true)
} finally { await server.close() }
