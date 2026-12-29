import type { Ledger, Operation } from '../../../../00.shared/lib'
import type { PhotoDraft } from './types'
import { z } from 'zod'
import { cents, check, today } from '../../../../00.shared/lib'
import { hasCounterpart, sameMovement } from '../../../../00.shared/lib/import'
import { storedKind } from '../../../../00.shared/lib/operationKind'
import { availableExpenses, distribute } from '../../../../00.shared/lib/reimbursements'
import { matchesStatement } from './statementDuplicate'

export function accountFor(row: PhotoDraft, fallback: string) {
  if (row.pdf && !(row.type === 'transfer' && row.incomingTransfer))
    return fallback

  const needsSource = row.accountHint || (row.type === 'transfer' && row.incomingTransfer)

  return row.account || (needsSource ? '' : fallback)
}

function movement(row: PhotoDraft, fallback: string) {
  if (!row.type || !row.date)
    return

  try {
    return {
      ...storedKind(row.type),
      date: row.date,
      name: row.name,
      amount: cents(row.amount),
      account: accountFor(row, fallback) || row.accountHint,
      to: row.type === 'transfer' ? (row.pdf && row.incomingTransfer ? fallback : row.to) || row.toHint : '',
    }
  }
  catch {
    return undefined
  }
}

export function movementIndex(ledger: Ledger) {
  const buckets = new Map<string, Operation[]>()

  for (const item of ledger.operations) {
    const key = `${item.date}:${item.amount}`
    const list = buckets.get(key) ?? []
    list.push(item)
    buckets.set(key, list)
  }

  return { buckets, ids: new Set(ledger.operations.map(o => o.id)), expenses: availableExpenses(ledger.operations, '') }
}
type Index = ReturnType<typeof movementIndex>

export function possibleDuplicate(
  row: PhotoDraft,
  account: string,
  ledger: Ledger,
  index?: Index,
) {
  const candidate = movement(row, account)

  if (!candidate)
    return false

  const candidates = index ? index.buckets.get(`${candidate.date}:${candidate.amount}`) ?? [] : ledger.operations

  return candidates.some(item => row.pdf
    ? matchesStatement(
        item,
        candidate,
        row,
        account,
      )
    : sameMovement(candidate, item))
}

export function possibleBatchDuplicate(
  row: PhotoDraft,
  rows: PhotoDraft[],
  fallback = '',
) {
  if (row.pdf)
    return pdfDuplicates(rows, fallback).has(row.id)

  const index = rows.findIndex(item => item.id === row.id)
  const previous = index < 0 ? rows : rows.slice(0, index)
  const candidate = movement(row, fallback)

  return !!candidate && previous.some((item) => {
    const other = item.selected && movement(item, fallback)

    return !!other && sameMovement(candidate, other)
  })
}

export function pdfDuplicates(rows: PhotoDraft[], fallback: string) {
  const seen = new Set<string>()
  const repeats = new Set<string>()

  for (const row of rows) {
    const item = movement(row, fallback)

    if (!item || !row.pdf)
      continue

    const key = JSON.stringify([item.date, item.amount, item.account, item.to, ...(item.type === 'transfer'
      ? []
      : [
          row.incomingTransfer,
          row.pdf.time,
          row.pdf.card,
          item.name.trim().toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/g, ' '),
        ])])

    if (seen.has(key))
      repeats.add(row.id)

    if (row.selected)
      seen.add(key)
  }

  return repeats
}

function reimbursement(
  row: PhotoDraft,
  amount: number,
  expenses: Index['expenses'],
) {
  if (row.type === 'compensation') {
    check(expenses.some(o => o.date <= row.date), 'Сначала импортируйте соответствующие расходы, затем компенсацию. Проверьте дату и доступный остаток.')

    return distribute(
      expenses,
      row.sources ?? [],
      row.date,
      amount,
    )
  }

  const purchase = expenses.find(item => item.id === row.refund && item.date <= row.date && item.remaining >= amount)
  check(purchase, 'Выберите исходный расход')

  return { category: purchase.category }
}

function validateCategory(row: PhotoDraft, ledger: Ledger) {
  if (row.pdf && !row.category)
    return

  const category = ledger.categories.find(item => item.id === row.category && item.type === row.type && !item.archived)
  check(category && !ledger.categories.find(item => item.id === category.parent)?.archived, 'Выберите категорию')
}

