import type { Ledger } from '../../../../00.shared/lib'
import type { PhotoDraft, PhotoOperationType } from './types'
import { cents } from '../../../../00.shared/lib'
import { hasCounterpart } from '../../../../00.shared/lib/import'
import { merchant } from './purpose'

export interface Rule { type: PhotoOperationType, target: string }
const storage = 'pnl-valet.pdf.rules.v1'

export function readRules() {
  const value = JSON.parse(localStorage.getItem(storage) ?? '[]') as [string, Rule][]

  return new Map(value)
}

export function writeRules(rules: Map<string, Rule>) {
  localStorage.setItem(storage, JSON.stringify([...rules]))
}

export function ruleKey(row: PhotoDraft, account: string) {
  return JSON.stringify([account, row.pdf?.key])
}

function activeCategories(ledger: Ledger) {
  const parents = new Set(ledger.categories.filter(c => !c.archived).map(c => c.id))

  return ledger.categories.filter(c => !c.archived && (!c.parent || parents.has(c.parent)) && merchant(c.name) !== 'другое')
}

export function assignRule(row: PhotoDraft, rule: Rule) {
  row.type = rule.type
  row.category = ['expense', 'income'].includes(rule.type) ? rule.target : ''
  row.account = rule.type === 'transfer' && row.incomingTransfer ? rule.target : ''
  row.to = rule.type === 'transfer' && !row.incomingTransfer ? rule.target : ''
  row.refund = ''
  row.sources = []
  row.allowDuplicate = false
}

const shops: [RegExp, string][] = [
  [/^(?:steam(?:games)?|playstation(?: store)?|epic games)(?:[ *./]|$)/u, 'Видеоигры'],
  [/^(?:аптека|аптеки|apteka)(?:[ .-]|$)/u, 'Аптеки'],
  [/^(?:яндекс[ .]*такси|yandex[ .]*taxi|ya\.taxi)(?:[ *./]|$)/u, 'Такси'],
  [/^(?:пятерочка|вкусвилл|перекресток|pyaterochka|vkusvill)(?:[ *]|$)/u, 'Продукты'],
]

function hint(row: PhotoDraft) {
  if (row.pdf?.merchant)
    return shops.find(([pattern]) => pattern.test(row.pdf!.merchant!))?.[1]

  if (/^комиссия/i.test(row.name))
    return 'Комиссии'

  if (/^к[еэ]шб[еэ]к/i.test(row.name))
    return 'Кешбэк и бонусы'

  if (/зарплат|заработная плата/i.test(row.name))
    return 'Зарплата'

  if (/процент/i.test(row.name))
    return /остаток/i.test(row.name) ? 'Проценты на остаток' : 'Проценты и инвестиции'
}

export function classifier(
  ledger: Ledger,
  account: string,
  rules: Map<string, Rule>,
) {
  const categories = activeCategories(ledger)
  const history = new Map<string, Set<string>>()

  for (const item of ledger.operations) {
    if (!item.category || (item.type !== 'expense' && item.type !== 'income'))
      continue

    const key = `${item.type}:${merchant(item.name)}`
    const values = history.get(key) ?? new Set<string>()
    history.set(key, values.add(item.category))
  }

  const accounts = new Set(ledger.accounts.filter(a => !a.archived).map(a => a.id))
  const transfers = new Set([...accounts].filter(id => id !== account))

  return (row: PhotoDraft) => {
    const pdf = row.pdf!

    if (!pdf.kind || ['refund', 'compensation'].includes(pdf.kind))
      assignRule(row, { type: 'unresolved', target: '' })

    if (!canClassify(pdf, account))
      return

    const rule = rules.get(ruleKey(row, account))

    if (rule?.type === 'transfer' && transfers.has(rule.target) && pdf.internal !== undefined) {
      applyTransferRule(row, rule)

      return
    }

    if (pdf.kind === 'expense' || pdf.kind === 'income')
      row.category = categoryFor(row, rule)
  }

  function canClassify(pdf: NonNullable<PhotoDraft['pdf']>, account: string) {
    return !!pdf.key && !pdf.blocked && accounts.has(account)
  }

  function applyTransferRule(row: PhotoDraft, rule: Rule) {
    const transfer = {
      ...row,
      type: 'transfer' as const,
      amount: cents(row.amount),
      refund: '',
      account: row.incomingTransfer ? rule.target : account,
      to: row.incomingTransfer ? account : rule.target,
    }

    if (!hasCounterpart(
      ledger.operations,
      transfer,
      account,
    )) {
      assignRule(row, rule)
    }
  }

  function categoryFor(row: PhotoDraft, rule?: Rule) {
    const pdf = row.pdf!
    const candidates = categories.filter(c => c.type === pdf.kind)

    if (rule && rule.type === pdf.kind && candidates.some(c => c.id === rule.target))
      return rule.target

    const known = history.get(`${pdf.kind}:${pdf.merchant ?? merchant(row.name)}`)

    if (known)
      return known.size === 1 ? candidates.find(c => known.has(c.id))?.id ?? '' : ''

    const label = hint(row)
    const matches = candidates.filter(c => c.name === label)

    return matches.length === 1 ? matches[0]!.id : ''
  }
}
