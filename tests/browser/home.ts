import type { BrowserType, Page } from 'playwright'
import type { ClickButton } from './fixtures'
import assert from 'node:assert/strict'
import process from 'node:process'

async function checkMobileHistory(page: Page) {
  await page.locator('.day').first().waitFor()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const last = await page.locator('.transaction').last().boundingBox()
  const nav = await page.locator('.sidebar').boundingBox()
  assert(last, 'Last transaction must be visible')
  assert(nav, 'Navigation must be visible')
  assert(last.y + last.height <= nav.y, JSON.stringify({ last, nav }))
  await page.evaluate(() => window.scrollTo(0, 0))
  const cta = await page.locator('.home-add').boundingBox()
  assert(cta && cta.y >= 0 && cta.y + cta.height <= nav.y, 'Add-operation button is immediately visible on the overview')
}

async function captureHome(
  page: Page,
  engine: BrowserType,
  theme: string,
  width: number,
  mobile: boolean,
) {
  await page.waitForTimeout(350)

  if (mobile && width === 390) {
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `/tmp/pnl-home-v2-${engine.name()}-${theme}-top.png` })
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  }

  await page.screenshot({ path: `/tmp/pnl-home-v2-${engine.name()}-${theme}-${width}.png`, fullPage: !mobile })
}

async function checkSectionLinks(
  page: Page,
  width: number,
  mobile: boolean,
) {
  const links = page.locator('.section-head a')
  assert.equal(await links.count(), mobile ? 2 : 3)
  assert(await links.evaluateAll(elements => elements.every((link) => {
    const text = [...link.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    const icon = link.querySelector('svg')

    if (!text || !icon)
      return false

    const range = document.createRange()
    range.selectNodeContents(text)
    const label = range.getBoundingClientRect()
    const arrow = icon.getBoundingClientRect()

    return arrow.left >= label.right - 1 && Math.abs(arrow.top + arrow.height / 2 - label.top - label.height / 2) <= 4
  })), `Section links must keep arrows on the same line at ${width}px`)
}

export async function checkHome(
  page: Page,
  button: ClickButton,
  engine: BrowserType,
) {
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
      await checkSectionLinks(
        page,
        width,
        mobile,
      )

      if (mobile)
        await checkMobileHistory(page)

      if (process.env.SHOTS) {
        await captureHome(
          page,
          engine,
          theme,
          width,
          mobile,
        )
      }

      await page.evaluate(() => window.scrollTo(0, 0))
    }
  }
}
