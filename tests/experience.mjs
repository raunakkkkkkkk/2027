import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const midnight = Date.parse('2026-12-31T18:49:00Z')
const original = (await readFile('src/message.txt', 'utf8')).replaceAll('\r\n', '\n')
// The supplied text, including blank lines and double spaces.
assert.equal(createHash('sha256').update(original).digest('hex'),
  '6be3394fb885d0c67e34dc1b6325f9825eddf21dcccc54729907731f15e6b147')

await mkdir('work', { recursive: true })
const browser = await chromium.launch()
const server = process.env.BASE_URL ? undefined : await createServer({
  server: { host: '127.0.0.1', port: 5198, open: false },
})
await server?.listen()
const url = process.env.BASE_URL || server.resolvedUrls.local[0]

async function exercise(phone) {
  const name = phone ? 'phone' : 'desktop'
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone, hasTouch: phone,
    reducedMotion: phone ? 'reduce' : 'no-preference',
    timezoneId: phone ? 'Asia/Kolkata' : 'America/Los_Angeles',
  })
  page.setDefaultTimeout(12500)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  const seal = page.getByTestId('seal')
  const message = page.getByTestId('message')
  const clock = page.getByTestId('countdown')
  const sound = page.getByTestId('sound')
  // Keep the timer still while inspecting the digits. After unlocking let time
  // advance again, as the GSAP ticker also uses Date.now() for its frame deltas.
  await page.addInitScript(time => {
    const reloaded = sessionStorage.getItem('afterMidnight')
    let base = reloaded ? Number(reloaded) : time
    let start = reloaded ? performance.now() : undefined
    window.setTestTime = (value, run) => {
      base = value
      start = run ? performance.now() : undefined
    }
    Date.now = () => base + (start === undefined ? 0 : Math.floor(performance.now() - start))
  }, midnight - 93_784_000)
  const at = offset => page.evaluate(([ms, run]) => window.setTestTime(ms, run),
    [midnight + offset, offset >= 0])
  const activate = locator => phone ? locator.tap() : locator.click()
  const shot = async state => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(phone ? 300 : 1100) // Settle the entrance before capturing.
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: `work/${name}-${state}.png` })
  }
  const toggle = async enabled => {
    await activate(sound)
    await page.locator(`[data-testid="sound"][aria-pressed="${enabled}"]`).waitFor()
  }

  // Start with 1 day, 2 hours, 3 minutes and 4 seconds remaining.
  await page.goto(url)
  await clock.waitFor()
  await shot('waiting')
  assert.deepEqual((await clock.textContent()).match(/\d+/g), ['01', '02', '03', '04'])
  assert.equal(await seal.getAttribute('aria-disabled'), 'true')
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  await toggle(true)
  await toggle(false)
  await toggle(true)

  // Send actual input to the locked control, bypassing Playwright's enabled check.
  const box = await seal.boundingBox()
  const pointer = phone ? page.touchscreen : page.mouse
  const center = [box.x + box.width / 2, box.y + box.height / 2]
  if (phone) await pointer.tap(...center)
  else await pointer.click(...center)
  await at(-250)
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="countdown"]')?.textContent.match(/\d+/g)?.join('') === '00000001')
  assert.equal(await seal.getAttribute('aria-disabled'), 'true')

  await at(0)
  await page.locator('[data-testid="seal"]:not([aria-disabled="true"])').waitFor()
  await shot('ready')
  assert.equal(await message.count(), 0)

  if (!phone) {
    const envelope = page.getByTestId('envelope')
    const start = await envelope.boundingBox()
    const x = start.x + start.width * 0.2
    const y = start.y + start.height * 0.5
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 100, y + 35, { steps: 10 })
    await page.waitForTimeout(200)
    assert((await envelope.boundingBox()).x > start.x + 8, 'Envelope should follow the drag')
    await page.mouse.up()
    await page.mouse.move(5, 5)
    await page.waitForTimeout(1100)
    assert(Math.abs((await envelope.boundingBox()).x - start.x) < 8, 'Envelope should spring back')
    assert.equal(await message.count(), 0)
  }

  await activate(seal)
  await message.waitFor()
  await shot('reading')
  assert.equal(await message.textContent(), original)
  assert(await message.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await toggle(false)
  await page.getByRole('dialog').getByRole('document').evaluate(el => el.scrollTop = el.scrollHeight)
  assert(await page.locator('.letter-signoff').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
  await activate(page.getByTestId('close'))
  await message.waitFor({ state: 'detached' })

  await page.evaluate(ms => sessionStorage.setItem('afterMidnight', String(ms)), midnight + 60_000)
  await page.reload()
  await seal.waitFor()
  assert.notEqual(await seal.getAttribute('aria-disabled'), 'true')
  assert.equal(await message.count(), 0)
  if (!phone) {
    await seal.press('Enter')
    await message.waitFor()
    await page.keyboard.press('Escape')
    await message.waitFor({ state: 'detached' })
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`${name} passed`)
}

try {
  await Promise.all([exercise(false), exercise(true)])
} finally {
  await browser.close()
  await server?.close()
}
