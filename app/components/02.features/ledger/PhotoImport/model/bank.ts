import type { PhotoDraft } from './types'

const labels = [
  'Цифровые товары',
  'Животные',
  'Переводы',
  'Пополнения',
  'Супермаркеты',
  'Продукты',
  'Рестораны',
  'Фастфуд',
  'Кафе и рестораны',
  'Кафе',
  'Транспорт',
  'Такси',
  'Аптеки',
  'Одежда и обувь',
  'Развлечения',
  'Здоровье',
  'Красота',
  'Связь',
  'Образование',
  'Путешествия',
  'Топливо',
  'ЖКХ',
  'Подписки',
  'Кешбэк',
  'Зарплата',
]
const accountName = /^(?:black|дебетовая карта|кредитная карта|накопительный сч[её]т|tinkoff black|t-bank black)(?:\s|$)/i

export const ownTransfer = /между своими сч[её]тами|себе в другой банк|между счетами/i
export const bankChrome = /т[-\u2013\u2014]банк|рассрочки\s+[нh][аa]\s+\d|счета и карты|^главная|^платежи город|^чат витрина|^категории$|^траты(?:$|\s)|^доходы(?:$|\s)|^декабрь$|^январь$/i

function accountCaption(value: string) {
  return value.trim().replace(/^[|©®•]+\s*/u, '').replace(/[|©®•]+$/u, '').trim()
}

function splitTransferAccount(row: PhotoDraft, value: string): string[] {
  const parts = value.split(/\s*(?:[→➜➝➡>]|->)\s*/u)

  if (parts.length > 1 || row.type !== 'transfer' || !/между своими сч[её]тами/i.test(row.name))
    return parts

  // Some screenshots render the arrow as an icon that OCR omits entirely.
  const inferred = /^(black|дебетовая карта|кредитная карта|накопительный сч[её]т)\s+(\S.*)$/i.exec(value)

  return inferred ? [inferred[1]!, inferred[2]!] : parts
}

function applyAccount(row: PhotoDraft, value: string) {
  const clean = value.trim().replace(/^\+\d+(?:[.,]\d+)?\s*/, '').trim()

  if (!clean)
    return

  const [from = '', to = ''] = splitTransferAccount(row, clean)

  if (row.incomingTransfer && !to) {
    row.toHint = accountCaption(from)

    return
  }

  row.accountHint = accountCaption(from)
  row.toHint = accountCaption(to)
}

export function bankMetadata(row: PhotoDraft, text: string) {
  const line = text.replace(/^[^\p{L}\p{N}]+/u, '').trim()

  if (row.type === 'income' && /зарплата|заработная плата|по трудовому договору/i.test(line)) {
    row.categoryHint = 'Зарплата'

    return true
  }

  const label = labels.find(label => line.toLowerCase() === label.toLowerCase()
    || line.toLowerCase().startsWith(`${label.toLowerCase()} `))

  if (label) {
    row.categoryHint = label
    applyAccount(row, line.slice(label.length))

    return true
  }

  if (accountName.test(line)) {
    applyAccount(row, line)

    return true
  }

  return false
}
