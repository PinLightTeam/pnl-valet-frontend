import type { Locator } from 'playwright'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

async function resizeSamples(button: Locator) {
  return button.evaluate(async (element) => {
    if (!(element instanceof HTMLButtonElement))
      throw new TypeError('Expected a button')

    const dialog = element.closest('dialog')!
    const heights = [dialog.offsetHeight]
    element.click()
    const start = performance.now()
    await new Promise<void>((resolve) => {
      function sample() {
        heights.push(dialog.offsetHeight)

        if (performance.now() - start < 400)
          requestAnimationFrame(sample)
        else
          resolve()
      }

      requestAnimationFrame(sample)
    })

    return heights
  })
}

it.each(browsers)('$name: dialog stack, backdrop, animation and focus', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    await page.goto(inject('browserUrls').primary)
    const trigger = page.getByRole('button', { name: 'Добавить счёт', exact: true })
    const dialogs = page.locator('dialog[open]')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await dialogs.waitFor()
    await page.waitForTimeout(300)
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
    await dialogs.getByLabel('Название').fill('Первый')
    const header = dialogs.locator('.hui-dialog-header')
    await header.click()
    assert.equal(await dialogs.count(), 1)
    const bounds = await header.boundingBox()
    assert(bounds)
    await page.mouse.move(bounds.x + 4, bounds.y + 4)
    await page.mouse.down()
    await page.mouse.move(1, 1)
    await page.mouse.up()
    assert.equal(await dialogs.count(), 1)
    await page.mouse.click(1, 1)
    const warning = page.getByRole('dialog', { name: 'Закрыть без сохранения?' })
    await warning.getByRole('button', { name: 'Продолжить редактирование' }).click()
    await warning.waitFor({ state: 'hidden' })
    assert.equal(await dialogs.getByLabel('Название').inputValue(), 'Первый')

    for (const action of ['escape', 'button', 'backdrop']) {
      await dialogs.getByLabel('Название').press('Escape')
      await warning.waitFor()

      if (action === 'escape') {
        await page.keyboard.down('Escape')
        await page.keyboard.down('Escape')
        await page.keyboard.up('Escape')
      }
      else if (action === 'button') {
        await warning.getByRole('button', { name: 'Закрыть', exact: true }).click()
      }
      else {
        await page.mouse.click(1, 1)
      }

      await warning.waitFor({ state: 'hidden' })
      assert.equal(await dialogs.getByLabel('Название').inputValue(), 'Первый')
    }

    await dialogs.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await warning.getByRole('button', { name: 'Выйти без сохранения' }).click()
    await page.waitForFunction(() => !document.querySelector('dialog[open]'))
    assert.equal(await page.evaluate(() => document.body.style.overflow), '')
    assert(await trigger.evaluate(el => el === document.activeElement))
    await trigger.click()
    await dialogs.getByLabel('Название').fill('Карта')
    await dialogs.getByLabel('Начальный остаток').fill('2000')
    await dialogs.getByRole('button', { name: 'Сохранить' }).click()
    await dialogs.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await page.waitForTimeout(300)
    const expanded = await resizeSamples(dialogs.getByRole('button', { name: 'Вручную', exact: true }))
    assert(expanded.at(-1)! > expanded[0]! + 50, 'Manual form expands the dialog')
    assert(new Set(expanded).size >= 4, 'Height animates over multiple frames')
    await dialogs.getByLabel('Сумма').fill('125')
    const collapsed = await resizeSamples(dialogs.getByRole('button', { name: 'Другой способ', exact: true }))
    assert(collapsed.at(-1)! < collapsed[0]! - 50, 'Dialog shrinks back to the method menu')
    assert(new Set(collapsed).size >= 4, 'Reverse height animates over multiple frames')
    await dialogs.getByRole('button', { name: 'Из файла', exact: true }).click()
    await dialogs.getByText(/UTF-8/).waitFor()
    const csv = dialogs.getByLabel('Выписка')
    const chooser = page.waitForEvent('filechooser')
    await dialogs.getByRole('button', { name: 'Выбрать CSV' }).click()
    await (await chooser).setFiles({
      name: 'sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Дата;Название;Сумма\n01.01.2025;Кафе;-100'),
    })
    await dialogs.getByRole('combobox', { name: 'Формат даты' }).waitFor()
    await csv.dispatchEvent('cancel', { bubbles: true, cancelable: false })
    await dialogs.getByText('sample.csv').waitFor()
    await dialogs.dispatchEvent('cancel', { bubbles: false, cancelable: true })
    await page.waitForTimeout(350)
    assert.equal(await warning.count(), 0)
    assert.equal(await dialogs.count(), 1)
    await dialogs.getByRole('button', { name: 'Другой способ', exact: true }).click()
    await dialogs.getByRole('button', { name: 'Вручную', exact: true }).click()
    assert.equal(await dialogs.getByLabel('Сумма').inputValue(), '125')

    for (const [theme, hoverColor] of [['light', 'rgb(224, 229, 213)'], ['dark', 'rgb(48, 66, 57)']] as const) {
      await page.evaluate(value => document.documentElement.dataset.huiTheme = value, theme)

      for (const name of ['Закрыть', 'Другой способ']) {
        const control = dialogs.getByRole('button', { name, exact: true })
        await control.hover()
        await page.waitForTimeout(220)
        assert.equal(await control.evaluate(el => getComputedStyle(el).backgroundColor), hoverColor)
        assert.equal(await control.evaluate(el => getComputedStyle(el).filter), 'none')
      }
    }

    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
    await page.mouse.click(1, 1)
    await warning.getByRole('button', { name: 'Выйти без сохранения' }).click()
    await page.waitForFunction(() => !document.querySelector('dialog[open]'))
    assert.equal(await page.evaluate(() => document.body.style.overflow), '')
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await dialogs.getByRole('button', { name: 'Вручную', exact: true }).click()
    const amount = dialogs.getByLabel('Сумма')
    await amount.fill('10')
    await amount.fill('')
    await amount.press('Escape')
    await dialogs.waitFor({ state: 'hidden' })
    assert.equal(await warning.count(), 0)
  }
  finally {
    await browser.close()
  }
})