function validateDestination(
  row: PhotoDraft,
  account: string,
  ledger: Ledger,
  amount: number,
  index?: Index,
) {
  if (row.type === 'refund' || row.type === 'compensation') {
    return reimbursement(
      row,
      amount,
      index?.expenses ?? availableExpenses(ledger.operations, ''),
    )
  }

  if (row.type === 'transfer') {
    const destination = ledger.accounts.find(item => item.id === row.to && !item.archived)
    check(destination && destination.id !== account, 'Выберите два разных счёта')

    return { category: '' }
  }

  if (row.type === 'unresolved') {
    check(row.pdf, 'Неразобранное движение доступно только для банковской выписки')

    return { category: '' }
  }

  validateCategory(row, ledger)

  return { category: row.category }
}

const isoDate = z.iso.date()
function validateDate(date: string) {
  check(isoDate.safeParse(date).success && date <= today(), 'Укажите допустимую дату')
}

function statementRow(row: PhotoDraft, account: string) {
  if (row.pdf) {
    check(!row.pdf.blocked, 'Валюта карты не RUB')
    check(row.type, 'Укажите тип операции')

    if (row.type === 'unresolved')
      return row

    if (row.pdf.kind === 'refund' || row.pdf.kind === 'compensation')
      check(row.type === 'refund' || row.type === 'compensation', 'Укажите возврат или компенсацию и исходный расход')

    check(row.type === 'transfer' || (row.type === 'expense') !== row.incomingTransfer, 'Проверьте направление операции')

    if (row.incomingTransfer && row.type === 'transfer')
      row = { ...row, to: account }
  }

  return row
}

function validateDraft(
  row: PhotoDraft,
  account: string,
  ledger: Ledger,
  index?: Index,
) {
  const resolved = accountFor(row, account)
  const target = ledger.accounts.find(item => item.id === resolved && !item.archived)
  check(target, 'Выберите счёт')
  check(row.type, 'Выберите тип операции')
  check(row.name.trim() && row.name.trim().length <= 120, 'Укажите название')
  validateDate(row.date)
  const amount = cents(row.amount)
  check(amount > 0 && amount <= 99_999_999_999, 'Укажите положительную сумму')

  check(!(index?.ids.has(row.id) ?? ledger.operations.some(operation => operation.id === row.id)), 'Эта операция уже импортирована')
  check(!possibleDuplicate(
    row,
    account,
    ledger,
    index,
  ) || row.allowDuplicate, 'Подтвердите возможный повтор')

  return {
    resolved,
    amount,
    type: row.type,
    destination: validateDestination(
      row,
      target.id,
      ledger,
      amount,
      index,
    ),
  }
}

function bankRecord(
  row: PhotoDraft,
  account: string,
  amount: number,
) {
  if (!row.pdf)
    return {}

  const reimbursement = ['refund', 'compensation'].includes(row.pdf.kind ?? '')

  return { bank: { account, signed: row.incomingTransfer ? amount : -amount, ...(row.pdf.key && { fingerprint: row.pdf.key }), ...(reimbursement && { reimbursement: true as const }) } }
}

export function toOperation(
  row: PhotoDraft,
  account: string,
  ledger: Ledger,
  index?: Index,
): Operation {
  row = statementRow(row, account)
  const { resolved, amount, type, destination } = validateDraft(
    row,
    account,
    ledger,
    index,
  )

  const operation: Operation = {
    ...bankRecord(
      row,
      account,
      amount,
    ),
    id: row.id,
    ...storedKind(type),
    name: row.name.trim(),
    date: row.date,
    amount,
    account: resolved,
    ...destination,
    to: row.type === 'transfer' ? row.to : '',
    refund: row.type === 'refund' ? row.refund! : '',
  }

  if (row.pdf && operation.type === 'transfer') {
    check(!hasCounterpart(
      index?.buckets.get(`${row.date}:${amount}`) ?? ledger.operations,
      operation,
      account,
    ), 'Возможный повтор. Согласуйте встречную запись на втором счёте.')
  }

  return operation
}

export function rowIssue(
  row: PhotoDraft,
  account: string,
  ledger: Ledger,
  rows: PhotoDraft[] = [],
  repeats?: Set<string>,
  index?: Index,
) {
  try {
    check(!(repeats?.has(row.id) ?? possibleBatchDuplicate(
      row,
      rows,
      account,
    )) || row.allowDuplicate, 'Подтвердите возможный повтор')
    toOperation(
      row,
      account,
      ledger,
      index,
    )

    return ''
  }
  catch (error) {
    return error instanceof Error ? error.message : 'Проверьте операцию'
  }
}
