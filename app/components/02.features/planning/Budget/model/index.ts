import { useEditor } from '~/components/00.shared/composables'
import { decimal, money, periodReport } from '~/components/00.shared/lib'
import { book, sorted } from '~/components/00.shared/stores'

export function useBudget() {
  const {
    start: startEditor,
    open,
    submit,
    error,
    dirty,
  } = useEditor()
  const income = computed(() => sorted.value.filter(o => o.type === 'income'))
  const id = ref('')
  const budget = ref('')
  const reserve = ref('')
  function select(value: string) {
    id.value = value
    const plan = book.value.plans.find(p => p.id === value)
    budget.value = decimal(plan?.budget ?? null)
    reserve.value = decimal(plan?.reserve ?? 0)
  }
  function start() {
    startEditor(() => [id.value, budget.value, reserve.value])
  }
  const months = computed(() => {
    const result = new Map<
      string,
      { budget: number, reserve: number, actual: number }
    >()

    for (const p of book.value.plans) {
      const key = income.value.find(o => o.id === p.id)!.date.slice(0, 7)
      const row = result.get(key) ?? {
        budget: 0,
        reserve: 0,
        actual: periodReport(sorted.value.filter(o => o.date.startsWith(key))).expenses,
      }
      row.budget += p.budget
      row.reserve += p.reserve
      result.set(key, row)
    }

    return Array.from(result)
  })
  const confirming = ref(false)
  function remove() {
    submit((s) => {
      s.plans = s.plans.filter(p => p.id !== id.value)
    })
  }

  return {
    start,
    income,
    id,
    budget,
    reserve,
    select,
    months,
    confirming,
    remove,
    open,
    submit,
    error,
    dirty,
    book,
    money,
  }
}
