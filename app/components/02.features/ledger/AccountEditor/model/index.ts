import type { Account } from '~/components/00.shared/lib'
import { useEditor } from '~/components/00.shared/composables'
import {
  cents,
  decimal,
  kinds,
  options,
  put,
  today,
} from '~/components/00.shared/lib'
import { busy } from '~/components/00.shared/stores'

export function useAccountEditor() {
  const {
    open,
    start,
    submit,
    error,
    dirty,
  } = useEditor()
  const draft = ref<Account>()
  const opening = ref('')
  const limit = ref('')
  const editing = ref(false)
  const confirming = ref(false)
  function edit(a?: Account) {
    editing.value = !!a
    draft.value = a
      ? { ...a }
      : {
          id: crypto.randomUUID(),
          name: '',
          kind: 'debit',
          opening: null,
          date: today(),
          limit: 0,
          archived: false,
        }
    opening.value = decimal(a?.opening ?? null)

    if (a?.kind === 'credit')
      opening.value = decimal(a.opening === null ? null : -a.opening)

    limit.value = decimal(a?.limit ?? null)
    confirming.value = false
    start(() => [draft.value, opening.value, limit.value])
  }

  function commit() {
    submit((s) => {
      const a = draft.value!
      const credit = a.kind === 'credit'
      put(s.accounts, {
        ...a,
        opening:
        opening.value === '' ? null : cents(opening.value) * (credit ? -1 : 1),
        limit: credit ? cents(limit.value) : 0,
      })
    })
  }
  function remove() {
    submit((s) => {
      s.accounts = s.accounts.filter(a => a.id !== draft.value?.id)
    })
  }

  return {
    draft,
    opening,
    limit,
    editing,
    confirming,
    edit,
    commit,
    remove,
    open,
    submit,
    options,
    kinds,
    today,
    busy,
    error,
    dirty,
  }
}
