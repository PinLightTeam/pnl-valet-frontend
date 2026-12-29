import type { Locator, Page } from 'playwright'
import assert from 'node:assert/strict'

export async function checkInputFill(input: Locator, page: Page) {
  await input.focus()
  await page.waitForTimeout(300)
  const focus = await input.evaluate((el) => {
    const { outlineStyle, borderColor, borderWidth } = getComputedStyle(el)

    return { outlineStyle, borderColor, borderWidth }
  })
  assert.equal(focus.outlineStyle, 'none')
  assert.equal(focus.borderWidth, '1px')
  await input.blur()
  await page.waitForTimeout(220)
  assert.notEqual(await input.evaluate(el => getComputedStyle(el).borderColor), focus.borderColor)
  await input.focus()
  await page.waitForTimeout(300)
  const before = await input.boundingBox()
  await page.keyboard.insertText('К')
  const overlay = input.locator('..').locator('.hui-input-typing')
  await overlay.waitFor({ state: 'visible' })
  assert.equal(await overlay.locator('.hui-input-typing__character').textContent(), 'К')
  assert.equal(await input.inputValue(), 'К')
  assert.equal(await input.evaluate(el => (el as HTMLInputElement).selectionStart), 1)
  await page.keyboard.insertText('а')
  await overlay.waitFor({ state: 'visible' })
  assert.equal(await overlay.locator('.hui-input-typing__character').textContent(), 'а')
  assert.equal(await input.inputValue(), 'Ка')
  await overlay.waitFor({ state: 'hidden' })
  const after = await input.boundingBox()
  assert(before && after)
  assert(Math.abs(before.width - after.width) < 1 && Math.abs(before.height - after.height) < 1)
  await input.press('Backspace')
  await input.press('Backspace')
  assert.equal(await input.inputValue(), '')
  assert.equal(await overlay.count(), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.keyboard.insertText('К')
  assert.equal(await overlay.count(), 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await input.fill('Карта')
}

export async function checkNumericInput(input: Locator, page: Page) {
  assert.equal(await input.getAttribute('inputmode'), 'decimal')
  await input.fill('')
  const overlay = input.locator('..').locator('.hui-input-typing')
  const originalColor = await input.evaluate(el => getComputedStyle(el).color)

  for (const [digit, expected] of [['1', '1'], ['2', '12'], ['3', '123'], ['4', '1 234'], ['5', '12 345']] as const) {
    await page.keyboard.insertText(digit)
    await overlay.waitFor({ state: 'visible' })
    assert.equal(await input.inputValue(), expected)
    assert.equal(await overlay.textContent(), expected)
    assert.equal(await overlay.locator('.hui-input-typing__character').textContent(), digit)
    assert.equal(await input.evaluate(el => (el as HTMLInputElement).selectionStart), expected.length)
    const offset = await input.evaluate((el) => {
      const css = getComputedStyle(el)
      const layer = el.parentElement?.querySelector('.hui-input-typing')

      if (!layer)
        return Infinity

      return Number.parseFloat(getComputedStyle(layer).left)
        - Number.parseFloat(css.borderLeftWidth) - Number.parseFloat(css.paddingLeft)
    })
    assert(Math.abs(offset) < 0.5, 'Typing overlay must use the same left inset as native text')
    assert.equal(await input.evaluate(el => getComputedStyle(el).color), originalColor)
    assert.equal(await input.evaluate(el => getComputedStyle(el).webkitTextFillColor), 'rgba(0, 0, 0, 0)')
  }

  await overlay.waitFor({ state: 'hidden' })
  // The animation layer must hand off to already-opaque text, not to a color transition.
  assert.equal(await input.evaluate(el => getComputedStyle(el).webkitTextFillColor), originalColor)
  await input.fill('999999999')
  await input.press('End')
  await page.keyboard.insertText('9')
  assert.equal(await input.inputValue(), '999 999 999')

  for (const character of [',', '9', '9', '9'])
    await page.keyboard.insertText(character)

  assert.equal(await input.inputValue(), '999 999 999,99')
  await input.fill('1000000000')
  assert.equal(await input.inputValue(), '999 999 999,99')
  await input.fill('-1234,56')
  assert.equal(await input.inputValue(), '-1 234,56')
  await input.press('End')
  await page.keyboard.insertText('a')
  await page.keyboard.insertText('7')
  assert.equal(await input.inputValue(), '-1 234,56')
  await input.fill('1e3')
  assert.equal(await input.inputValue(), '-1 234,56')
  await input.fill('20000')
  assert.equal(await input.inputValue(), '20 000')
}
