import type { Page } from 'playwright'
import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

async function viewport(
  page: Page,
  height: number,
  top = 0,
) {
  await page.evaluate(({ height, top }) => {
    const vv = window.visualViewport!

    Object.defineProperties(vv, {
      height: { configurable: true, get: () => height },
      offsetTop: { configurable: true, get: () => top },
    })
    vv.dispatchEvent(new Event('resize'))
    vv.dispatchEvent(new Event('scroll'))
  }, { height, top })
}

it.each(browsers)('$name: mobile keyboard keeps the page stable and fits the dialog', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 3, hasTouch: true })
    await page.goto(inject('browserUrls').primary)
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).waitFor()
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--hui-safe-top', '59px')
      document.documentElement.style.setProperty('--hui-safe-bottom', '34px')
    })
    const initialHeight = await page.locator('.shell').evaluate(el => el.getBoundingClientRect().height)
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    const modal = page.locator('dialog[open]')
    await modal.getByLabel('Название').fill('Карта')

    // A real keyboard changes the visual viewport independently of the layout viewport.
    // Simulate multiple animation frames, including Safari's viewport panning.
    for (const height of [815, 760, 695, 500]) {
      await viewport(
        page,
        height,
        0,
      )
      await page.waitForTimeout(60)
    }

    await page.locator('html[data-hui-keyboard="true"]').waitFor({ state: 'attached' })
    await viewport(
      page,
      420,
      70,
    )
    await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--hui-visible-top') === '70px')
    const layout = await page.evaluate(() => {
      const rect = document.querySelector('dialog[open]')!.getBoundingClientRect()

      return {
        height: document.querySelector('.shell')!.getBoundingClientRect().height,
        top: rect.top,
        bottom: rect.bottom,
        nav: getComputedStyle(document.querySelector('.sidebar')!).visibility,
        frozen: document.body.style.position,
      }
    })
    assert(Math.abs(layout.height - initialHeight) <= 1, JSON.stringify(layout))
    assert(layout.top >= 70 && layout.bottom <= 490, JSON.stringify(layout))
    assert.equal(layout.nav, 'hidden')
    assert.equal(layout.frozen, 'fixed')
    await modal.getByLabel('Начальный остаток').fill('2000')
    await viewport(page, 844)
    await page.locator('html:not([data-hui-keyboard])').waitFor({ state: 'attached' })
    await modal.getByRole('button', { name: 'Сохранить' }).click()
    await modal.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('body').evaluate(el => el.style.position), '')
    assert.equal(await page.locator('.sidebar').evaluate(el => getComputedStyle(el).visibility), 'visible')

    await page.getByRole('button', { name: 'Операции', exact: true }).click()
    await page.getByRole('heading', { name: 'Операции', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Фильтры', exact: true }).click()
    await page.locator('.category-picker .hui-select').click()
    const categorySearch = page.getByRole('searchbox', { name: 'Поиск категорий' })
    await categorySearch.fill('Транспорт')
    await viewport(
      page,
      360,
      110,
    )
    await page.locator('html[data-hui-keyboard="true"]').waitFor({ state: 'attached' })
    const menu = page.locator('.category-menu:popover-open')
    const bounds = await menu.boundingBox()
    assert(bounds && bounds.y >= 110 && bounds.y + bounds.height <= 470, JSON.stringify(bounds))
    await viewport(page, 844)
    await page.locator('html:not([data-hui-keyboard])').waitFor({ state: 'attached' })
    await menu.getByRole('button', { name: 'Закрыть выбор' }).click()
    await menu.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.sidebar').evaluate(el => getComputedStyle(el).visibility), 'visible')
  }
  finally {
    await browser.close()
  }
})
