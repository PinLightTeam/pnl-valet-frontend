import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: money animation, amount updates, and privacy', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    await page.goto(inject('browserUrls').primary)
    const modal = page.locator('dialog[open]')
    const balance = page.locator('.home-total .hui-money')
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    await modal.getByLabel('Название').fill('Карта')
    await modal.getByLabel('Начальный остаток').fill('2000')
    await modal.getByRole('button', { name: 'Сохранить' }).click()
    await modal.waitFor({ state: 'hidden' })
    await balance.getByText('2 000 ₽', { exact: true }).waitFor()
    await page.reload()
    await page.locator('.home-total .hui-money[data-moving="true"]').waitFor()
    const initial = await balance.boundingBox()
    await balance.getByText('2 000 ₽', { exact: true }).waitFor()
    const final = await balance.boundingBox()
    assert(initial && final && Math.abs(initial.width - final.width) < 1)
    const card = page.locator('.home-cards strong')
    assert.equal(await card.evaluate(el => getComputedStyle(el).fontSize), await card.locator('.hui-money').evaluate(el => getComputedStyle(el).fontSize))
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await modal.getByRole('button', { name: 'Вручную', exact: true }).click()
    await modal.getByLabel('Сумма').fill('100')
    await modal.locator('.category-picker > button').click()
    const picker = page.locator('.category-menu:popover-open')
    await picker.getByRole('button', { name: 'Питание', exact: true }).click()
    await picker.getByRole('button', { name: 'Без подкатегории', exact: true }).click()
    await modal.getByRole('button', { name: 'Сохранить' }).click()
    await modal.waitFor({ state: 'hidden' })
    await page.locator('.home-total .hui-money[data-moving="true"]').waitFor()
    await balance.getByText('1 900 ₽', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Скрыть суммы' }).click()
    assert.equal(await balance.textContent(), '••••••')
    assert.equal(await balance.getAttribute('data-reserve'), '••••••')
    assert.equal(await balance.getAttribute('aria-label'), '••••••')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Показать суммы' }).click()
    assert.equal(await balance.getAttribute('data-moving'), 'false')
    assert.equal(await balance.textContent(), '1 900 ₽')
  }
  finally {
    await browser.close()
  }
})
