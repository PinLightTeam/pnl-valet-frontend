import type { Ledger } from '../../../../00.shared/lib'
import type { PhotoDraft } from './types'

const normalize = (value: string) => value.trim().toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/g, ' ')
const categoryAliases: Record<string, string> = {
  'животные': 'Питомцы',
  'супермаркеты': 'Продукты',
  'рестораны': 'Рестораны',
  'кафе и рестораны': 'Питание',
  'фастфуд': 'Кафе',
  'жкх': 'Жильё и ЖКХ',
  'развлечения': 'Досуг и игры',
  'кешбэк': 'Кешбэк и бонусы',
  'заработная плата': 'Зарплата',
}

function suggestAccount(hint: string, ledger: Ledger) {
  const matches = ledger.accounts.filter(account => !account.archived && normalize(account.name) === normalize(hint))

  return matches.length === 1 ? matches[0]!.id : ''
}

export function suggestCategory(row: PhotoDraft, ledger: Ledger) {
  if (row.type !== 'income' && row.type !== 'expense')
    return ''

  const candidates = ledger.categories.filter(category => category.type === row.type
    && !category.archived && !ledger.categories.find(parent => parent.id === category.parent)?.archived)
  const known = new Set(ledger.operations.filter(operation => operation.type === row.type
    && normalize(operation.name) === normalize(row.name)).map(operation => operation.category))

  if (known.size === 1 && candidates.some(category => known.has(category.id)))
    return [...known][0]!

  const hint = normalize(row.categoryHint)
  const merchant = normalize(row.name)
  const name = row.type === 'expense' && /\bsteam\b|\bplaystation store\b|\bepic games\b/.test(merchant)
    ? 'Видеоигры'
    : categoryAliases[hint] ?? row.categoryHint
  const matches = candidates.filter(category => normalize(category.name) === normalize(name))

  return matches.length === 1 ? matches[0]!.id : ''
}

// Compare visual confusables only within a known category. Never rewrite the draft.
const glyphs: Record<string, string> = {
  '3': 'з',
  '0': 'о',
  'o': 'о',
  'n': 'п',
  't': 'т',
  'p': 'р',
  'r': 'г',
  '®': 'ф',
  'a': 'а',
  'e': 'е',
  'c': 'с',
  'x': 'х',
  'k': 'к',
  'm': 'м',
  'y': 'у',
  'b': 'в',
  'h': 'н',
}

export function visualKey(name: string) {
  return Array.from(normalize(name), char => glyphs[char] ?? char).join('').replaceAll(/\s/g, '')
}

function suggestName(row: PhotoDraft, ledger: Ledger) {
  if (!row.category)
    return ''

  const key = visualKey(row.name.replace(/^.{1,3}[;|]\s+/u, ''))

  if (key.length < 8 || !/\p{Script=Cyrillic}{4}/u.test(key))
    return ''

  const names = new Set(ledger.operations.filter(item => item.type === row.type
    && (item.category === row.category || ledger.categories.some(c => c.id === item.category && c.parent === row.category))
    && visualKey(item.name) === key).map(item => item.name))

  return names.size === 1 ? [...names][0]! : ''
}

export function suggestDetails(row: PhotoDraft, ledger: Ledger) {
  row.category = suggestCategory(row, ledger)
  const suggestion = suggestName(row, ledger)

  if (suggestion && suggestion !== row.name) {
    row.originalName = row.name
    row.suggestedName = suggestion
  }

  row.account = suggestAccount(row.accountHint, ledger)
  row.to = suggestAccount(row.toHint, ledger)
}
