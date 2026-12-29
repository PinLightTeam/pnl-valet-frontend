import type { Operation } from '../../../../00.shared/lib'
import type { PhotoDraft } from './types'
import { postings } from '../../../../00.shared/lib'
import { sameMovement } from '../../../../00.shared/lib/import'

type Movement = Pick<Operation, 'date' | 'amount' | 'type' | 'account' | 'to' | 'name'>

function bankPostingMatches(
  item: Operation,
  row: PhotoDraft,
  account: string,
  amount: number,
) {
  return postings(item).some(p => p.account === account && p.amount === (row.incomingTransfer ? amount : -amount))
}

function matchesIdentity(item: Operation, row: PhotoDraft) {
  if (!row.pdf || !item.id.startsWith('pdf-'))
    return true

  const [, , , time, card] = item.id.split('-')
  const sameTime = !time || !row.pdf.time || time === row.pdf.time
  const sameCard = !card || !row.pdf.card || card === row.id.split('-')[4]

  return sameTime && sameCard
}

export function matchesStatement(
  item: Operation,
  candidate: Movement,
  row: PhotoDraft,
  account: string,
) {
  if (candidate.date !== item.date || candidate.amount !== item.amount)
    return false

  if (!bankPostingMatches(
    item,
    row,
    account,
    candidate.amount,
  )) {
    return false
  }

  if (item.type === 'transfer' || candidate.type === 'transfer')
    return true

  return matchesPurpose(
    item,
    candidate,
    row,
  ) && matchesIdentity(item, row)
}

function matchesPurpose(
  item: Operation,
  candidate: Movement,
  row: PhotoDraft,
) {
  if (item.bank?.fingerprint && row.pdf?.key)
    return item.bank.fingerprint === row.pdf.key

  if (item.type === 'unresolved' || candidate.type === 'unresolved') {
    const normalize = (name: string) => name.trim().toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/g, ' ')

    return normalize(candidate.name) === normalize(item.name)
  }

  return sameMovement(candidate, item)
}
