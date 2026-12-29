import type { Locator, Page } from 'playwright'
import type { ClickButton } from './fixtures'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { inject, it } from 'vitest'
import { checkCompensation } from './compensation'
import { browsers, launchBrowser } from './fixtures'
import { checkHome } from './home'
import { checkInputFill, checkNumericInput } from './input'

async function checkWidths(page: Page, button: ClickButton) {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })

    for (const name of [
      'Мой план',
      'Настройки',
      'Обзор',
      'Счета',
      'Операции',
      'Аналитика',
    ]) {
      await button(name)
      await page.getByRole('heading', { name, exact: true }).waitFor()
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${width}`)
    }
  }
}
it.each(browsers)('$name: accounts, operations, analytics, import and home', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({
      timezoneId: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    page.setDefaultTimeout(5500)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    const button = (name: string, scope: Page | Locator = page) =>
      scope.getByRole('button', { name, exact: true }).click()
    const dialog = page.locator('dialog[open]')
    const picker = page.locator('.category-menu:popover-open')
    const field = dialog.locator('.category-picker > button')
    const search = picker.getByRole('searchbox')
    async function pick(group: string, child = 'Без подкатегории') {
      await field.click()
      await button(group, picker)
      await button(child, picker)
    }
    async function newOperation() {
      await button('+ Операция')
      await button('Вручную', dialog)
    }
    async function choose(name: string, value: string) {
      if (name === 'Тип операции') {
        await dialog.getByRole('group', { name, exact: true }).getByRole('button', { name: value, exact: true }).click()

        return
      }

      await dialog.getByRole('combobox', { name, exact: true }).click()
      await page.getByRole('option', { name: value, exact: true }).click()
    }
    async function fillName(type: string, name: string) {
      if (type === 'Расход')
        await dialog.locator('summary').click()

      await dialog.getByLabel('Название').fill(name)
    }
    async function save() {
      await button('Сохранить', dialog)
      await dialog.waitFor({ state: 'hidden' })
    }
    async function checkQuickExpense() {
      await button('Обзор')
      await page.setViewportSize({ width: 390, height: 800 })
      await page.locator('.home .transaction').first().waitFor()
      await button('Скрыть суммы')
      await page.reload()
      await page.getByRole('button', { name: 'Показать суммы' }).waitFor()
      assert(!(await page.locator('.home').textContent() ?? '').includes('₽'))
      await button('Показать суммы')
      await page.locator('.home-cards button').filter({ hasText: 'Карта' }).click()
      await newOperation()
      const amount = dialog.getByLabel('Сумма')
      assert(await amount.evaluate(el => el === document.activeElement))
      await amount.fill('25')
      assert.equal(await dialog.locator('.shortcuts').getByText('Продукты').count(), 0)
      await button('Транспорт', dialog.locator('.shortcuts'))
      await save()
      await page.reload()
      await page.getByText('24 274,50 ₽', { exact: true }).waitFor()
      await newOperation()
      assert.match(await dialog.getByRole('combobox', { name: 'Счёт', exact: true }).textContent() ?? '', /Карта/)
      await button('Закрыть', dialog)
    }
    async function checkCategories() {
      await button('Операции')
      const bread = page.getByRole('button', { name: /Хлеб/ })
      await bread.click()
      assert.equal(await field.locator('.hui-select__value').textContent(), 'Питание / Продукты')

      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 800 })
        await field.click()
        await button('Питание', picker)
        await picker.locator('[aria-pressed=true]').getByText('Продукты').waitFor()
        await page.waitForTimeout(250)
        assert(await picker.evaluate((el) => {
          const r = el.getBoundingClientRect()

          return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && el.scrollWidth <= el.clientWidth
        }))

        if (process.env.SHOTS)
          await page.screenshot({ path: `/tmp/pnl-${engine.name()}-${width}.png` })

        await page.keyboard.press('Escape')
        await picker.waitFor({ state: 'hidden' })
        assert(await dialog.isVisible())
      }

      await page.setViewportSize({ width: 1440, height: 800 })
      await choose('Тип операции', 'Доход')
      assert.equal(await field.locator('.hui-select__value').textContent(), 'Выбрать')
      await pick('Зарплата', 'Премия')
      await choose('Тип операции', 'Расход')
      assert.equal(await field.locator('.hui-select__value').textContent(), 'Выбрать')
      await field.click()
      await search.fill('продук')
      await search.press('ArrowDown')
      await page.keyboard.press('Enter')
      await save()
      await page.locator('.filters .category-picker > button').click()
      await button('Питание Расход', picker)
      await button('Вся группа', picker)
      await page.getByText('Найдено · 1').waitFor()
      await page.locator('.filters .category-picker > button').click()
      await button('Все категории', picker)
      await button('Настройки')
      await page.locator('.catalog__master button').filter({ hasText: 'Питание' }).click()
      await page.locator('.catalog__detail button').filter({ hasText: 'Продукты' }).click()
      await button('В архив', dialog)
      await dialog.waitFor({ state: 'hidden' })
      await button('Операции')
      await bread.click()
      await field.getByText('Архив').waitFor()
      await field.getByText('Питание / Продукты').waitFor()
      await save()
      await newOperation()
      await field.click()
      await search.fill('продукты')
      await picker.getByText('Ничего не найдено').waitFor()
      await search.press('Escape')
      await button('Закрыть', dialog)
    }

    try {
      await page.goto(inject('browserUrls').primary)
      await page.setViewportSize({ width: 390, height: 800 })
      await button('Добавить счёт')
      await checkInputFill(dialog.getByLabel('Название'), page)
      await checkNumericInput(dialog.getByLabel('Начальный остаток'), page)
      await save()
      await page.getByText('Нет операций').waitFor()
      await page.setViewportSize({ width: 1440, height: 800 })
      await button('Счета')
      await button('+ Добавить счёт')
      await dialog.getByLabel('Название').fill('Кошелёк')
      await choose('Тип счёта', 'Наличные')
      await dialog.getByLabel('Начальный остаток').fill('0')
      await save()
      await button('Операции')

      for (const [type, name, value, category] of [
        ['Доход', 'Аванс', '5000', 'Зарплата'],
        ['Расход', 'Хлеб', '100.50', 'Питание / Продукты'],
        ['Перевод', 'Снятие', '10000', 'Кошелёк'],
      ] as const) {
        await newOperation()
        await choose('Тип операции', type)
        await fillName(type, name)
        await dialog.getByLabel('Сумма').fill(value)
        await choose('Счёт', 'Карта')

        if (type === 'Перевод') {
          await choose('Куда', category)
        }
        else {
          const [group = '', child] = category.split(' / ')
          await pick(group, child)
          assert.equal(await field.locator('.hui-select__value').textContent(), category)
        }

        await save()
      }

      if (process.env.OFFLINE) {
        const manifestLink = page.locator('link[rel="manifest"]')
        await manifestLink.waitFor({ state: 'attached' })
        const href = await manifestLink.getAttribute('href')
        assert(href, 'Expected a Web App Manifest')
        const manifest = await page.request.get(new URL(href, page.url()).href)
        assert(manifest.ok())
        assert.equal((await manifest.json()).name, 'PnL Valet')
        await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'))
        await page.context().setOffline(true)
      }

      await page.reload()
      await page.getByText('Найдено · 3').waitFor()
      await button('Счета')

      for (const amount of ['14 899,50 ₽', '10 000 ₽'])
        await page.getByText(amount, { exact: true }).waitFor()

      await button('Обзор')
      await page.getByText('24 899,50 ₽', { exact: true }).waitFor()
      await button('Аналитика')
      await page.getByRole('button', { name: 'Питание', exact: true }).click()
      await page.getByRole('button', { name: 'Питание / Продукты', exact: true }).click()
      await page.getByRole('button', { name: /Хлеб/ }).waitFor()
      await checkCategories()
      await checkWidths(page, button)
      await button('Настройки')
      const downloaded = page.waitForEvent('download')
      await button('Скачать копию')
      const file = await downloaded
      const stream = await file.createReadStream()
      const chunks: Buffer[] = []

      for await (const chunk of stream) chunks.push(chunk)

      const buffer = Buffer.concat(chunks)
      assert.equal(JSON.parse(buffer.toString()).operations.length, 3)
      await button('Операции')
      const transfer = page.getByRole('button', { name: /Снятие/ })
      await transfer.click()
      await dialog.getByLabel('Сумма').fill('1')
      await save()
      await button('Счета')
      await page.getByText('24 898,50 ₽', { exact: true }).waitFor()
      await button('Операции')
      await transfer.click()
      await button('Удалить', dialog)
      await button('Подтвердить удаление', dialog)
      await page.getByText('Найдено · 2').waitFor()
      await button('Настройки')
      const chooser = page.waitForEvent('filechooser')
      await button('Восстановить')
      await (await chooser).setFiles({
        name: 'copy.json',
        mimeType: 'application/json',
        buffer,
      })
      await button('Заменить данные', dialog)
      await dialog.waitFor({ state: 'hidden' })
      await button('Операции')
      await page.getByText('Найдено · 3').waitFor()
      await button('Мой план')
      await button('Распределить доход')
      await dialog.getByLabel('На расходы').fill('4000')
      await button('Подтвердить', dialog)
      await page.getByText('Осталось 3 899,50 ₽').waitFor()
      await button('Операции')
      const csv = {
        name: 'test.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(`Дата;Описание;Сумма\n${
          new Date().toLocaleDateString('ru-RU')
        };Такси;-600`),
      }
      await button('Импорт CSV')
      await dialog.locator('input[type=file]').setInputFiles(csv)
      await button('Проверить строки', dialog)
      await pick('Транспорт')
      await button('Импортировать · 1', dialog)
      await page.getByText('Найдено · 4').waitFor()
      await button('Импорт CSV')
      await dialog.locator('input[type=file]').setInputFiles(csv)
      await button('Проверить строки', dialog)
      await dialog.getByText(/уже загружено 1/).waitFor()
      await button('Закрыть', dialog)
      await button('Выйти без сохранения', page.getByRole('dialog', { name: 'Закрыть без сохранения?' }))
      await page.waitForFunction(() => !document.querySelector('dialog[open]'))
      await checkQuickExpense()
      await checkHome(
        page,
        button,
        engine,
      )
      await page.locator('.transaction').first().click()
      await dialog.getByText('Изменить операцию').waitFor()
      await button('Закрыть', dialog)
      await page.getByRole('link', { name: 'Все операции' }).click()
      await page.getByText('Найдено · 5').waitFor()
      await checkCompensation(page, button)
      assert.deepEqual(errors, [])
      process.stdout.write(`${engine.name()} OK\n`)
    }
    catch (e) {
      console.error(errors, await page
        .locator('body')
        .textContent()
        .then(s => s?.slice(0, 500)))
      throw e
    }
  }
  finally {
    await browser.close()
  }
})
