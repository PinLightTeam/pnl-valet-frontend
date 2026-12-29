import type { Operation } from '~/components/00.shared/lib'
import type { OperationKind } from '~/components/00.shared/lib/operationKind'
import { choices, useEditor } from '~/components/00.shared/composables'
import {
  cents,
  check,
  decimal,
  options,
  put,
  today,
  types,
} from '~/components/00.shared/lib'
import { hasCounterpart } from '~/components/00.shared/lib/import'
import { operationKind, purchaseOptions, storedKind } from '~/components/00.shared/lib/operationKind'
import { availableExpenses, distribute } from '~/components/00.shared/lib/reimbursements'
import {
  active,
  book,
  busy,
  sorted,
} from '~/components/00.shared/stores'
import { quickExpenses } from './quick'

type Draft = Omit<Operation, 'type' | 'compensation' | 'allocations'> & { type: OperationKind }

function toDraft(o: Operation): Draft {
  const { compensation: _compensation, allocations: _allocations, ...fields } = o

  return { ...fields, type: operationKind(o) }
}

function initialAccount(selected: string) {
  const ids = new Set(active.value.map(a => a.id))

  if (ids.has(selected))
    return selected

  return book.value.operations.find(o => ids.has(o.account))?.account ?? active.value[0]?.id ?? ''
}

export function useOperationEditor(saved: () => void) {
  const quick = computed(() => quickExpenses(book.value))
  const {
    open,
    start,
    submit,
    error,
    dirty,
  } = useEditor()
  const draft = ref<Draft>()
  const amount = ref('')
  const original = ref<Operation>()
  const accounts = computed(() =>
    choices(book.value.accounts.filter(a =>
      !a.archived
      || [original.value?.account, original.value?.to].includes(a.id))))
  const sources = ref<string[]>([])
  const available = computed(() => availableExpenses(sorted.value, draft.value?.id ?? ''))
  const expenses = computed(() => purchaseOptions(available.value.filter(o => o.date <= draft.value!.date)))
  function distribution() {
    if (draft.value?.type !== 'compensation')
      return

    return distribute(
      available.value,
      sources.value,
      draft.value.date,
      cents(amount.value),
      original.value?.allocations,
    )
  }
  const confirming = ref(false)
  function edit(o?: Operation, selected = '') {
    original.value = o
    sources.value = o?.allocations?.map(a => a.source) ?? []
    draft.value = o
      ? toDraft(o)
      : {
          id: crypto.randomUUID(),
          account: initialAccount(selected),
          type: 'expense',
          name: '',
          date: today(),
          amount: 0,
          category: '',
          to: '',
          refund: '',
        }
    amount.value = decimal(o?.amount ?? null)
    confirming.value = false
    start(() => [draft.value, amount.value, sources.value])
  }

  function operationName(o: Draft) {
    if (original.value || o.type !== 'expense' || o.name.trim())
      return o.name

    return book.value.categories.find(c => c.id === o.category)?.name ?? 'Расход'
  }

  async function commit() {
    await submit((s) => {
      const o = draft.value!
      const refund = o.type === 'refund' ? o.refund : ''
      const category = refund
        ? (s.operations.find(v => v.id === refund)?.category ?? '')
        : o.category
      const next: Operation = {
        ...o,
        ...storedKind(o.type),
        name: operationName(o),
        amount: cents(amount.value),
        refund,
        category: o.type === 'transfer' || o.type === 'unresolved' ? '' : category,
        to: o.type === 'transfer' ? o.to : '',
        ...distribution(),
      }

      if (next.bank && next.type === 'transfer') {
        check(!hasCounterpart(
          s.operations,
          next,
          next.bank.account,
        ), 'Возможный повтор. Согласуйте встречную запись на втором счёте.')
      }

      put(s.operations, next)
    })

    if (!open.value)
      saved()
  }
  function remove() {
    submit((s) => {
      s.operations = s.operations.filter(o => o.id !== draft.value?.id)
    })
  }

  return {
    quick,
    draft,
    amount,
    original,
    accounts,
    expenses,
    available,
    sources,
    confirming,
    edit,
    commit,
    remove,
    open,
    submit,
    options,
    types,
    today,
    busy,
    error,
    dirty,
  }
}
