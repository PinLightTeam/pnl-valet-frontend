import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: operations and quick entry use the compact layout', async ({ engine, name }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(inject('browserUrls').primary)
    const modal = page.locator('dialog[open]')
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    await modal.getByLabel('Название').fill('Основной счёт')
    await modal.getByLabel('Начальный остаток').fill('25000')
    await modal.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await modal.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Операции', exact: true }).click()
    await page.getByRole('heading', { name: 'Операции', exact: true }).waitFor()
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await modal.getByRole('button', { name: 'Вручную', exact: true }).click()
    await modal.getByLabel('Сумма').fill('857')
    await modal.locator('.shortcuts').getByRole('button', { name: 'Транспорт' }).click()
    await modal.locator('summary').click()
    await modal.getByLabel('Название').fill('Такси')
    await modal.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await modal.waitFor({ state: 'hidden' })
    await page.getByText('Найдено · 1', { exact: true }).waitFor()
    const row = page.locator('.transaction')
    assert.match(await row.textContent() ?? '', /Такси/)
    assert.match(await row.textContent() ?? '', /857/)
    const indicator = page.locator('.ledger .hui-segment-controls__indicator')
    assert.equal(await indicator.evaluate(el => getComputedStyle(el).boxShadow), 'none')
    assert.equal(await indicator.evaluate(el => getComputedStyle(el).borderBottomWidth), '2px')
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hui-accent').trim()), '#dce5a6')

    // Capture a real UI using only synthetic local data.
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: `/tmp/pnl-ledger-${name}-${width}-dark.png` })
      await page.getByRole('button', { name: '+ Операция', exact: true }).click()
      await modal.getByRole('button', { name: 'Вручную', exact: true }).waitFor()
      await page.waitForTimeout(350)

      if (width === 390)
        await page.screenshot({ path: `/tmp/pnl-methods-${name}-390-dark.png` })

      await modal.getByRole('button', { name: 'Вручную', exact: true }).click()
      await page.waitForTimeout(350)
      const amount = modal.getByLabel('Сумма')
      assert.equal(await amount.evaluate(el => getComputedStyle(el).borderRadius), '0px')
      assert(await amount.evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize) >= 26))
      assert(await modal.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      assert.equal(await modal.evaluate(el => getComputedStyle(el).borderRadius), '0px')
      const tabs = modal.getByRole('group', { name: 'Тип операции' })
      const tabHeights = await tabs.locator('button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().height))
      assert(tabHeights.every(height => height <= 42), JSON.stringify(tabHeights))
      await page.screenshot({ path: `/tmp/pnl-entry-${name}-${width}-dark.png` })
      await modal.getByRole('button', { name: 'Закрыть', exact: true }).click()
      await modal.waitFor({ state: 'hidden' })
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Переключить тему', exact: true }).click()
    await page.locator('html[data-hui-theme="light"]').waitFor()
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hui-accent').trim()), '#203e34')
    await page.waitForTimeout(350)
    await page.screenshot({ path: `/tmp/pnl-ledger-${name}-390-light.png` })
    await page.getByRole('button', { name: '+ Операция', exact: true }).click()
    await modal.getByRole('button', { name: 'Вручную', exact: true }).click()
    await page.waitForTimeout(350)
    await page.screenshot({ path: `/tmp/pnl-entry-${name}-390-light.png` })
    await modal.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await modal.waitFor({ state: 'hidden' })

    const pages = [
      ['Счета', 'accounts'],
      ['Мой план', 'plan'],
      ['Аналитика', 'analytics'],
      ['Настройки', 'settings'],
    ] as const

    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })

      for (const [label, slug] of pages) {
        await page.getByRole('button', { name: label, exact: true }).click()
        await page.getByRole('heading', { name: label, exact: true }).waitFor()
        await page.waitForTimeout(220)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label} at ${width}px`)

        if (width !== 320)
          await page.screenshot({ path: `/tmp/pnl-journal-${name}-${slug}-${width}-light.png`, fullPage: width === 1440 })
      }
    }
  }
  finally {
    await browser.close()
  }
})
