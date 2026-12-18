import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const target = new URL('../dist/index.html', import.meta.url)
let browser
before(async () => {
  assert.ok(existsSync(fileURLToPath(target)), 'Build with npm run build first')
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--disable-gpu']})
})
after(async () => { await browser?.close() })

async function open() {
  const page = await browser.newPage({offline: true, viewport: {width: 390, height: 860}})
  const outbound = [], errors = []
  page.on('request', request => { if (/^https?:\/\//.test(request.url())) outbound.push(request.url()) })
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(target.href)
  await page.getByRole('heading', {name:'Persian Search Bench'}).waitFor()
  return { page, errors, outbound }
}

test('standalone file is offline, RTL, and horizontally contained on mobile', async () => {
  const { page, errors, outbound } = await open()
  try {
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
    assert.deepEqual(await page.locator('.metric strong').allTextContents(), ['6 / 20', '18 / 20', '0', '2'])
    assert.equal(await page.locator('tbody tr').count(), 20)
    const dimensions = await page.evaluate(() => ({
      body: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      table: document.querySelector('.table-scroll').scrollWidth,
      wrapper: document.querySelector('.table-scroll').clientWidth
    }))
    assert.ok(dimensions.body <= dimensions.viewport)
    assert.ok(dimensions.table > dimensions.wrapper)
    assert.deepEqual(outbound, [])
    assert.deepEqual(errors, [])
  } finally { await page.close() }
})
test('turning off loose matching removes false positives and filtering works', async () => {
  const { page } = await open()
  try {
    await page.getByRole('checkbox', {name:/فاصله و نیم‌فاصله/}).uncheck()
    assert.equal(await page.locator('.metric strong').nth(3).textContent(), '0')
    await page.getByRole('checkbox', {name:/فقط نتیجه‌های تغییرکرده/}).check()
    const changed = await page.locator('tbody tr').count()
    assert.ok(changed > 0 && changed < 20)
  } finally { await page.close() }
})
test('custom JSON import, malformed input, and fixture reset', async () => {
  const { page } = await open()
  try {
    const file = page.locator('input[type=file]')
    await file.setInputFiles({
      name:'custom.json', mimeType:'application/json',
      buffer: Buffer.from(JSON.stringify({ records: [{id:'b1',label:'کتاب'}], cases:[{query:'كتاب',expected:['b1']}] }))
    })
    await page.getByText('custom.json', {exact:true}).waitFor()
    assert.deepEqual(await page.locator('.metric strong').allTextContents(), ['0 / 1', '1 / 1', '0', '0'])
    await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')})
    await page.getByRole('alert').waitFor()
    assert.equal(await page.locator('tbody tr').count(), 1)
    await page.getByRole('button', {name:'بازگشت به نمونه'}).click()
    assert.equal(await page.locator('tbody tr').count(), 20)
  } finally { await page.close() }
})
test('JSON template downloads locally', async () => {
  const { page } = await open()
  try {
    const download = page.waitForEvent('download')
    await page.getByRole('button', {name:'دریافت الگوی JSON'}).click()
    assert.equal((await download).suggestedFilename(), 'persian-search-fixture.json')
  } finally { await page.close() }
})
