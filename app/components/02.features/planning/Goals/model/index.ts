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
import { active, book, error } from '~/components/00.shared/stores'

export function useGoals() {
  const savings = computed(() =>
    active.value.filter(a => a.kind === 'savings' && a.opening !== null))
  const { start, open, submit } = useEditor()
  const draft = ref<Goal>()
  const amount = ref('')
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
    start()
  }
  function commit(sign: number) {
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
    edit,
    commit,
    open,
    submit,
    error,
    book,
    choices,
    money,
    accountName,
    free,
    funded,
  }
}
