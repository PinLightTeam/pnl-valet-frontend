import { computed, ref } from 'vue'
import { useEditor } from '~/components/00.shared/composables'
import { decimal, money, spent } from '~/components/00.shared/lib'
import { book, error, sorted } from '~/components/00.shared/stores'

export function useBudget() {
  const { start, open, submit } = useEditor()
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
        actual: sorted.value.reduce(
          (sum, o) => sum + (o.date.startsWith(key) ? spent(o) : 0),
          0,
        ),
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

  return { start, income, id, budget, reserve, select, months, confirming, remove, open, submit, error, book, money }
}
