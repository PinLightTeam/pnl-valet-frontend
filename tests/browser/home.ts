import type { BrowserType, Page } from 'playwright'
import type { ClickButton } from './fixtures'
import assert from 'node:assert/strict'
import process from 'node:process'

export async function checkHome(page: Page, button: ClickButton, engine: BrowserType) {
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') {
      await page.setViewportSize({ width: 1440, height: 800 })
      await button('Переключить тему')
    }
    await page.locator(`html[data-hui-theme="${theme}"]`).waitFor()
    for (const width of [1440, 561, 560, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const mobile = width <= 560
      await page.locator(mobile ? '.home-add' : '.overview-month').waitFor()
      assert.equal(await page.locator('.transaction').count(), 5)
      assert.equal(await page.locator('.overview-plan').count(), Number(!mobile))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (mobile) {
        await page.locator('.day').first().waitFor()
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        const last = await page.locator('.transaction').last().boundingBox()
        const cta = await page.locator('.home-add').boundingBox()
        assert(last, 'Last transaction must be visible')
        assert(cta, 'Add-operation button must be visible')
        assert(last.y + last.height <= cta.y, JSON.stringify({ last, cta }))
      }
      if (process.env.SHOTS) {
        await page.waitForTimeout(350)
        if (mobile && width === 390) {
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({ path: `/tmp/pnl-home-v2-${engine.name()}-${theme}-top.png` })
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        }
        await page.screenshot({ path: `/tmp/pnl-home-v2-${engine.name()}-${theme}-${width}.png`, fullPage: !mobile })
      }
      await page.evaluate(() => window.scrollTo(0, 0))
    }
  }
}
