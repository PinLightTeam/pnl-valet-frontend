import assert from 'node:assert/strict'
import process from 'node:process'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

it.skipIf(Boolean(process.env.VALET_URL)).each(browsers)('$name: guest account is optional and stays separate from local data', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage()
    const origin = new URL(inject('browserUrls').primary).origin
    let calls = 0
    page.on('request', (request) => {
      if (new URL(request.url()).pathname !== '/api/accounts')
        return

      calls++
      assert.equal(request.method(), 'GET')
      assert.equal(request.postData(), null)
      assert.equal(new URL(request.url()).origin, origin)
    })
    await page.goto(new URL('/settings', origin).href)
    const card = page.locator('.account-sync')
    await card.getByText('Локальный режим').waitFor()
    assert.equal(calls, 0)
    await card.getByRole('button', { name: 'Подключить аккаунт' }).click()
    await card.getByText('Гостевой аккаунт', { exact: true }).or(card.getByRole('alert')).waitFor()
    assert.equal(
      await card.getByRole('alert').count(),
      0,
      await card.textContent() ?? undefined,
    )
    await card.getByText('Подключение подтверждено. Счетов на сервере: 1.').waitFor()
    assert.equal(calls, 2)
    await page.reload()
    await card.getByText('Требуется проверка').waitFor()
    assert.equal(calls, 2)
    await card.getByRole('button', { name: 'Проверить аккаунт' }).click()
    await card.getByText('Гостевой аккаунт', { exact: true }).or(card.getByRole('alert')).waitFor()
    assert.equal(
      await card.getByRole('alert').count(),
      0,
      await card.textContent() ?? undefined,
    )
    assert.equal(calls, 4)
    await page.setViewportSize({ width: 320, height: 800 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await card.getByRole('button', { name: 'Отключить' }).click()
    await card.getByText('Локальный режим').waitFor()
    assert.equal(calls, 4)
  }
  finally {
    await browser.close()
  }
})
