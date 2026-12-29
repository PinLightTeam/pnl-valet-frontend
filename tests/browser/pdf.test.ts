import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { samplePdf, table } from '../pdfFixture'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: review local PDF and prevent repeat', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(9000)
    const url = inject('browserUrls').primary
    await page.goto(url)
    const dialog = page.locator('dialog[open]')
    const click = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    await dialog.getByLabel('Название').fill('PDF Test')
    await dialog.getByLabel('Начальный остаток').fill('4500')
    await click('Сохранить')
    await dialog.waitFor({ state: 'hidden' })
    const unsafe: string[] = []
    page.context().on('request', (request) => {
      const address = new URL(request.url())

      if (address.protocol.startsWith('http') && (address.origin !== new URL(url).origin || request.method() !== 'GET'))
        unsafe.push(request.method())
    })
    async function read(buffer = samplePdf()) {
      await page.getByRole('button', { name: '+ Операция', exact: true }).click()
      await click('Из файла')
      await click('PDF · Т-Банк')
      await dialog.getByLabel('Выписка', { exact: true }).setInputFiles({ name: 'test.pdf', mimeType: 'application/pdf', buffer })
      await dialog.getByRole('combobox', { name: 'Счёт выписки' }).click()
      await page.getByRole('option', { name: 'PDF Test', exact: true }).click()
      await click('Распознать операции')
      await dialog.getByText(/Найдено:/).waitFor()
    }
    await read()
    assert.deepEqual(unsafe, [])
    assert.match(await dialog.textContent() ?? '', /14:20/)
    assert(await dialog.getByLabel('Выбрать: Оплата в магазине').isChecked())
    await dialog.getByText('Без категории', { exact: true }).waitFor()
    const menu = page.locator('.category-menu:popover-open')
    assert(await dialog.getByRole('button', { name: 'Импортировать · 1' }).isDisabled())
    await dialog.getByLabel(/Подтверждаю импорт/).check()
    await click('Импортировать · 1')
    await dialog.waitFor({ state: 'hidden' })
    await read()
    assert.match(await dialog.textContent() ?? '', /Уже импортировано: 1/)
    await page.reload()
    await read(samplePdf(1, table(
      'Внешний перевод',
      '-1 234.56 ₽',
      '14:21',
    )))
    await dialog.locator('.photo-row__category').getByText('Не разобрано', { exact: true }).waitFor()
    assert(await dialog.locator('.photo-row input[type="checkbox"]').isChecked())
    await dialog.getByLabel(/Подтверждаю импорт/).check()
    await click('Импортировать · 1')
    await dialog.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Операции', exact: true }).click()
    const filters = page.locator('.ledger .filters')
    const category = filters.locator('.category-picker > button')
    await category.click()
    await menu.getByRole('button', { name: 'Без категории', exact: true }).click()
    await page.getByText('Найдено · 1').waitFor()
    await category.click()
    await menu.getByRole('button', { name: 'Все категории', exact: true }).click()
    await page.getByText('Найдено · 2').waitFor()
    assert(await filters.evaluate((el) => {
      const fields = [...el.children].map(child => child.getBoundingClientRect())

      return fields.length === 4 && fields.every(field => Math.abs(field.y - fields[0]!.y) <= 1)
    }))
    await page.setViewportSize({ width: 375, height: 812 })
    await filters.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Фильтры', exact: true }).click()
    await filters.waitFor()
    assert(await filters.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('button', { name: 'Не разобрано', exact: true }).click()
    await page.getByRole('button', { name: /Внешний перевод/ }).click()
    await dialog.getByRole('button', { name: 'Расход', exact: true }).click()
    await click('Сохранить')
    await dialog.waitFor({ state: 'hidden' })
    await page.reload()
    const rows = table('Оплата в Studio 42')
    rows[4]![4] = 'Digital'
    rows[5]![4] = 'телефон +7 999 000 11 22'
    await read(samplePdf(2, rows))
    await page.setViewportSize({ width: 375, height: 812 })
    assert(!((await dialog.textContent()) ?? '').includes('999'))
    await dialog.getByText(/Группы ·/).click()
    await dialog.locator('.pdf-groups__list button').first().click()
    await dialog.getByRole('combobox', { name: 'Тип группы' }).click()
    await page.getByRole('option', { name: 'Расход', exact: true }).click()
    await dialog.locator('.pdf-groups .category-picker > button').click()

    for (const name of ['Транспорт', 'Такси'])
      await menu.getByRole('button', { name, exact: true }).click()

    await dialog.getByLabel(/Запомнить после/).check()
    await click('Подтвердить для группы · 2')
    await click('Импортировать готовые')
    assert.match(await dialog.textContent() ?? '', /Выбрано 1 из 2/)
    assert(await dialog.locator('.photo-import__body').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.equal(await page.evaluate(() => localStorage.getItem('pnl-valet.pdf.rules.v1')), null)
    assert.deepEqual(unsafe, [])
  }
  finally { await browser.close() }
})
