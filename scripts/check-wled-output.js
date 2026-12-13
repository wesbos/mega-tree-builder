// Exercise the actual picker and output worker without sending anything to hardware.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const device = { w: 24, h: 50, extra: 40, trees: [0, 2, 3], star: 1, on: true, host: 'mock', brightness: 50,
    version: '0.15.4', current: 'Twinkleup', effects: { 9: 'Rainbow' } }
  let frames = 0, command, starts = 0
  const received = [], brightnessWrites = []
  async function sample(n = 6) {
    const offset = received.length
    const deadline = Date.now() + 5000
    while (received.length < offset + n && Date.now() < deadline)
      await new Promise(resolve => setTimeout(resolve, 25))
    assert.ok(received.length >= offset + n, 'Expected continuous DDP frames')
    return received.slice(offset, offset + n)
  }
  await page.route('**/api/wled**', async route => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    if (path.endsWith('/brightness')) {
      if (req.method() === 'POST') {
        device.brightness = JSON.parse(req.postData()).brightness
        brightnessWrites.push(device.brightness)
      }
      return route.fulfill({ json: { on: true, brightness: device.brightness } })
    }
    if (path.endsWith('/start')) starts++
    if (path.endsWith('/frame')) {
      assert.equal(req.postDataBuffer().length, 3720)
      received.push(req.postDataBuffer().toString('hex'))
      frames++
      return route.fulfill({ status: 204 })
    }
    if (path.endsWith('/effect')) command = JSON.parse(req.postData())
    return route.fulfill({ json: { ...device, live: frames > 0 } })
  })
  await page.goto(server.resolvedUrls.local[0])
  const click = id => page.locator('#' + id).click({ timeout: 7000 })
  await page.waitForFunction(() => document.querySelector('#dimmer').value === '50')
  assert.deepEqual(brightnessWrites, [])
  await page.locator('#dimmer').press('ArrowRight')
  await page.waitForFunction(() => document.querySelector('#brightness-sync').dataset.state === 'synced')
  assert.deepEqual(brightnessWrites, [51])
  device.brightness = 37
  await page.waitForFunction(() => document.querySelector('#dimmer').value === '37')
  assert.deepEqual(brightnessWrites, [51])
  await click('wled-open')
  await click('wled-stream')
  await page.getByText('WLED confirmed realtime input.').waitFor({ timeout: 10000 })
  assert.ok(frames > 1)
  await page.keyboard.press('Escape')
  const initial = received.at(-1)
  await click('effect-trigger')
  await page.locator('#effect-search').fill('Candy cane')
  const candy = page.locator('ui-combobox-item[value="-2"]')
  await candy.hover({ timeout: 5000 })
  assert.ok((await sample()).every(frame => frame === initial), 'Hover must stay local')
  await candy.click()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#artwork-row').isVisible(), false)
  const moving = await sample(10)
  assert.ok(new Set(moving.map(frame => frame.slice(0, 7200))).size > 2)
  assert.match(moving.at(-1).slice(0, 7200), /^(ff0000|ffebd9){1200}$/)
  assert.ok(new Set(moving.slice(2).map(frame => frame.slice(7200))).size > 1, 'Candy cane star must move')
  await click('effect-pause')
  const held = (await sample(9)).slice(2)
  assert.equal(new Set(held).size, 1, 'Pause must continue sending the same frame')
  await click('effect-pause')
  assert.ok(new Set(await sample()).size > 1, 'Play must resume motion')
  await click('effect-next')
  assert.doesNotMatch((await sample()).at(-1), /^(ff0000|ffebd9){1200}/)
  await click('effect-back')
  assert.match((await sample()).at(-1), /^(ff0000|ffebd9){1200}/)
  await click('effect-trigger')
  await page.locator('#effect-search').fill('Monster')
  await page.locator('ui-combobox-item[value="-11"]').click()
  await page.keyboard.press('Escape')
  const monster = (await sample(15)).slice(3)
  assert.ok(monster.every(frame => frame.includes('783df4') && frame.includes('c50931')))
  assert.ok(new Set(monster).size > 1)
  await page.locator('#lyric-file').setInputFiles({
    name: 'mouths.xtiming', mimeType: 'application/xml',
    buffer: Buffer.from('<timing><EffectLayer><Effect label="AI" starttime="0" endtime="2000"/></EffectLayer></timing>'),
  })
  await page.getByText(/1 mouth cue/).waitFor({ timeout: 3500 })
  assert.ok((await sample()).at(-1).includes('ff416b'))
  await click('effect-pause')
  assert.equal(await page.locator('#face-offset').textContent(), '+10')
  const centered = (await sample()).at(-1)
  await click('face-right')
  const rotated = (await sample()).at(-1)
  for (let row = 0; row < 50; row++) {
    const i = row * 24 * 6
    const line = centered.slice(i, i + 144)
    assert.equal(rotated.slice(i, i + 144), line.slice(-6) + line.slice(0, -6))
  }
  assert.equal(rotated.slice(7200), centered.slice(7200))
  assert.equal(await page.locator('#face-offset').textContent(), '+11')
  await click('face-offset')
  assert.equal((await sample()).at(-1), centered)
  await click('effect-pause')
  await click('face-demo')
  await page.getByText(/Silent demo/).waitFor({ timeout: 3500 })
  for (const [name, id, expected, button] of [
    ['Image', 53, '+10', 'face-right'],
    ['Scrolling Text', 122, '+10', 'face-left'],
    ['Image', 53, '+11'],
    ['Monster', -11, '+10'],
  ]) {
    await click('effect-trigger')
    await page.locator('#effect-search').fill(name)
    await page.locator('ui-combobox-item[value="' + id + '"]').click({ timeout: 5000 })
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#artwork-row').isVisible())
    assert.equal(await page.locator('#lyric-row').isVisible(), id === -11)
    assert.equal(await page.locator('#face-offset').textContent(), expected)
    if (button) await click(button)
  }
  await click('effect-trigger')
  assert.equal(await page.locator('#effect-search').evaluate(el => document.activeElement === el), false)
  await click('show-characters')
  assert.equal(await page.locator('#effect-search').evaluate(el => document.activeElement === el), false)
  const characters = page.locator('#effect-list ui-combobox-item:visible')
  await page.waitForFunction(() => document.querySelectorAll('#effect-list ui-combobox-item:not([hidden])').length < 30, null, { timeout: 4000 })
  assert.equal(await characters.count(), 22)
  const snowman = page.locator('ui-combobox-item[value="-105"]')
  assert.equal(await snowman.textContent(), 'Abominable Snowman')
  await page.locator('#effect-search').fill('Yeti')
  await snowman.click({ timeout: 4000 })
  assert.equal(await page.locator('#effect-trigger-label').textContent(), 'Abominable Snowman')
  assert.equal(await page.locator('#face-offset').textContent(), '+10')
  await click('show-characters')
  await page.locator('ui-combobox-item[value="-100"]').click({ timeout: 4000 })
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#effect-trigger-label').textContent(), 'Pixel Parade')
  assert.ok(await page.locator('#artwork-row').isVisible())
  assert.ok(new Set((await sample(15)).slice(3)).size > 1)
  await click('effect-next')
  assert.equal(await page.locator('#effect-trigger-label').textContent(), 'Pip the Penguin')
  assert.equal(await page.locator('#face-offset').textContent(), '+10')
  await click('draw-open')
  assert.equal(await page.locator('#effect-trigger-label').textContent(), 'My drawing')
  const grid = await page.locator('#draw-grid').boundingBox()
  const at = (x, y) => [grid.x + (x + .5) * grid.width / 24, grid.y + (y + .5) * grid.height / 50]
  const blank = '000000'.repeat(1200) + 'ffdba5'.repeat(40)
  assert.equal((await sample()).at(-1), blank)
  await page.mouse.move(...at(11, 16))
  await page.mouse.down()
  await page.mouse.move(...at(11, 25), { steps: 3 })
  // The stream must update before pointerup. Grid column 11 is physical column 21.
  const painted = (await sample()).at(-1)
  const expected = Buffer.from(blank, 'hex')
  for (let y = 16; y <= 25; y++) expected.write('ff0000', (y * 24 + 21) * 3, 3, 'hex')
  assert.equal(painted, expected.toString('hex'))
  await page.mouse.up()
  await click('draw-undo')
  assert.equal((await sample()).at(-1), blank)
  await click('draw-redo')
  assert.equal((await sample()).at(-1), painted)
  await click('draw-clear')
  assert.equal((await sample()).at(-1), blank)
  // Paint the visible front of the 3D model on the default desktop viewport.
  await page.mouse.move(540, 350)
  await page.mouse.down()
  await page.mouse.move(540, 420, { steps: 6 })
  await page.mouse.up()
  const cone = (await sample()).at(-1)
  assert.notEqual(cone, blank)
  assert.equal(cone.slice(7200), blank.slice(7200))
  for (let i = 0; i < 1200; i++) {
    if (cone.slice(i * 6, i * 6 + 6) === '000000') continue
    const strand = (i % 24 + 24 - 10) % 24
    assert.ok(strand >= 6 && strand < 18, 'A front stroke must not light the rear')
  }
  await page.route('**/api/design', route => route.fulfill({ json: {
    palette: Array(8).fill('ff3300'), rows: Array(25).fill('....AAAA....'),
  } }))
  await click('design-open')
  await page.fill('#design-prompt', 'Orange candle')
  await click('design-go')
  await page.locator('#design-apply').waitFor()
  assert.equal((await sample()).at(-1), cone)
  await click('design-apply')
  assert.ok((await sample()).at(-1).includes('ff3300'.repeat(4)))
  await click('draw-undo')
  await click('draw-done')
  assert.equal((await sample()).at(-1), cone)
  assert.equal(starts, 1)
  await click('wled-open')
  await click('wled-stop')
  const count = frames
  await page.keyboard.press('Escape')
  await click('effect-trigger')
  await page.locator('#effect-search').fill('Rainbow')
  await page.locator('ui-combobox-item[value="9"]').click({ timeout: 5000 })
  await page.keyboard.press('Escape')
  assert.equal(frames, count)
  assert.equal(command, undefined)
  frames = 0
  await click('wled-open')
  await click('wled-star')
  await click('wled-send')
  await page.getByText('Rainbow confirmed on tree and star.').waitFor({ timeout: 5000 })
  assert.deepEqual(command, { id: 9, star: true })
  assert.deepEqual(errors, [])
  console.log('Mock controller received', count, 'frames and the native Rainbow command.')
} finally {
  await browser?.close()
  await server.close()
}
