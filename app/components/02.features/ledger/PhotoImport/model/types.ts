import type { OperationKind } from '../../../../00.shared/lib/operationKind'

export type PhotoOperationType = '' | OperationKind

export interface PhotoDraft {
  pdf?: { key?: string, merchant?: string, kind?: PhotoOperationType, internal?: boolean, page: number, time: string, card: string, currency: string, blocked: boolean }
  id: string
  sourceIndex?: number
  uncertain?: boolean
  name: string
  suggestedName?: string
  originalName?: string
  amount: string
  date: string
  type: PhotoOperationType
  refund?: string
  sources?: string[]
  category: string
  categoryHint: string
  account: string
  incomingTransfer?: boolean
  accountHint: string
  to: string
  toHint: string
  selected: boolean
  allowDuplicate: boolean
}

export interface PhotoSource {
  name: string
  hash: string
  index?: number
  uncertain?: boolean
  recovered?: boolean
  text: string
}
