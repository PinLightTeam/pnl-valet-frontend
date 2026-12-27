import type { Ledger, Operation } from '../../../../00.shared/lib'
import { z } from 'zod'
import { cents, check, today } from '../../../../00.shared/lib'

export interface Mapping {
  account: string
  separator: string
  date: string
  name: string
  amount: string
  format: string
  sign: string
}
export function fields(line: string, separator: string) {
  const result: string[] = []
  let part = ''
  let quoted = false
  let ended = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!
    if (quoted && ch === '"' && line[i + 1] === '"') {
      part += '"'
      i++
    }
    else if (ch === '"') {
      check(quoted || (!part && !ended), 'Неверные кавычки')
      ended = quoted
      quoted = !quoted
    }
    else if (ch === separator && !quoted) {
      result.push(part.trim())
      part = ''
      ended = false
    }
    else {
      check(!ended, 'Текст после кавычек')
      part += ch
    }
  }
  check(!quoted, 'Незакрытые кавычки')
  return [...result, part.trim()]
}
function parseRow(
  line: string,
  id: string,
  map: Mapping,
  count: number,
): Operation {
  const cells = fields(line, map.separator)
  check(cells.length === count, 'Проверьте количество колонок')
  const raw = cells[Number(map.date)]!
  const name = cells[Number(map.name)]!
  const date = map.format === 'ru' ? raw.split('.').reverse().join('-') : raw
  check(
    z.iso.date().safeParse(date).success && date <= today(),
    'Некорректная дата',
  )
  check(name && name.length <= 120, 'Проверьте название')
  const amount
    = cents(cells[Number(map.amount)]!.replace(/^\+/, ''))
      * (map.sign === 'reverse' ? -1 : 1)
  check(amount !== 0, 'Нулевая сумма')
  return {
    id,
    name,
    date,
    account: map.account,
    type: amount > 0 ? 'income' : 'expense',
    amount: Math.abs(amount),
    category: '',
    to: '',
    refund: '',
  }
}
export function prepare(
  lines: string[],
  hash: string,
  map: Mapping,
  s: Ledger,
) {
  const account = s.accounts.find(a => a.id === map.account && !a.archived)
  check(account, 'Выберите счёт')
  check(
    new Set([map.name, map.amount, map.date]).size === 3,
    'Выберите разные колонки',
  )
  const count = fields(lines[0]!, map.separator).length
  const issues: string[] = []
  const rows: { operation: Operation, possible: boolean, selected: boolean }[]
    = []
  let duplicates = 0
  for (const [index, line] of lines.entries()) {
    if (!index || !line.trim())
      continue
    const id = `csv-${hash}-${index}`
    if (s.operations.some(o => o.id === id)) {
      duplicates++
      continue
    }
    try {
      const operation = parseRow(line, id, map, count)
      check(operation.date >= account.date, 'До даты начального остатка')
      const possible = s.operations.some(
        o =>
          (o.account === account.id || o.to === account.id)
          && o.date === operation.date
          && o.amount === operation.amount,
      )
      rows.push({ operation, possible, selected: !possible })
    }
    catch (e) {
      issues.push(
        `Строка ${
          index + 1
        } · ${
          e instanceof Error ? e.message : 'Ошибка'}`,
      )
    }
  }
  return { rows, issues, duplicates }
}
