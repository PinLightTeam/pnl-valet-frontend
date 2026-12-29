import { expect, it, vi } from 'vitest'
import { book } from '../app/components/00.shared/stores'
import { usePhotoImport } from '../app/components/02.features/ledger/PhotoImport/model'
import { pdfDuplicates } from '../app/components/02.features/ledger/PhotoImport/model/operations'
import { readPdf, statement } from '../app/components/02.features/ledger/PhotoImport/model/pdf'
import { fixture } from './ledger-fixture'
import { layout, samplePdf, table } from './pdfFixture'

// Node needs PDF.js's DOM shims and in-process worker.
vi.mock('pdfjs-dist', async () => {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs')

  return { ...pdf, GlobalWorkerOptions: {} }
})

it('reads a binary PDF with progress and stable source ids', async () => {
  const file = new File([samplePdf()], 'test.pdf')
  const progress = vi.fn()
  const first = await readPdf(
    file,
    new AbortController().signal,
    progress,
  )
  expect(first.rows[0]).toMatchObject({
    name: 'Оплата в магазине',
    date: '2024-12-18',
    amount: '1234.56',
    type: 'expense',
    pdf: { time: '14:20', card: '1234' },
  })
  expect(first.totals).toMatchObject({ minus: 123456, debits: 123456, credits: 0 })
  expect(progress).toHaveBeenCalledWith(1, 2)
  expect((await readPdf(
    file,
    new AbortController().signal,
    progress,
  )).rows).toEqual(first.rows)
  const controller = new AbortController()
  await expect(readPdf(
    file,
    controller.signal,
    () => controller.abort(),
  )).rejects.toMatchObject({ name: 'AbortError' })
})

it.each(['', '%PDF-1.4 broken'])('rejects unusable data %s', async (data) => {
  await expect(readPdf(
    new File([data], 'bad.pdf'),
    new AbortController().signal,
    vi.fn(),
  )).rejects.toThrow()
})

it('keeps separate rows and reconciles card amounts before selection', () => {
  const result = statement()
  result.page(layout(table()).reverse(), 1)
  result.page(layout(table('Внутренний перевод на договор', '+12,01 RUB')), 2)
  result.page(layout(table('Перевод денежных средств по номеру', '−10.05 ₽')), 3)
  result.page(layout(table('Пополнение', '+12.34 EUR')), 4)
  result.page(layout([['Пополнения: 12,01 ₽'], ['Расходы: 1 244,61 ₽'], ['Подпись']]), 5)
  expect(result.rows.map(row => row.type)).toEqual(['expense', '', '', ''])
  expect(result.rows[3]?.pdf?.blocked).toBe(true)
  expect(JSON.stringify(result.rows)).not.toContain('000000')
  expect(result.totals).toEqual({
    plus: 1201,
    minus: 124461,
    credits: 1201,
    debits: 124461,
    foreign: 1,
    skipped: 0,
  })
})

it('rejects unknown layouts and handles 130 pages', () => {
  const result = statement()
  result.page(layout(table().slice(3)), 1)
  expect(result.rows).toHaveLength(0)

  for (let i = 1; i <= 130; i++)
    result.page(layout(Array.from({ length: 20 }, () => table()).flat()), i)

  expect(result.rows).toHaveLength(2600)
  expect(result.totals.minus).toBe(2600 * 123456)
})

it('flags ambiguous repeats without dropping identical purchases or different hours', () => {
  const result = statement()

  for (const time of ['14:20', '15:20', '14:20']) {
    result.page(layout(table(
      'Оплата',
      '-10 ₽',
      time,
    )), 1)
  }

  const rows = result.rows.map((row, i) => ({ ...row, id: String(i), selected: true }))
  expect([...pdfDuplicates(rows, 'account')]).toEqual(['2'])
})

it('requires confirmation, preserves historical balance and excludes the same PDF on repeat', async () => {
  const ledger = fixture()
  book.value = ledger
  const editor = usePhotoImport(true)
  editor.begin('a')
  editor.files.value = [new File([samplePdf()], 'test.pdf')]
  await editor.recognize()
  const row = editor.rows.value[0]!
  expect(row.selected).toBe(true)
  expect(row.category).toBe('')
  expect(editor.preview.value.plan?.next.operations[0]?.category).toBe('')
  row.category = '2'
  expect(editor.preview.value.plan?.changes[0]?.after.opening).toBe(20123456)
  expect(editor.canSave.value).toBe(false)
  editor.confirmed.value = true
  expect(editor.canSave.value).toBe(true)
  row.date = '2025-02-01'
  expect(editor.canSave.value).toBe(false)
  expect(editor.preview.value.plan?.changes[0]?.after.opening).toBe(20000000)
  book.value = editor.preview.value.plan!.next
  await editor.recognize()
  expect(editor.duplicates.value).toBe(1)
  expect(editor.rows.value).toHaveLength(0)
  expect(editor.totals.value?.minus).toBe(123456)
})

it('maps a credit to the statement destination and warns on the other transfer leg', () => {
  book.value = fixture()
  const editor = usePhotoImport(true)
  editor.begin('b')
  const result = statement()
  result.page(layout(table('Внутренний перевод', '+1 000 ₽')), 1)
  editor.rows.value = result.rows
  const row = editor.rows.value[0]!
  Object.assign(row, { id: 'test', selected: true, date: '2025-01-01' })
  expect(editor.issue(row)).toMatch(/тип/)
  row.type = 'transfer'
  expect(editor.issue(row)).toMatch(/счёт/)
  row.account = 'a'
  expect(editor.issue(row)).toMatch(/повтор/)
  row.amount = '500'
  expect(editor.preview.value.plan?.next.operations[0]).toMatchObject({ type: 'transfer', account: 'a', to: 'b', amount: 50000 })
  row.type = 'compensation'
  expect(editor.canSave.value).toBe(false)
  expect(editor.issue(row)).not.toBe('')
})

it('streams 129 transaction pages and one summary without merging repeated rows', async () => {
  const progress = vi.fn()
  const result = await readPdf(
    new File([samplePdf(129)], 'stress.pdf'),
    new AbortController().signal,
    progress,
  )
  expect(progress).toHaveBeenCalledTimes(130)
  expect(progress).toHaveBeenLastCalledWith(130, 130)
  expect(new Set(result.rows.map(row => row.id)).size).toBe(129)
  expect(result.totals.minus).toBe(129 * 123456)
  expect(result.totals.debits).toBe(result.totals.minus)
})

it('refuses foreign card currency even if selected and edited', () => {
  const source = statement()
  source.page(layout(table('Оплата', '-10.01 USD')), 1)
  const editor = usePhotoImport(true)
  book.value = fixture()
  editor.begin('a')
  editor.rows.value = source.rows
  const row = editor.rows.value[0]!
  Object.assign(row, { id: 'test', category: '2', selected: true, amount: '100' })
  expect(editor.issue(row)).toMatch(/RUB/)
  expect(editor.canSave.value).toBe(false)
})
