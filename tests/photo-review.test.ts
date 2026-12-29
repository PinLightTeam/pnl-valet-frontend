import { expect, it } from 'vitest'
import { balance } from '../app/components/00.shared/lib'
import { localRepository } from '../app/components/00.shared/services'
import { book } from '../app/components/00.shared/stores'
import { usePhotoImport } from '../app/components/02.features/ledger/PhotoImport/model'
import { cash, fixture } from './ledger-fixture'
import 'fake-indexeddb/auto'

it('reviews a photo draft and commits only the confirmed selection through the editor', async () => {
  const repo = localRepository()
  const initial = await repo.save(fixture(), 0)
  book.value = initial
  const editor = usePhotoImport()
  editor.begin(cash.id)
  editor.sources.value = [{
    name: 'synthetic.png',
    hash: 'synthetic',
    text: '18.12.2024\nSteam -1500 ₽\nНеизвестно -400 ₽',
  }]
  editor.reparse()
  expect(await editor.commit()).toBe(false)
  editor.keepReady()
  expect(editor.rows.value).toHaveLength(2)
  expect(editor.selected.value).toHaveLength(1)
  expect(editor.preview.value.plan?.changes[0]?.after.opening).toBe(cash.opening! + 150000)
  expect(await editor.commit()).toBe(false)
  const row = editor.selected.value[0]!

  for (const change of [{ date: '2024-12-17' }, { amount: '1200' }, { account: 'b' }, { account: 'a' }, { selected: false }]) {
    editor.confirmed.value = true
    Object.assign(row, change)
    expect(editor.confirmed.value).toBe(false)
  }

  expect(await repo.load()).toEqual(initial)
  row.selected = true
  editor.confirmed.value = true
  expect(await editor.commit()).toBe(true)
  const saved = await repo.load()
  expect(saved.operations).toHaveLength(initial.operations.length + 1)
  expect(saved.accounts[0]).toMatchObject({ date: row.date, opening: cash.opening! + 120000 })
  expect(saved.revision).toBe(initial.revision + 1)
})

it('uses the sole caption of an incoming transfer as destination and asks for its source', () => {
  const ledger = fixture()
  ledger.accounts = [{ ...cash, name: 'Cash' }, { ...cash, id: 'b', name: 'Black' }]
  book.value = ledger
  const editor = usePhotoImport()
  editor.begin(cash.id)
  editor.sources.value = [{
    name: 'incoming.png',
    hash: 'incoming',
    text: '01.01.2025\nМежду своими счетами +400 ₽\nПереводы Black',
  }]
  editor.reparse()
  const row = editor.rows.value[0]!
  expect(row).toMatchObject({ account: '', to: 'b', selected: false })
  row.selected = true
  expect(editor.canSave.value).toBe(false)
  row.account = cash.id
  expect(editor.canSave.value).toBe(true)
})

it('previews a changed opening separately from the current balance before committing', () => {
  book.value = fixture()
  const editor = usePhotoImport()
  editor.begin(cash.id)
  editor.sources.value = [{
    name: 'preview.png',
    hash: 'preview',
    text: '18.12.2024\nSteam -1500 ₽\n02.01.2025\nSteam -250 ₽\nКофе -10 ₽',
  }]
  editor.reparse()
  expect(editor.hasIssues.value).toBe(true)
  editor.keepReady()
  expect(editor.hasIssues.value).toBe(false)
  const before = balance(book.value, cash)!
  const mixed = editor.preview.value.plan!
  const after = mixed.changes[0]!.after
  expect(after.date).toBe('2024-12-18')
  expect(after.opening).toBe(cash.opening! + 150000)
  expect(balance(mixed.next, after)).toBe(before - 25000)
  editor.rows.value[1]!.selected = false
  const history = editor.preview.value.plan!
  expect(balance(history.next, history.changes[0]!.after)).toBe(before)
  expect(editor.canSave.value).toBe(false)
})

it('keeps recovered rows unchecked after applying a missing date', () => {
  book.value = fixture()
  const editor = usePhotoImport()
  editor.begin(cash.id)
  editor.sources.value = [{
    name: 'small.jpg',
    hash: 'small',
    index: 0,
    text: 'Steam -125 ₽',
    recovered: true,
    uncertain: true,
  }]
  editor.reparse()
  editor.missingDate.value = '2025-01-02'
  editor.applyDate()
  expect(editor.rows.value[0]).toMatchObject({ sourceIndex: 0, date: '2025-01-02', selected: false })
})
