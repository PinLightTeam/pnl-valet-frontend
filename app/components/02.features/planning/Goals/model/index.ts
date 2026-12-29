import type { Goal } from '~/components/00.shared/lib'
import {
  accountName,
  choices,
  useEditor,
} from '~/components/00.shared/composables'
import {
  allocate,
  cents,
  free,
  funded,
  money,
} from '~/components/00.shared/lib'
import { active, book } from '~/components/00.shared/stores'

export function useGoals() {
  const savings = computed(() =>
    active.value.filter(a => a.kind === 'savings' && a.opening !== null))
  const {
    start,
    open,
    submit,
    error,
    dirty,
  } = useEditor()
  const draft = ref<Goal>()
  const amount = ref('')
  const canCommit = computed(() => {
    try {
      return cents(amount.value) > 0
    }
    catch {
      return false
    }
  })
  function edit(g?: Goal) {
    draft.value = g ?? {
      id: crypto.randomUUID(),
      name: '',
      account: savings.value[0]?.id ?? '',
      target: 0,
      deadline: '',
      entries: [],
    }
    amount.value = ''
    start(() => [draft.value, amount.value])
  }
  function commit(sign: number) {
    if (!canCommit.value)
      return

    submit((s) => {
      const g = draft.value!
      const value = cents(amount.value)

      if (value <= 0)
        throw new Error('Введите положительную сумму')

      if (g.target) {
        allocate(
          s,
          s.goals.find(item => item.id === g.id)!,
          value * sign,
        )
      }
      else {
        s.goals.push({ ...g, target: value, entries: [] })
      }
    })
  }

  return {
    savings,
    draft,
    amount,
    canCommit,
    edit,
    commit,
    open,
    submit,
    error,
    dirty,
    book,
    choices,
    money,
    accountName,
    free,
    funded,
  }
}
