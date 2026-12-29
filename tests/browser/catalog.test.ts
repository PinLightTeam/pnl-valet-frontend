import type { Locator, Page } from 'playwright'
import type { Ledger, Operation } from '../../app/components/00.shared/lib'
import type { ClickButton } from './fixtures'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { inject, it } from 'vitest'
import { browsers, launchBrowser } from './fixtures'

async function checkTransfer(
  page: Page,
  dialog: Locator,
  click: ClickButton,
  row: (name: string) => Locator,
) {
  async function backup(): Promise<Ledger> {
    const download = page.waitForEvent('download')
    await click('Скачать копию', page)
    const chunks: Buffer[] = []

    for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)

    return JSON.parse(Buffer.concat(chunks).toString())
  }
  async function restore(data: Ledger) {
    await page.locator('.backup input').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) })
    await click('Заменить данные', dialog)
    await dialog.waitFor({ state: 'hidden' })
  }
  const s = await backup()
  const date = '2025-01-01'
  s.accounts.push({
    id: 'a',
    name: 'Банк',
    kind: 'cash',
    opening: 10000,
    date,
    limit: 0,
    archived: false,
  })
  const expense: Operation = {
    id: 'x',
    name: 'Обед',
    type: 'expense',
    amount: 500,
    date,
    account: 'a',
    to: '',
    category: '2',
    refund: '',
  }
  s.operations.push(expense, {
    ...expense,
    type: 'refund',
    id: 'r',
    amount: 100,
    refund: 'x',
  })
  await restore(s)
  await row('Питание').click()
  await click('Изменить группу')
  await click('Удалить', dialog)
  await dialog.getByText(/Операций: 2/).waitFor()
  assert(await dialog.getByRole('button', { name: 'Перенести и удалить' }).isDisabled())
  await dialog.getByRole('combobox').click()

  for (const name of ['Питание', 'Зарплата'])
    assert.equal(await page.getByRole('option', { name, exact: true }).count(), 0)

  const target = s.categories.find(c => !c.parent && c.type === 'expense' && c.id !== '0')
  assert(target, 'Expected an active expense category')
  await page.getByRole('option', { name: target.name, exact: true }).click()
  await click('Перенести и удалить', dialog)
  await dialog.waitFor({ state: 'hidden' })
  const saved = await backup()
  assert.deepEqual(saved.operations, s.operations.map(o => ({ ...o, category: target.id })))
  assert.deepEqual(saved.accounts, s.accounts)
  await restore(saved)

  for (let i = 0; i < 2; i++) {
    await page.reload()
    await page.locator('.catalog').waitFor()
    const current = await backup()
    assert.deepEqual(current.operations, saved.operations)
    assert(!current.categories.some(c => ['0', '1', '2', '3'].includes(c.id) || ['0', '3'].includes(c.parent)))
  }

  await click('Счета', page)
  await page.getByText('96 ₽', { exact: true }).first().waitFor()
}

it.each(browsers)('$name: category settings, deletion and reassignment', async ({ engine }) => {
  const browser = await launchBrowser(engine)

  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    await page.goto(inject('browserUrls').primary)
    const card = page.locator('.catalog')
    const dialog = page.locator('dialog[open]')
    const click = (name: string, scope: Locator | Page = card) => scope.getByRole('button', { name, exact: true }).click()
    await click('Настройки', page)
    const detail = card.locator('.catalog__detail')
    const row = (name: string) => card.locator('.catalog__master button').filter({ hasText: name })
    async function check(
      width: number,
      theme: string,
      view: string,
    ) {
      await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await page.waitForTimeout(350)
      assert(await card.evaluate(el => document.documentElement.scrollWidth <= innerWidth
        && [el, ...el.querySelectorAll('.catalog__list, .catalog__body')].every(node => node.scrollWidth <= node.clientWidth)))

      if (process.env.SHOTS)
        await page.screenshot({ path: `/tmp/pnl-catalog-${engine.name()}-${theme}-${width}-${view}.png` })
    }
    async function checkLayouts() {
      for (const theme of ['Светлая', 'Тёмная']) {
        await page.getByRole('combobox', { name: 'Тема' }).click()
        await page.getByRole('option', { name: theme }).click()

        for (const width of [1440, 390, 320]) {
          await page.setViewportSize({ width, height: 800 })

          if (await card.locator('.catalog__back').isVisible())
            await click('Назад')

          await check(
            width,
            theme,
            'list',
          )
          const before = await card.boundingBox()
          const scroll = await page.evaluate(() => window.scrollY)
          await row('Транспорт').click()
          await detail.getByText('Транспорт', { exact: true }).waitFor()

          if (width === 1440)
            assert.equal(await page.evaluate(() => window.scrollY), scroll)

          await check(
            width,
            theme,
            'detail',
          )
          assert.deepEqual(await card.boundingBox(), before)
          await click('Изменить группу')
          await click('Удалить', dialog)
          await dialog.getByText(/Метро/).waitFor()
          await page.waitForTimeout(300)
          assert(await dialog.evaluate(el => [el, el.querySelector('.catalog-removal')].every(n => n !== null && n.scrollWidth <= n.clientWidth)))
          await click('Отмена', dialog)
          await click('Закрыть', dialog)

          if (width < 600)
            await click('Назад')

          await row('Питание').click()

          if (width < 600)
            await click('Назад')
        }
      }
    }
    await checkLayouts()
    const search = card.getByRole('searchbox')
    await search.fill('ПРЕМИЯ')
    await row('Зарплата').click()
    await detail.getByText('Премия').waitFor()
    await click('Назад')
    await search.fill('zzz404')
    await card.getByText(/Ничего не найдено/).waitFor()
    await search.fill('')
    await click('Доходы')
    await row('Зарплата').waitFor()
    await click('Добавить категорию')
    async function save(name: string) {
      await dialog.getByLabel('Название').fill(name)
      await click('Сохранить', dialog)
      await dialog.waitFor({ state: 'hidden' })
      await detail.getByText(name, { exact: true }).waitFor()
    }
    await page.mouse.click(2, 2)
    await dialog.waitFor({ state: 'hidden' })
    await click('Добавить категорию')
    await save('Тест')
    await click('Добавить подкатегорию')
    assert.match(await dialog.getByRole('combobox', { name: 'Родительская категория' }).textContent() ?? '', /Тест/)
    await save('Дочка')
    await click('Дочка')
    await save('Новая')
    await click('Изменить группу')
    await save('Группа')

    for (const name of ['В архив', 'Вернуть']) {
      await click('Изменить группу')
      await click(name, dialog)
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(await detail.getByText('Архив').isVisible(), name === 'В архив')
    }

    async function erase(target: string, confirm = 'Удалить навсегда') {
      await click(target)
      await click('Удалить', dialog)
      await click(confirm, dialog)
      await dialog.waitFor({ state: 'hidden' })
    }
    await erase('Новая')
    await erase('Изменить группу')
    assert.equal(await row('Группа').count(), 0)
    await click('Расходы')
    await row('Питание').click()
    await erase('Продукты')
    await click('Назад')
    await row('Транспорт').click()
    await erase('Изменить группу', 'Удалить всю группу')
    await checkTransfer(
      page,
      dialog,
      click,
      row,
    )
    assert.equal(await row('Группа').count(), 0)
  }
  finally {
    await browser.close()
  }
})
