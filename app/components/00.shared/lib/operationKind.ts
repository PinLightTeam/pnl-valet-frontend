import type { Operation } from './index'
import { money, types } from './index'

export type OperationKind = Operation['type'] | 'compensation'

export const transferModes = {
  transfer: 'Между своими счетами',
  compensation: 'Компенсация',
}

export function isOperationKind(value: string): value is OperationKind {
  return value === 'compensation' || Object.hasOwn(types, value)
}

export function operationKind(o: Operation): OperationKind {
  return o.compensation ? 'compensation' : o.type
}

export function operationGroup(kind: OperationKind | '') {
  return kind === 'compensation' ? 'transfer' : kind
}

/** IndexedDB and version 1 backups encode both expense credits as refund. */
export function storedKind(kind: OperationKind) {
  return kind === 'compensation'
    ? { type: 'refund' as const, compensation: true as const }
    : { type: kind }
}

export function purchaseOptions(rows: Operation[]) {
  return rows.filter(o => o.type === 'expense').map(o => ({
    value: o.id,
    label: [o.date, o.name, money(o.amount)].join(' · '),
  }))
}
