import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: navigation indicator follows taps and dragging', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.goto(inject('browserUrls').primary)
    const nav = page.locator('.hui-navbar__main')
    const indicator = nav.locator('.hui-navbar__indicator')
    const home = nav.getByRole('button', { name: 'Обзор', exact: true })
    const accounts = nav.getByRole('button', { name: 'Счета', exact: true })
    await home.waitFor()
    const start = await home.boundingBox()
    const target = await accounts.boundingBox()
    assert(start && target)
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      target.x + target.width / 2,
      target.y + target.height / 2,
      { steps: 8 },
    )
    assert.equal(await nav.evaluate(el => el.classList.contains('is-dragging')), true)
    const moving = await indicator.boundingBox()
    assert(moving && Math.abs(moving.x + moving.width / 2 - (target.x + target.width / 2)) < 4)
    await page.mouse.up()
    await page.getByRole('heading', { name: 'Счета', exact: true }).waitFor()
    assert.equal(await accounts.getAttribute('aria-current'), 'page')
    await page.waitForTimeout(450)
    assert.equal(await nav.evaluate(el => el.classList.contains('is-dragging')), false)
    await nav.getByRole('button', { name: 'Операции', exact: true }).click()
    await page.getByRole('heading', { name: 'Операции', exact: true }).waitFor()
    await page.waitForTimeout(450)
    assert.equal(await nav.getByRole('button', { name: 'Операции', exact: true }).getAttribute('aria-current'), 'page')
    assert.equal(await indicator.evaluate(el => getComputedStyle(el).borderTopWidth), '2px')
    assert.equal(await indicator.evaluate(el => getComputedStyle(el).borderRadius), '0px')
    assert.equal(await page.locator('.hui-navbar').evaluate(el => getComputedStyle(el).borderRadius), '0px')
    await page.setViewportSize({ width: 320, height: 800 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal(await indicator.evaluate(el => getComputedStyle(el).display), 'none')
    await home.click()
    await page.getByRole('heading', { name: 'Обзор', exact: true }).waitFor()
  }
  finally {
    await browser.close()
  }
})
