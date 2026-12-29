import type { PhotoDraft } from './types'

export function merchant(text: string) {
  return text.toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/g, ' ').trim().replace(/^(?:оплата|покупка) (?:в )?/, '').trim()
}

function safeText(text: string) {
  const safe = text.split(/(?:^|\s)(?:по (?:номеру )?)?(?:договор|телефон|номер|карт[ыеу]|сч[её]т|реквизит|инн|бик|№|iban|\S+@)/iu, 1)[0]!

  return safe.split(/\+?\d(?:[\s().-]*\d){5}/u, 1)[0]!.trim()
}

function classify(text: string, credit: boolean): PhotoDraft['type'] {
  if (/(?:^| )(?:возврат|компенсация)(?: |$)/iu.test(text))
    return credit ? /компенсация/iu.test(text) ? 'compensation' : 'refund' : ''

  if (/перевод|сбп|снятие|пополнение|внесение/iu.test(text) && !/^комиссия /iu.test(text))
    return ''

  if (credit)
    return /^(?:доход|к[еэ]шб[еэ]к|(?:начисление )?проценты|зарплата|заработная плата|зачисление зарплаты)(?: |$)/iu.test(text) ? 'income' : ''

  return /^(?:расход|списание за|оплата|покупка|комиссия)(?: |$)/iu.test(text) ? 'expense' : ''
}

function destination(
  row: PhotoDraft,
  text: string,
  action: string,
  credit: boolean,
) {
  const internal = /^внутренний/iu.test(text)
  const marker = internal ? /договор\p{L}*\s*(?:[№N:]\s*)?(\d[\d -]*)/iu : /(?:договор\p{L}*|телефон\p{L}*|номеру|сч[её]т\p{L}*)\s*(?:[№N:]\s*)?(\+?\d[\d ()-]*)/iu
  const digits = marker.exec(text)?.[1]?.replaceAll(/\D/g, '') ?? ''
  row.name = action + (credit ? ' ←' : ' →')

  if (digits.length < (internal ? 6 : 10) || /[*•]/u.test(text) || /^0+$/u.test(digits))
    return ''

  row.name += ` •••${digits.slice(-4)}`
  row.pdf!.internal = internal

  return merchant(text)
}

export function describePurpose(row: PhotoDraft, raw: string) {
  const text = raw.trim().replaceAll(/\s+/g, ' ')
  const pdf = row.pdf!
  const credit = !!row.incomingTransfer
  const transfer = /^(?:(?:внешний|внутренний) перевод|перевод(?: денежных средств)?|пополнение|сбп)(?= |$)/iu.exec(text)
  row.type = classify(text, credit)
  pdf.kind = row.type
  const safe = safeText(text)
  row.name = safe.slice(0, 120) || 'Операция'

  if (transfer && !row.type) {
    return destination(
      row,
      text,
      transfer[0],
      credit,
    )
  }

  if (!row.type || transfer)
    return ''

  return purposeKey(
    row,
    text,
    safe,
  )
}

function purposeKey(
  row: PhotoDraft,
  text: string,
  safe: string,
) {
  const pdf = row.pdf!
  const key = merchant(safe)

  if (!key || /^(?:операция|оплата|покупка|в|магазине?|услуг|товаров|возврат|возврат покупки|компенсация|платеж)$/iu.test(key) || !/\p{L}/u.test(key))
    return ''

  if (row.type === 'refund' || row.type === 'compensation')
    return merchant(text)

  if (row.type === 'expense' && /^(?:оплата|покупка)/iu.test(text))
    pdf.merchant = key

  return pdf.merchant ?? merchant(text)
}
