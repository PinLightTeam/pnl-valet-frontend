import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: recognize a local screenshot and prevent repeating import', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const url = inject('browserUrls').primary
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url)
    const dialog = page.locator('dialog[open]')
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    await dialog.getByLabel('Название').fill('Black')
    await dialog.getByLabel('Начальный остаток').fill('4500')
    await dialog.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await dialog.getByRole('button', { name: 'Вручную', exact: true }).click()
    await dialog.getByLabel('Сумма').fill('2500')
    await dialog.locator('.category-picker > button').click()
    const menu = page.locator('.category-menu:popover-open')
    await menu.getByRole('button', { name: 'Транспорт', exact: true }).click()
    await menu.getByRole('button', { name: 'Такси', exact: true }).click()
    await dialog.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 1000
      canvas.height = 650
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#fff'
      ctx.fillRect(
        0,
        0,
        1000,
        650,
      )
      ctx.fillStyle = '#000'
      ctx.font = '36px Arial'
      const date = new Date()
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
      const lines = [
        ['Операции', 45, 36],
        ['1 000 RUB                    2 500 RUB', 105, 36],
        ['Траты                         Доходы', 150, 28],
        [`${local}                  -375.50 RUB`, 230, 36],
        ['Steam                        -125.50 RUB', 305, 36],
        ['Цифровые товары                          Black', 345, 28],
        ['Coffee                       -250 RUB', 410, 36],
        ['Пополнение                   +2500 RUB', 485, 36],
        ['Пополнения                                Black', 525, 28],
        ['Заработная плата по трудовому договору', 565, 28],
      ] as const

      for (const [text, y, size] of lines) {
        ctx.font = `${size}px Arial`
        ctx.fillText(
          text,
          30,
          y,
        )
      }

      return canvas.toDataURL().split(',')[1]!
    })
    const external: string[] = []
    page.context().on('request', (request) => {
      const address = new URL(request.url())

      if (['http:', 'https:'].includes(address.protocol) && address.origin !== new URL(url).origin)
        external.push(address.href)
    })
    async function recognize() {
      await page.getByRole('button', { name: '+ Операция', exact: true }).click()
      await dialog.getByRole('button', { name: 'По фото', exact: true }).click()
      const input = dialog.getByLabel('Фотографии операций')
      await input.dispatchEvent('cancel', { bubbles: true, cancelable: false })
      await page.waitForTimeout(350)
      assert.equal(await dialog.count(), 1)
      const choosing = page.waitForEvent('filechooser')
      await dialog.getByRole('button', { name: 'Выбрать фотографии' }).click()
      await (await choosing).setFiles({
        name: 'operations.png',
        mimeType: 'image/png',
        buffer: Buffer.from(data, 'base64'),
      })
      await input.dispatchEvent('cancel', { bubbles: true, cancelable: false })
      await dialog.getByText('operations.png').waitFor()
      assert.equal(await dialog.count(), 1)
      await dialog.getByRole('button', { name: 'Распознать операции', exact: true }).click()
      await dialog.getByText(/Найдено:/).waitFor({ timeout: 90_000 })
    }
    await recognize()
    assert.match(await dialog.textContent() ?? '', /Найдено: 3 · Уже импортировано: 0/)
    const picker = page.locator('.category-menu:popover-open')

    const steam = dialog.locator('.photo-row').filter({ hasText: 'Steam' })
    const coffee = dialog.locator('.photo-row').filter({ hasText: 'Coffee' })
    const salary = dialog.locator('.photo-row').filter({ hasText: 'Пополнение' })
    assert.match(await steam.locator('.photo-row__category').textContent() ?? '', /Видеоигры/)
    assert.match(await salary.locator('.photo-row__category').textContent() ?? '', /Зарплата/)
    assert.equal(await coffee.locator('.photo-row__category').textContent(), 'Выберите категорию')
    assert.equal(await dialog.locator('.photo-row__editor').count(), 0)
    await page.waitForTimeout(350)
    assert((await dialog.boundingBox())!.width >= 1050)
    const list = dialog.locator('.photo-import__operations')
    const totals = dialog.locator('.photo-import__totals')
    const left = (await list.boundingBox())!
    assert(left.x + left.width <= (await totals.boundingBox())!.x)
    const files = dialog.locator('.photo-import__settings')
    assert.equal(await files.getAttribute('open'), null)
    await files.locator('summary').click()
    const tile = files.getByRole('button', { name: /operations.png/ })
    assert((await tile.boundingBox())!.width <= 160)
    await tile.click()
    assert.match(await files.getByRole('textbox').inputValue(), /Steam/)
    await files.locator('summary').click()
    await steam.getByRole('button', { name: 'Редактировать: Steam', exact: true }).click()
    assert.equal(await dialog.locator('.photo-row__editor').count(), 1)
    const confirm = dialog.getByLabel(/Подтверждаю перенос/)
    const importAll = dialog.getByRole('button', { name: 'Импортировать · 3', exact: true })
    const year = new Date().getFullYear() - 1

    async function historical() {
      await dialog.getByRole('button', { name: 'Оставить только готовые' }).click()
      assert.equal(await dialog.locator('.photo-row').count(), 3)
      assert.equal(await coffee.getByRole('checkbox').isChecked(), false)
      await steam.getByRole('button', { name: 'Дата', exact: true }).click()
      const menu = page.locator('.hui-date__panel:popover-open')
      await menu.getByLabel('Год').fill(String(year))
      await page.keyboard.press('Enter')
      await menu.locator('.hui-date__head button[aria-expanded]').click()
      await menu.getByRole('button', { name: 'Январь', exact: true }).click()
      await menu.getByRole('button', { name: `01.01.${year}`, exact: true }).click()
      await dialog.getByText(/4 625,50 ₽/).waitFor()
      assert.equal(await dialog.getByText('Оставить только готовые').count(), 0)
      const current = totals.locator('.photo-import__current span')
      assert.equal(await current.textContent(), '2 000 ₽ → 4 500 ₽')
      await salary.getByRole('checkbox').uncheck()
      assert.equal(await current.textContent(), '2 000 ₽ → 2 000 ₽')
      assert.match(await totals.textContent() ?? '', /Начальный остаток/)
      assert((await totals.textContent() ?? '').includes(`01.01.${year} · 4 625,50 ₽`))
      await salary.getByRole('checkbox').check()
      assert(await dialog.getByRole('button', { name: 'Импортировать · 2' }).isDisabled())
      await confirm.check()
    }

    await historical()
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
    await page.waitForFunction(() => !document.querySelector('dialog[open]'))
    await recognize()
    await steam.getByRole('button', { name: 'Редактировать: Steam', exact: true }).click()
    await historical()
    await steam.getByLabel('Сумма, ₽').fill('150')
    assert.equal(await confirm.isChecked(), false)
    await steam.getByLabel('Название').fill('Steam игры')
    await confirm.check()
    await coffee.getByRole('checkbox').check()
    assert.equal(await confirm.count(), 0)
    await coffee.getByRole('button', { name: 'Редактировать: Coffee', exact: true }).click()
    assert.equal(await dialog.locator('.photo-row__editor').count(), 1)
    assert.equal(await steam.locator('.photo-row__editor').count(), 0)
    await page.setViewportSize({ width: 390, height: 800 })
    await page.waitForTimeout(350)
    assert((await dialog.boundingBox())!.width < 390)
    const body = dialog.locator('.photo-import__body')
    assert(await body.evaluate(el => el.scrollWidth <= el.clientWidth))
    const bounds = (await body.boundingBox())!
    assert(bounds.y + bounds.height <= (await importAll.boundingBox())!.y)
    const mapping = dialog.getByRole('button', { name: /Карты и счета/ })
    assert.equal(await mapping.getAttribute('aria-expanded'), 'false')
    await mapping.click()
    await dialog.getByText('Сопоставьте карты и счета').waitFor()
    await mapping.click()
    assert(await dialog.getByRole('button', { name: 'Импортировать · 3', exact: true }).isDisabled())
    await coffee.locator('.category-picker > button').click()
    await picker.getByRole('button', { name: 'Питание', exact: true }).click()
    await picker.getByRole('button', { name: 'Без подкатегории', exact: true }).click()

    await salary.locator('.photo-row__summary').click()
    const kind = salary.getByRole('combobox', { name: 'Тип операции' })
    await kind.click()
    await page.getByRole('option', { name: 'Возврат', exact: true }).click()
    await salary.getByRole('combobox', { name: 'Исходный расход' }).waitFor()
    await kind.click()
    await page.getByRole('option', { name: 'Перевод', exact: true }).click()
    await salary.getByRole('combobox', { name: 'Куда' }).waitFor()
    await salary.getByRole('button', { name: 'Компенсация', exact: true }).click()
    assert.equal(await salary.getByRole('combobox', { name: /Куда|Исходный расход/ }).count(), 0)
    assert.equal(await salary.locator('.category-picker').count(), 0)
    await salary.getByText(/хотя бы один исходный расход/).waitFor()
    assert(await importAll.isDisabled())
    const sourceSelect = salary.getByRole('combobox', { name: 'Исходные расходы' })
    await sourceSelect.click()
    await salary.getByRole('listbox', { name: 'Исходные расходы' }).getByRole('option').first().click()
    await sourceSelect.press('Escape')
    assert.match(await salary.locator('.photo-row__category').textContent() ?? '', /Компенсация.*Такси/)
    assert.equal(await confirm.isChecked(), false)
    assert(await importAll.isDisabled())
    await confirm.check()
    await importAll.click()
    await dialog.waitFor({ state: 'hidden' })
    await recognize()
    assert.match(await dialog.textContent() ?? '', /Найдено: 0 · Уже импортировано: 3/)
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
    await page.waitForFunction(() => !document.querySelector('dialog[open]'))
    await page.getByRole('button', { name: 'Счета', exact: true }).click()
    await page.locator('.accounts__balance [aria-label="4 250 ₽"]').waitFor()
    const opening = page.locator('.accounts__opening').filter({ hasText: `${year}-01-01` })
    await opening.getByText('4 650 ₽', { exact: true }).waitFor()
    assert.deepEqual(external, [])
  }
  finally {
    await browser.close()
  }
})
