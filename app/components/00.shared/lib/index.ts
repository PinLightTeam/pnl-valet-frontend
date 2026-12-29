import { z } from 'zod'
import { extendCatalog } from './catalog'
import { validateOperation } from './operationValidation'
import { claims } from './reimbursements'

export const kinds = {
  debit: 'Дебетовый',
  cash: 'Наличные',
  savings: 'Накопительный',
  credit: 'Кредитный',
}
export const types = {
  expense: 'Расход',
  income: 'Доход',
  transfer: 'Перевод',
  refund: 'Возврат',
  unresolved: 'Не разобрано',
}
export const themes = { dark: 'Тёмная', light: 'Светлая', system: 'Системная' }
export const accents = {
  lavender: 'Лаванда',
  sage: 'Шалфей',
  sky: 'Небо',
  peach: 'Персик',
}
export function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}
export function today() {
  const now = new Date()

  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)
}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok)
    throw new Error(message)
}
export function cents(input: string) {
  const raw = input.replaceAll(/\s/g, '').replace(',', '.')
  check(raw, 'Укажите сумму')
  check(/^-?\d+(?:\.\d{1,2})?$/.test(raw), 'Укажите сумму с точностью до копеек')
  const [whole = '', fraction = ''] = raw.split('.')
  const result = Number(whole + fraction.padEnd(2, '0'))
  check(Number.isSafeInteger(result), 'Слишком большая сумма')

  return result
}
export function decimal(amount: number | null) {
  if (amount === null)
    return ''

  const value = Math.abs(amount)
  const whole = Math.floor(value / 100)

  return (
    (amount < 0 ? '-' : '')
    + whole
    + (value % 100 ? `.${String(value % 100).padStart(2, '0')}` : '')
  )
}
export function money(amount: number | null) {
  if (amount === null)
    return 'Не задан'

  const [whole = '', fraction] = decimal(amount).split('.')

  return (
    `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    + (fraction ? `,${fraction}` : '')
    } ₽`
  )
}
const name = z.string().trim().min(1).max(120)
const base = { id: name, name }
const historic = z.iso.date().refine(v => v <= today())
const account = z.strictObject({
  ...base,
  kind: z.enum(['debit', 'cash', 'savings', 'credit']),
  opening: z.int().nullable(),
  date: historic,
  limit: z.int().nonnegative(),
  archived: z.boolean(),
})

const category = z.strictObject({
  ...base,
  type: z.enum(['expense', 'income']),
  parent: z.string(),
  archived: z.boolean(),
})
const operation = z.strictObject({
  ...base,
  type: z.enum(['expense', 'income', 'transfer', 'refund', 'unresolved']),
  bank: z.strictObject({ account: name, signed: z.int(), fingerprint: z.string().optional(), reimbursement: z.literal(true).optional() }).optional(),
  amount: z.int().positive(),
  date: historic,
  account: name,
  to: z.string(),
  category: z.string(),
  refund: z.string(),
  compensation: z.literal(true).optional(),
  allocations: z.array(z.strictObject({ source: name, amount: z.int().positive() })).min(1).optional(),
})
const goal = z.strictObject({
  ...base,
  account: name,
  target: z.int().positive(),
  deadline: z.iso.date(),
  entries: z.array(z.strictObject({ date: historic, amount: z.int() })),
})
const schema = z.strictObject({
  version: z.literal(1),
  revision: z.int().nonnegative(),
  theme: z.enum(['dark', 'light', 'system']),
  accent: z.enum(['lavender', 'sage', 'sky', 'peach']),
  accounts: z.array(account),
  categories: z.array(category),
  categoryTombstones: z.strictObject({
    version: z.literal(1),
    ids: z.array(name),
  }).optional(),
  operations: z.array(operation),
  goals: z.array(goal),
  plans: z.array(z.strictObject({
    id: name,
    budget: z.int().nonnegative(),
    reserve: z.int().nonnegative(),
  })),
})
export type Ledger = z.infer<typeof schema>
export type Account = z.infer<typeof account>
export type Operation = z.infer<typeof operation>
export type Category = z.infer<typeof category>
export type Goal = z.infer<typeof goal>
export function empty(): Ledger {
  return {
    version: 1,
    revision: 0,
    accounts: [],
    operations: [],
    goals: [],
    plans: [],
    theme: 'dark',
    accent: 'lavender',
    categories: extendCatalog([]),
  }
}
export function put<T extends { id: string }>(list: T[], item: T) {
  const index = list.findIndex(v => v.id === item.id)

  if (index < 0)
    list.unshift(item)
  else list[index] = item
}
export { periodReport, spent } from './report'
export function postings(o: Operation) {
  const debit = {
    id: o.id,
    account: o.account,
    amount: o.type === 'unresolved' ? o.bank!.signed : ['expense', 'transfer'].includes(o.type) ? -o.amount : o.amount,
  }

  return o.type === 'transfer' ? [debit, { id: o.id, account: o.to, amount: o.amount }] : [debit]
}
export function creditStatus(s: Ledger, a: Account) {
  const value = balance(s, a)

  return {
    available: value === null ? null : Math.max(0, a.limit + value),
    debt: value === null ? null : Math.max(0, -value),
  }
}

