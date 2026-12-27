import type { Operation } from '~/components/00.shared/lib'
import { computed, ref } from 'vue'
import { choices, useEditor } from '~/components/00.shared/composables'
import {
  cents,
  decimal,
  money,
  options,
  put,
  today,
  types,
} from '~/components/00.shared/lib'
import {
  active,
  book,
  busy,
  error,
  sorted,
} from '~/components/00.shared/stores'

import { quickExpenses } from './quick'

function initialAccount(selected: string) {
  const ids = new Set(active.value.map(a => a.id))
  if (ids.has(selected))
    return selected
  return book.value.operations.find(o => ids.has(o.account))?.account ?? active.value[0]?.id ?? ''
}

export function useOperationEditor(saved: () => void) {
  const quick = computed(() => quickExpenses(book.value))
  const { open, start, submit } = useEditor()
  const draft = ref<Operation>()
  const amount = ref('')
  const original = ref<Operation>()
  const accounts = computed(() =>
    choices(
      book.value.accounts.filter(
        a =>
          !a.archived
          || [original.value?.account, original.value?.to].includes(a.id),
      ),
    ),
  )
  const expenses = computed(() =>
    sorted.value
      .filter(o => o.type === 'expense')
      .map(o => ({
        value: o.id,
        label: [o.date, o.name, money(o.amount)].join(' · '),
      })),
  )
  const confirming = ref(false)
  function edit(o?: Operation, selected = '') {
    original.value = o
    draft.value = o
      ? { ...o }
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
    start()
  }

  function operationName(o: Operation) {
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
      put(s.operations, {
        ...o,
        name: operationName(o),
        amount: cents(amount.value),
        refund,
        category: o.type === 'transfer' ? '' : category,
        to: o.type === 'transfer' ? o.to : '',
      })
    })
    if (!open.value)
      saved()
  }
  function remove() {
    submit((s) => {
      s.operations = s.operations.filter(o => o.id !== draft.value?.id)
    })
  }

  return { quick, draft, amount, original, accounts, expenses, confirming, edit, commit, remove, open, submit, options, types, today, busy, error }
}
