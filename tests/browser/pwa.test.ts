import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: installed app metadata, mobile safe areas and SPA navigation', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 3, hasTouch: true })
    const base = inject('browserUrls').primary
    const paths = ['', 'accounts/', 'operations/', 'plan/', 'analytics/', 'settings/']

    for (const path of paths) {
      const response = await page.request.get(new URL(path, base).href)
      assert(response.ok())
      const html = await response.text()
      assert.match(html, /name="viewport" content="[^"]*viewport-fit=cover/)
      assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/)
      assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/)
      assert.equal(
        html.match(/rel="manifest"/g)?.length,
        1,
        path,
      )
      assert.match(html, /rel="manifest" href="\/manifest.webmanifest"/)
      assert.match(html, /rel="apple-touch-icon" href="\/apple-touch-icon.png"/)
    }

    const manifest = await page.request.get(new URL('manifest.webmanifest', base).href)
    const data = await manifest.json()
    assert.equal(data.id, '/')
    assert.equal(data.scope, '/')
    assert.equal(data.start_url, '/')
    assert.equal(data.display, 'standalone')

    for (const { src, sizes } of data.icons as { src: string, sizes: string }[]) {
      const icon = await page.request.get(new URL(src, base).href)
      assert(icon.ok())
      assert.equal(icon.headers()['content-type'], 'image/png')
      const buffer = await icon.body()
      assert.equal(buffer.subarray(1, 4).toString(), 'PNG')
      assert.equal(`${buffer.readUInt32BE(16)}x${buffer.readUInt32BE(20)}`, sizes)
    }

    await page.goto(base)
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).waitFor()
    assert.equal(await page.locator('link[rel="manifest"]').count(), 1)
    assert.equal(await page.locator('meta[name="viewport"]').count(), 1)
    // Mock a notched portrait viewport: desktop Playwright cannot expose a real iPhone's insets.
    await page.evaluate(() => {
      const root = document.documentElement
      root.dataset.pwaDocument = 'same-document'
      root.style.setProperty('--hui-safe-top', '59px')
      root.style.setProperty('--hui-safe-bottom', '34px')
    })
    await page.getByRole('button', { name: 'Добавить счёт', exact: true }).click()
    const modal = page.locator('dialog[open]')
    await modal.getByLabel('Название').fill('Карта')
    assert(Number.parseFloat(await modal.getByLabel('Название').evaluate(el => getComputedStyle(el).fontSize)) >= 16)
    await modal.getByLabel('Начальный остаток').fill('2000')
    await modal.getByRole('button', { name: 'Сохранить' }).click()
    await modal.waitFor({ state: 'hidden' })
    await page.locator('.home-add').waitFor()
    const layout = await page.evaluate(() => {
      const topbar = document.querySelector('.topbar')!.getBoundingClientRect()
      const actions = document.querySelector('.top-actions')!.getBoundingClientRect()
      const nav = document.querySelector('.sidebar')!.getBoundingClientRect()
      const cta = document.querySelector('.home-add')!.getBoundingClientRect()

      return {
        top: topbar.top,
        actionsTop: actions.top,
        navBottom: innerHeight - nav.bottom,
        ctaGap: nav.top - cta.bottom,
        ctaTop: cta.top,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    assert(Math.abs(layout.top) < 1)
    assert(layout.actionsTop >= 59 && layout.actionsTop <= 72, JSON.stringify(layout))
    assert(Math.abs(layout.navBottom - 42) <= 1, JSON.stringify(layout))
    assert(layout.ctaGap >= 12 && layout.ctaTop >= 59, JSON.stringify(layout))
    assert(layout.overflow <= 0)

    for (const name of ['Операции', 'Счета', 'Мой план', 'Аналитика', 'Настройки', 'Обзор']) {
      await page.getByRole('button', { name, exact: true }).click()
      await page.getByRole('heading', { name, exact: true }).waitFor()
      assert.equal(await page.locator('html').getAttribute('data-pwa-document'), 'same-document')
      assert.equal(new URL(page.url()).origin, new URL(base).origin)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.equal(await page.locator('link[rel="manifest"]').count(), 1)
    }

    await page.getByRole('button', { name: 'Настройки', exact: true }).click()
    await page.getByRole('combobox', { name: 'Тема' }).click()
    await page.getByRole('option', { name: 'Светлая' }).click()
    await page.locator('html[data-hui-theme="light"]').waitFor()
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#f7f6ee')
    await page.getByRole('combobox', { name: 'Тема' }).click()
    await page.getByRole('option', { name: 'Тёмная' }).click()
    await page.locator('html[data-hui-theme="dark"]').waitFor()
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#101a17')
    const toggle = page.getByRole('button', { name: 'Переключить тему', exact: true })

    for (const theme of ['light', 'system', 'dark']) {
      await toggle.click()
      await page.locator(`html[data-hui-theme="${theme}"]`).waitFor()
      assert.equal(await toggle.getAttribute('data-theme-mode'), theme)

      if (theme === 'system') {
        await page.emulateMedia({ colorScheme: 'light' })
        await page.waitForFunction(() => document.querySelector('meta[name="theme-color"]')?.getAttribute('content') === '#f7f6ee')
        await page.emulateMedia({ colorScheme: 'dark' })
        await page.waitForFunction(() => document.querySelector('meta[name="theme-color"]')?.getAttribute('content') === '#101a17')
      }
    }

    assert.equal(browser.contexts()[0]?.pages().length, 1)
  }
  finally {
    await browser.close()
  }
})
