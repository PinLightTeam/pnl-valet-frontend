import type { Ledger, Operation } from './index'
import { check, postings } from './index'
import { claims } from './reimbursements'

function validateBank(o: Operation) {
  if (o.type === 'unresolved')
    check(o.bank && !o.to && !o.category && !o.refund, 'Проверьте неразобранное движение')

  const bank = o.bank

  if (!bank)
    return

  check(Math.abs(bank.signed) === o.amount && postings(o).some(p => p.account === bank.account && p.amount === bank.signed), 'Сохраните счёт, сумму и направление выписки')
  check(!bank.reimbursement || ['unresolved', 'refund'].includes(o.type), 'Укажите исходный расход')

  if (o.compensation)
    check(o.allocations?.length, 'Укажите исходные расходы')
}

function validateOperationCategory(s: Ledger, o: Operation) {
  const c = s.categories.find(v => v.id === o.category)
  const withoutCategory = !o.category && (o.type === 'unresolved' || !!o.bank || (o.type === 'refund' && claims(o).length > 0))
  check(!o.to && (withoutCategory || c?.type === (o.type === 'income' ? 'income' : 'expense')), 'Выберите категорию')
}

export function validateOperation(s: Ledger, o: Operation) {
  validateBank(o)

  for (const p of postings(o)) {
    const a = s.accounts.find(v => v.id === p.account)
    check(a, 'Счёт связан с операциями. Используйте архив.')
    check(o.date >= a.date, 'Операция раньше даты начального остатка')
  }

  if (o.type === 'transfer') {
    check(o.to && o.account !== o.to && !o.category && !o.refund, 'Выберите два разных счёта')

    return
  }

  validateOperationCategory(s, o)
  validateReference(o)
}

function validateReference(o: Operation) {
  if (o.type === 'refund' && !o.compensation)
    check(o.refund, 'Выберите исходный расход')
  else
    check(!o.refund, 'Некорректная привязка')
}
