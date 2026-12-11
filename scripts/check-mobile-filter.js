// Simulate the keyboard resizing and panning the visual viewport independently
// of the layout viewport. Never connect to the physical controller.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = process.env.WEBKIT
    ? await webkit.launch({ executablePath: process.env.WEBKIT })
    : await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(7000)
  page.on('pageerror', error => console.error(error.message))
  await page.route('**/api/wled**', route => route.abort())
  await page.goto(server.resolvedUrls.local[0])
  const search = page.locator('#effect-search')
  const tap = id => page.locator('#' + id).tap()
  const focused = () => search.evaluate(el => el === document.activeElement)
  async function keyboard(height, offsetTop) {
    await page.evaluate(({ height, offsetTop }) => {
      Object.defineProperties(visualViewport, {
        height: { configurable: true, value: height },
        offsetTop: { configurable: true, value: offsetTop },
      })
      visualViewport.dispatchEvent(new Event('resize'))
      visualViewport.dispatchEvent(new Event('scroll'))
    }, { height, offsetTop })
  }
  async function checkPosition() {
    await page.waitForFunction(() => {
      const field = document.querySelector('#effect-search').getBoundingClientRect()
      const panel = document.querySelector('#effect-panel').getBoundingClientRect()
      const list = document.querySelector('#effect-list').getBoundingClientRect()
      const { offsetTop, height } = visualViewport
      return panel.left === 0 && Math.abs(panel.width - innerWidth) < 1 &&
        field.top >= offsetTop && field.bottom <= panel.bottom &&
        Math.abs(panel.bottom - height - offsetTop) <= 1 && list.bottom <= panel.bottom + 1 &&
        field.left >= 0 && field.right <= innerWidth
    })
  }
  async function checkGrid() {
    await page.waitForFunction(() => {
      const cards = [...document.querySelectorAll('#effect-list ui-combobox-item')]
        .filter(el => el.offsetWidth)
      const positions = cards.slice(0, 4).map(el => el.getBoundingClientRect())
      return positions.length === 4 && positions.slice(0, 3).every(rect => rect.top === positions[0].top) &&
        positions[3].top > positions[0].top && cards.every(el => el.scrollWidth <= el.clientWidth + 1)
    })
  }
  await tap('effect-trigger')
  await search.waitFor()
  await checkGrid()
  assert.equal(await focused(), false)
  assert.equal(await search.evaluate(el => getComputedStyle(el).fontSize), '16px')
  await checkPosition()
  await search.tap()
  await keyboard(335, 84)
  await checkPosition()
  const beforeFiltering = (await search.boundingBox()).y
  await search.fill('no-such-effect')
  await page.locator('ui-combobox-empty').waitFor()
  await checkPosition()
  assert.ok(Math.abs((await search.boundingBox()).y - beforeFiltering) < 1)
  await search.fill('Pip')
  await page.locator('ui-combobox-item[value="-101"]').tap()
  assert.ok(await focused(), 'selecting a result lost typing focus')
  await checkPosition()
  await tap('show-characters')
  assert.ok(await focused(), 'shortcut lost typing focus')
  await checkGrid()
  await page.setViewportSize({ width: 320, height: 640 })
  await checkPosition()
  await checkGrid()
  await page.locator('#effect-list').evaluate(el => { el.scrollTop = 160 })
  assert.ok(await page.locator('#effect-list').evaluate(el => el.scrollTop > 0))
  await checkPosition()
  await page.setViewportSize({ width: 844, height: 390 })
  await keyboard(165, 35)
  await checkPosition()
  await checkGrid()
  await tap('effect-done')
  await search.waitFor({ state: 'hidden' })
  await keyboard(390, 0)
  await tap('effect-trigger')
  await search.waitFor()
  assert.equal(await focused(), false)
  await page.keyboard.press('Escape')
  await search.waitFor({ state: 'hidden' })
  console.log(browser.browserType().name(), 'mobile filter passed')
} finally {
  await browser?.close()
  await server.close()
}
