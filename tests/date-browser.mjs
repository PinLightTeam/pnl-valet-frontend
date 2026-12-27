import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import process from 'node:process'
import { chromium, webkit } from 'playwright'

async function serve() {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname
    const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json' }
    try {
      const data = await readFile(`dist${file}`)
      res.setHeader('Content-Type', types[file.split('.').pop()] || 'application/octet-stream')
      res.end(data)
    }
    catch {
      res.writeHead(404).end()
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}/` }
}

const year = new Date().getFullYear() - 1
const january = `01.01.${year}`
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.locator('dialog[open]')
const panel = page => page.locator('.hui-date__panel:popover-open')

async function pick(page, name, target = year) {
  await button(page, name).click()
  const menu = panel(page)
  await menu.getByLabel('Год').fill(String(target))
  await page.keyboard.press('Enter')
  await menu.locator('.hui-date__head button[aria-expanded]').click()
  await button(menu, 'Январь').click()
  await button(menu, `01.01.${target}`).click()
}

async function checkLayout(page, engine, theme) {
  const field = button(page, 'Дата')
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.waitForTimeout(300)
    const before = await field.boundingBox()
    await field.click()
    await panel(page).waitFor()
    await page.waitForTimeout(220)
    assert.deepEqual(await field.boundingBox(), before)
    assert(await panel(page).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.left >= 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth
        && el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth
        && el.closest('dialog').scrollWidth <= el.closest('dialog').clientWidth
        && el.closest('dialog').scrollHeight <= el.closest('dialog').clientHeight + 1
    }))
    assert.equal(await page.locator('input[type=date]').count(), 0)
    assert.equal(await page.locator('html').getAttribute('data-hui-theme'), theme)
    if (process.env.SHOTS)
      await page.screenshot({ path: `/tmp/valet-date-${engine}-${theme}-${width}.png` })
    await page.keyboard.press('Escape')
    await panel(page).waitFor({ state: 'hidden' })
    assert(await dialog(page).isVisible())
    assert(await field.evaluate(el => el === document.activeElement))
    assert.equal(await dialog(page).getByLabel('Название').inputValue(), 'Тест января')
  }
  await field.click()
  await page.mouse.click(4, 4)
  await panel(page).waitFor({ state: 'hidden' })
  assert(await dialog(page).isVisible())
}

async function create(page, engine) {
  const form = dialog(page)
  await button(page, 'Добавить счёт').click()
  await form.getByLabel('Название').fill('Тестовый')
  await form.getByRole('combobox', { name: 'Тип счёта' }).click()
  await page.getByRole('option', { name: 'Накопительный', exact: true }).click()
  await form.getByLabel('Начальный остаток').fill('20000')
  await pick(page, 'Начало учёта (включительно)')
  await button(form, 'Сохранить').click()
  await form.waitFor({ state: 'hidden' })
  await button(page, 'Операции').click()
  await button(page, '+ Операция').click()
  await form.getByLabel('Название').fill('Тест января')
  await form.getByLabel('Сумма').fill('100')
  await form.locator('.category-picker > button').click()
  const categories = page.locator('.category-menu:popover-open')
  await button(categories, 'Питание').click()
  await button(categories, 'Продукты').click()
  await checkLayout(page, engine, 'dark')
  await pick(page, 'Дата')
  await button(page, 'Дата').click()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator(':focus').getAttribute('aria-label'), `31.12.${year - 1}`)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await button(form, 'Сохранить').click()
  await form.waitFor({ state: 'hidden' })
  await pick(page, 'С даты')
  await page.getByText('Найдено · 1').waitFor()
  await pick(page, 'До (не включая)')
  await page.getByText('Найдено · 0').waitFor()
  for (const name of ['До (не включая)', 'С даты']) {
    await button(page, name).click()
    await button(panel(page), 'Очистить').click()
  }
  await page.getByText('Найдено · 1').waitFor()
  await button(page, 'Мой план').click()
  await button(page, 'Создать цель').click()
  await form.getByLabel('Название').fill('Тестовая цель')
  await form.getByLabel('Сумма').fill('500')
  await button(form, 'Создать').click()
  await panel(page).waitFor()
  await page.keyboard.press('Escape')
  await pick(page, 'Срок', year + 2)
  await button(form, 'Создать').click()
  await form.waitFor({ state: 'hidden' })
}

async function verify(page, engine) {
  await button(page, 'Операции').click()
  await page.locator('.day').waitFor()
  await page.reload()
  assert.equal((await page.locator('.day').textContent()).trim(), january)
  const row = page.locator('.transaction')
  assert.match(await row.textContent(), /Продукты/)
  await row.click()
  assert.match(await button(page, 'Дата').textContent(), /01\.01\./)
  await button(page, 'Дата').click()
  await button(panel(page), 'Январь').waitFor()
  await page.keyboard.press('Escape')
  if (engine)
    await checkLayout(page, engine, 'light')
  await button(dialog(page), 'Закрыть').click()
  await button(page, 'Счета').click()
  await page.getByText('19 900 ₽', { exact: true }).first().waitFor()
}

async function checkDemo(page) {
  await button(page, 'Новая цель').click()
  await pick(page, 'Срок (необязательно)', year + 2)
  await button(page, 'Срок (необязательно)').click()
  await button(panel(page), 'Очистить').click()
  await button(dialog(page), 'Закрыть').click()
  await button(page, 'Счета').click()
  await button(page, 'Открыть прогноз').first().click()
  await button(page, 'Запланировать пополнение').click()
  await button(page, 'Дата пополнения').click()
  assert(await button(panel(page), 'Сегодня').isDisabled())
  assert(await button(panel(page), 'Предыдущий месяц').isDisabled())
  await page.keyboard.press('Escape')
  await pick(page, 'Дата пополнения', year + 2)
  assert.equal(await page.locator('input[type=date]').count(), 0)
}

async function checkBackup(page, theme) {
  const card = page.locator('.backup')
  await card.waitFor()
  assert.equal(await card.locator('input[type=file]').isVisible(), false)
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.waitForTimeout(300)
    assert(await card.evaluate(el => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth))
    if (process.env.SHOTS)
      await card.screenshot({ path: `/tmp/pnl-backup-${theme}-${width}.png` })
  }
}

async function run(engine, a, b) {
  const browser = await engine.launch({ executablePath: engine === chromium ? process.env.CHROMIUM_PATH : process.env.WEBKIT_PATH })
  const errors = []
  async function fresh(url, timezoneId) {
    const page = await browser.newPage({ timezoneId, viewport: { width: 1440, height: 800 } })
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url)
    return page
  }
  try {
    const demo = await fresh(`${a}demo/`, 'Europe/Moscow')
    await checkDemo(demo)
    await demo.context().close()
    const source = await fresh(a, 'Europe/Moscow')
    await create(source, engine.name())
    await verify(source)
    await button(source, 'Настройки').click()
    await source.getByRole('combobox', { name: 'Тема' }).click()
    await source.getByRole('option', { name: 'Светлая' }).click()
    await source.locator('html[data-hui-theme=light]').waitFor()
    await checkBackup(source, 'light')
    const download = source.waitForEvent('download')
    await button(source, 'Скачать копию').click()
    const buffer = await readFile(await (await download).path())
    const book = JSON.parse(buffer.toString())
    assert.equal(book.operations.length, 1)
    assert.equal(book.operations[0].date, `${year}-01-01`)
    assert.equal(book.accounts[0].date, book.operations[0].date)
    assert.equal(book.goals[0].deadline, `${year + 2}-01-01`)
    const target = await fresh(b, 'America/Los_Angeles')
    await button(target, 'Настройки').click()
    await checkBackup(target, 'dark')
    async function choose(data) {
      const chooser = target.waitForEvent('filechooser')
      await button(target, 'Восстановить').click()
      await (await chooser).setFiles({ name: 'synthetic.json', mimeType: 'application/json', buffer: data })
      assert.equal(await target.locator('.backup input').inputValue(), '')
    }
    async function snapshot() {
      const event = target.waitForEvent('download')
      await button(target, 'Скачать копию').click()
      return readFile(await (await event).path(), 'utf8')
    }
    const original = await snapshot()
    for (let i = 0; i < 2; i++) {
      await choose(buffer.subarray(0, 5))
      await target.getByRole('alert').filter({ hasText: 'synthetic.json' }).waitFor()
    }
    await choose(buffer)
    await dialog(target).getByText('synthetic.json').waitFor()
    await button(dialog(target), 'Закрыть').click()
    await dialog(target).waitFor({ state: 'hidden' })
    assert.equal(await snapshot(), original)
    await choose(buffer)
    const previous = target.waitForEvent('download')
    await button(dialog(target), 'Заменить данные').click()
    await dialog(target).waitFor({ state: 'hidden' })
    assert.equal(await readFile(await (await previous).path(), 'utf8'), original)
    const saved = await target.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('pnl-valet')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const read = db.transaction('ledger').objectStore('ledger').get('beforeRestore')
        read.onsuccess = () => resolve(read.result)
        read.onerror = () => reject(read.error)
        db.close()
      }
    }))
    assert.deepEqual(saved, JSON.parse(original))
    await verify(target, engine.name())
    assert.deepEqual(errors, [])
    process.stdout.write(`${engine.name()} dates OK\n`)
  }
  finally {
    await browser.close()
  }
}

async function main() {
  const a = await serve()
  const b = await serve()
  try {
    for (const engine of [webkit, chromium])
      await run(engine, a.url, b.url)
  }
  finally {
    a.server.close()
    b.server.close()
  }
}
main()