export function balance(
  s: Ledger,
  a: Account,
  through?: string,
) {
  if (a.opening === null || (through && through < a.date))
    return null

  return s.operations
    .flatMap(o => through && o.date > through ? [] : postings(o))
    .reduce((n, p) => (p.account === a.id ? n + p.amount : n), a.opening)
}
export const funded = (g: Goal) => g.entries.reduce((n, e) => n + e.amount, 0)
export function free(s: Ledger, a: Account) {
  return (
    (balance(s, a) ?? 0)
    - s.goals.filter(g => g.account === a.id).reduce((n, g) => n + funded(g), 0)
  )
}
export function operationStart(
  ledger: Ledger,
  account: string,
  destination = '',
) {
  const from = ledger.accounts.find(item => item.id === account)?.date
  const to = ledger.accounts.find(item => item.id === destination)?.date

  return to && (!from || to > from) ? to : from
}

function validateClaims(rows: Operation[]) {
  const sources = new Map(rows.map(o => [o.id, o]))
  const used = new Map<string, number>()

  for (const o of rows) {
    check(!o.allocations || o.compensation, 'Распределять можно только компенсацию')
    const parts = claims(o)

    if (!parts.length)
      continue

    check(new Set(parts.map(p => p.source)).size === parts.length, 'Повтор исходного расхода')
    check(parts.reduce((sum, p) => sum + p.amount, 0) === o.amount, 'Распределите всю сумму компенсации')

    for (const part of parts) {
      const source = sources.get(part.source)
      check(source?.type === 'expense' && source.category === o.category && source.date <= o.date, 'Проверьте исходный расход и связанные возвраты или компенсации')
      const total = (used.get(source.id) ?? 0) + part.amount
      check(total <= source.amount, 'Возвраты и компенсации превышают расход')
      used.set(source.id, total)
    }
  }
}
export function validate(data: unknown) {
  const parsed = schema.safeParse(data)
  check(parsed.success, 'Проверьте поля, суммы, даты и версию данных')
  const s = parsed.data

  for (const list of [
    s.accounts,
    s.categories,
    s.operations,
    s.goals,
    s.plans,
  ]) {
    check(new Set(list.map(v => v.id)).size === list.length, 'Повтор идентификатора')
  }

  validateTombstones(s)

  for (const c of s.categories) {
    if (c.parent) {
      check(s.categories.some(p => p.id === c.parent && !p.parent && p.type === c.type), 'Некорректная подкатегория')
    }
  }

  for (const o of s.operations) {
    check(!o.compensation || o.type === 'refund', 'Некорректный формат компенсации')
    validateOperation(s, o)
  }

  validateClaims(s.operations)

  const volume = [
    ...s.operations.map(o => o.amount),
    ...s.accounts.map(a => Math.abs(a.opening ?? 0)),
  ].reduce((n, value) => n + value, 0)
  check(Number.isSafeInteger(volume), 'Слишком большой оборот для точного расчёта')

  for (const a of s.accounts) {
    check(a.kind === 'credit' ? (a.opening ?? 0) <= 0 : a.limit === 0, 'Проверьте лимит и долг')
    check(Number.isSafeInteger(balance(s, a) ?? 0), 'Слишком большой остаток')
  }

  validatePlanning(s)

  return s
}
function validatePlanning(s: Ledger) {
  for (const g of s.goals) {
    check(s.accounts.some(a => a.id === g.account && a.kind === 'savings' && a.opening !== null), 'Цели требуют накопительного счёта с остатком')
    check(funded(g) >= 0 && funded(g) <= g.target, 'Проверьте сумму цели')
  }

  for (const p of s.plans) {
    check(s.operations.some(o =>
      o.type === 'income'
      && o.id === p.id
      && o.amount >= p.budget + p.reserve), 'План связан с доходом. Уменьшите или удалите план.')
  }
}
export function allocate(
  s: Ledger,
  g: Goal,
  amount: number,
) {
  const a = s.accounts.find(v => v.id === g.account)
  check(a && amount !== 0 && amount <= Math.max(0, free(s, a)), 'Недостаточно свободных средств или сумма равна нулю')
  check(funded(g) + amount >= 0 && funded(g) + amount <= g.target, 'Сумма за пределами цели')
  g.entries.push({ date: today(), amount })
}

function validateTombstones(s: Ledger) {
  const ids = s.categoryTombstones?.ids ?? []
  const deleted = new Set(ids)
  check(deleted.size === ids.length && !s.categories.some(c => deleted.has(c.id)), 'Некорректный список удалённых категорий')
}
