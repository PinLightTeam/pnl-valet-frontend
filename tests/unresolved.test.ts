import type { Operation } from '../app/components/00.shared/lib'
import type { PhotoDraft } from '../app/components/02.features/ledger/PhotoImport/model/types'
import { expect, it } from 'vitest'
import { balance, periodReport, validate } from '../app/components/00.shared/lib'
import { hasCounterpart, prepareImport } from '../app/components/00.shared/lib/import'
import { possibleDuplicate, toOperation } from '../app/components/02.features/ledger/PhotoImport/model/operations'
import { classifier } from '../app/components/02.features/ledger/PhotoImport/model/rules'
import { fixture } from './ledger-fixture'

function row(
  type: PhotoDraft['type'],
  signed: number,
  id: string,
): PhotoDraft {
  return {
    id,
    date: '2025-01-02',
    name: type === 'expense' ? 'Оплата в магазине' : 'Перевод',
    amount: String(Math.abs(signed) / 100),
    type,
    category: '',
    categoryHint: '',
    account: '',
    accountHint: '',
    to: '',
    toHint: '',
    incomingTransfer: signed > 0,
    selected: false,
    allowDuplicate: false,
    pdf: {
      page: 1,
      time: '15:42',
      card: '1234',
      currency: '₽',
      blocked: false,
      key: id,
      kind: type,
    },
  }
}

it('imports ordinary debits and credits without categories, and records uncertain transfers as balance-only movements', () => {
  const ledger = fixture()
  const rows = [row(
    'expense',
    -300,
    'a1',
  ), row(
    'income',
    1500,
    'a2',
  ), row(
    '',
    -400,
    'a3',
  ), row(
    '',
    250,
    'a4',
  )]
  rows.forEach(classifier(
    ledger,
    'a',
    new Map(),
  ))
  expect(rows.map(r => r.type)).toEqual(['expense', 'income', 'unresolved', 'unresolved'])
  const additions = rows.map(r => toOperation(
    r,
    'a',
    ledger,
  ))
  const next = prepareImport(ledger, additions).next
  expect(balance(next, next.accounts[0]!)).toBe(balance(ledger, ledger.accounts[0]!)! + 1050)
  expect(periodReport(additions)).toMatchObject({ income: 1500, gross: 300, expenses: 300 })
  expect(additions.every(o => o.category === '')).toBe(true)
  expect(validate(JSON.parse(JSON.stringify(next)))).toEqual(next)
})

it('retains signed bank identity when categorizing later and refuses an invalid direction', () => {
  const ledger = fixture()
  const draft = row(
    'unresolved',
    400,
    'pdf-hash-1-15:42-card',
  )
  const original = toOperation(
    draft,
    'a',
    ledger,
  )
  const classified: Operation = { ...original, type: 'income', category: '6', name: 'Поздняя классификация' }
  const next = prepareImport(ledger, [original]).next
  const edited = validate({ ...next, operations: [classified, ...ledger.operations] })
  expect(balance(edited, edited.accounts[0]!)).toBe(balance(next, next.accounts[0]!))
  expect(periodReport([classified]).income).toBe(400)
  expect(() => validate({ ...ledger, operations: [{ ...classified, type: 'expense', category: '2' }] })).toThrow('направление')
  const repeat = { ...draft, id: 'pdf-other-2-15:42-card' }
  expect(possibleDuplicate(
    repeat,
    'a',
    edited,
  )).toBe(true)
  expect(possibleDuplicate(
    { ...repeat, pdf: { ...repeat.pdf!, time: '15:43' } },
    'a',
    edited,
  )).toBe(false)
  expect(possibleDuplicate(
    { ...repeat, pdf: { ...repeat.pdf!, key: 'other-merchant' } },
    'a',
    edited,
  )).toBe(false)
})

it('does not create a second side of an already recorded transfer', () => {
  const ledger = fixture()
  const debit = toOperation(
    row(
      'unresolved',
      -250,
      'debit',
    ),
    'a',
    ledger,
  )
  const credit = toOperation(
    row(
      'unresolved',
      250,
      'credit',
    ),
    'b',
    ledger,
  )
  const transfer: Operation = { ...debit, type: 'transfer', to: 'b' }
  expect(hasCounterpart(
    [debit, credit],
    transfer,
    'a',
  )).toBe(true)
  expect(hasCounterpart(
    [debit],
    transfer,
    'a',
  )).toBe(false)
})
