// Exercise real picker events against a simulated private phone bridge.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { gifLibrary } from '../src/wled/gif-library.js'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const commands = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  const url = server.resolvedUrls.local[0]
  await page.route(url, async route => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace('<head>', '<head><meta name="tree-bridge" content="private">') })
  })
  await page.route('**/api/wled**', async route => {
    const req = route.request()
    if (req.method() === 'POST') {
      assert.ok(req.url().endsWith('/effect'))
      commands.push(req.postDataJSON())
      await page.waitForTimeout(500)
    }
    return route.fulfill({ json: { w: 24, h: 50, on: true, extra: 40, star: 1, trees: [0],
      brightness: 50, current: 'Pip', version: '16.0.1', effects: { 9: 'Rainbow' }, gifs: gifLibrary } })
  })
  await page.goto(url)
  page.setDefaultTimeout(7000)
  const tap = id => page.locator('#' + id).tap()
  await page.waitForFunction(() => document.querySelector('#dimmer').value === '50')
  await tap('effect-trigger')
  const select = async (name, id) => {
    await page.locator('#effect-search').fill(name)
    await page.locator('ui-combobox-item[value="' + id + '"]').tap()
  }
  await page.locator('#effect-search').fill('Pip')
  await page.waitForTimeout(250)
  assert.deepEqual(commands, [])
  await select('Pip', -101)
  await page.waitForTimeout(200)
  await select('Fern', -121)
  await select('Rainbow', 9)
  await page.waitForTimeout(1400)
  assert.equal(commands[0].id, -101)
  assert.equal(commands.at(-1).id, 9)
  await select('Grinch', -8)
  await page.waitForTimeout(800)
  assert.equal(commands.at(-1).id, -8)
  assert.ok(gifLibrary.some(g => g.id === commands.at(-1).id && g.file === 'mt-grinch.gif'))
  await page.locator('#effect-search').fill('Christmas')
  await page.locator('ui-combobox-item[value="-161"]').waitFor()
  for (const id of [-161, -162, -163, -164, -165, -166, -15, -16, -17, -18])
    assert.ok(await page.locator('ui-combobox-item[value="' + id + '"]').isVisible(), String(id))
  await select('Pecan', -162)
  await page.waitForTimeout(800)
  assert.equal(commands.at(-1).id, -162)
  await page.locator('#effect-search').fill('Holiday picks')
  for (const gif of gifLibrary.filter(g => g.preset >= 42 && g.preset <= 53))
    await page.locator('ui-combobox-item[value="' + gif.id + '"]').waitFor()
  await select('Reindeer in a Box', -301)
  await page.waitForTimeout(800)
  assert.equal(commands.at(-1).id, -301)
  assert.ok(commands.every(c => c.auto && !('bri' in c)))
  await page.keyboard.press('Escape')
  const before = commands.length
  await tap('effect-next')
  await page.waitForTimeout(800)
  assert.equal(commands.length, before + 1)
  await tap('wled-open')
  await page.locator('#wled-auto').uncheck()
  await page.keyboard.press('Escape')
  await tap('effect-back')
  await page.waitForTimeout(400)
  assert.equal(commands.length, before + 1)
  assert.deepEqual(errors, [])
  console.log('Phone picker, rapid changes, navigation and preview-only switch passed', commands.map(c => c.id))
} finally {
  await browser?.close()
  await server.close()
}
