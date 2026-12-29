import type { Ledger } from '../lib'
import { computed, ref, shallowRef } from 'vue'
import {
  book,
  save,
  sorted,
} from '../stores'

export function choices(list: { id: string, name: string }[]) {
  return list.map(v => ({ value: v.id, label: v.name }))
}
export function title(id: string) {
  const list = book.value.categories
  const c = list.find(v => v.id === id)

  return (
    (c?.parent ? `${list.find(v => v.id === c.parent)?.name} / ` : '')
    + (c?.name ?? '')
  )
}
export function accountName(id: string) {
  return book.value.accounts.find(a => a.id === id)?.name
}
export function useEditor() {
  const open = ref(false)
  const error = ref('')
  const reader = shallowRef<() => unknown>()
  const baseline = ref('')
  const dirty = computed(() => open.value && !!reader.value && JSON.stringify(reader.value()) !== baseline.value)
  let revision = 0
  function start(read?: () => unknown) {
    reader.value = read
    baseline.value = JSON.stringify(read?.()) ?? ''
    revision = book.value.revision
    error.value = ''
    open.value = true
  }
  async function submit(change: (s: Ledger) => void) {
    if (await save(
      change,
      revision,
      false,
      error,
    )) {
      open.value = false
    }
  }

  return {
    open,
    start,
    submit,
    error,
    dirty,
  }
}
export function usePeriod() {
  const account = ref('')
  const from = ref('')
  const until = ref('')
  const rows = computed(() =>
    sorted.value.filter(o =>
      (!account.value
        || o.account === account.value
        || o.to === account.value)
      && o.date >= from.value
      && (!until.value || o.date < until.value)))

  return { account, from, until, rows }
}
