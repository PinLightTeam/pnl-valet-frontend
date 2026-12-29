import assert from 'node:assert/strict'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.each(browsers)('$name: select pointer and keyboard navigation', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    page.setDefaultTimeout(5000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(inject('browserUrls').primary)
    await page.getByRole('button', { name: 'Настройки', exact: true }).click()

    const trigger = page.getByRole('combobox', { name: 'Тема' })
    const menu = page.getByRole('listbox', { name: 'Тема' })
    const option = (name: string) => menu.getByRole('option', { name, exact: true })
    await trigger.focus()
    await trigger.press('ArrowDown')
    await menu.waitFor()
    assert.equal(await trigger.getAttribute('aria-controls'), await menu.getAttribute('id'))
    await trigger.press('Home')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await option('Тёмная').getAttribute('id'))
    await trigger.press('Enter')
    await menu.waitFor({ state: 'hidden' })
    await page.locator('html[data-hui-theme="dark"]').waitFor()
    assert(await trigger.evaluate(el => el === document.activeElement))

    await trigger.press('ArrowDown')
    await trigger.press('End')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await option('Системная').getAttribute('id'))
    await trigger.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    assert(await trigger.evaluate(el => el === document.activeElement))
    assert.match(await trigger.textContent() ?? '', /Тёмная/)

    await trigger.click()
    await trigger.dispatchEvent('keydown', { key: 'с' })
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await option('Светлая').getAttribute('id'))
    await trigger.press('Enter')
    await page.locator('html[data-hui-theme="light"]').waitFor()
    await menu.waitFor({ state: 'hidden' })

    await page.setViewportSize({ width: 1440, height: 800 })
    await trigger.click()
    await option('Системная').click()
    await menu.waitFor({ state: 'hidden' })
    await trigger.getByText('Системная', { exact: true }).waitFor()
    assert.match(await trigger.textContent() ?? '', /Системная/)
    await trigger.click()
    await trigger.press('Tab')
    await menu.waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
  }
  finally {
    await browser.close()
  }
})
