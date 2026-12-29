import type { Locator, Page } from 'playwright'
import assert from 'node:assert/strict'

export async function checkGoalValidation(page: Page) {
  const form = page.locator('dialog[open]')
  const button = (scope: Page | Locator, name: string) => scope.getByRole('button', { name, exact: true })
  await page.getByRole('button', { name: /Тестовая цель/ }).click()
  assert(await button(form, 'Отложить').isDisabled())
  assert(await button(form, 'Освободить').isDisabled())
  await form.getByLabel('Сумма').fill('0')
  assert(await button(form, 'Отложить').isDisabled())
  await form.getByLabel('Сумма').fill('90000')
  await button(form, 'Отложить').click()
  await form.getByRole('alert').filter({ hasText: 'Недостаточно свободных средств' }).waitFor()
  assert.equal(await page.locator('.page-view [role=alert]').count(), 0)
  await button(form, 'Закрыть').click()
  await button(page.getByRole('dialog', { name: 'Закрыть без сохранения?' }), 'Выйти без сохранения').click()
  await page.waitForFunction(() => !document.querySelector('dialog[open]'))
  await button(page, 'Обзор').click()
  assert.equal(await page.locator('.page-view [role=alert]').count(), 0)
  await button(page, 'Мой план').click()
  await page.getByRole('button', { name: /Тестовая цель/ }).click()
  assert.equal(await form.getByRole('alert').count(), 0)
  await button(form, 'Закрыть').click()
  await form.waitFor({ state: 'hidden' })
}
