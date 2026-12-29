import type { Account, Operation } from '../app/components/00.shared/lib'
import { empty } from '../app/components/00.shared/lib'

export const date = '2025-01-01'
export const cash: Account = {
  id: 'a',
  name: 'Банк',
  date,
  kind: 'debit',
  opening: 20000000,
  limit: 0,
  archived: false,
}
export const card: Account = {
  ...cash,
  id: 'b',
  kind: 'credit',
  opening: 0,
  limit: 1000000,
}
export const purchase: Operation = {
  id: 'x',
  name: 'Кафе',
  date,
  amount: 100000,
  type: 'expense',
  category: '2',
  account: 'b',
  to: '',
  refund: '',
}
export const transfer: Operation = {
  ...purchase,
  id: 't',
  type: 'transfer',
  account: 'a',
  to: 'b',
  category: '',
}
export function fixture() {
  return {
    ...empty(),
    accounts: [cash, card],
    operations: [purchase, transfer],
  }
}
