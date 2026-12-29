import { balance, creditStatus, periodReport, today } from '~/components/00.shared/lib'
import { active, book, sorted } from '~/components/00.shared/stores'

export function useHome() {
  const month = computed(() =>
    sorted.value.filter(o => o.date.startsWith(today().slice(0, 7))))
  function total(...kinds: string[]) {
    const accounts = active.value.filter(a => kinds.includes(a.kind))

    if (accounts.some(a => a.opening === null))
      return null

    return accounts.reduce((n, a) => n + (a.kind === 'credit' ? creditStatus(book.value, a).debt! : balance(book.value, a)!), 0)
  }
  const report = computed(() => periodReport(month.value))
  const income = computed(() => report.value.income)
  const expenses = computed(() => report.value.expenses)
  const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(new Date())
  const viewport = window.matchMedia('(max-width: 560px)')
  const mobile = ref(viewport.matches)
  function updateLayout() {
    mobile.value = viewport.matches
  }
  viewport.addEventListener('change', updateLayout)
  onUnmounted(() => viewport.removeEventListener('change', updateLayout))

  const selected = ref('')
  const key = 'pnl-valet.hide-balance'
  const hidden = ref(false)

  try {
    hidden.value = localStorage.getItem(key) === 'true'
  }
  catch { /* Storage can be disabled. */ }

  function toggle() {
    hidden.value = !hidden.value

    try {
      localStorage.setItem(key, String(hidden.value))
    }
    catch { /* Keep the preference in memory. */ }
  }

  const cards = computed(() => active.value.map(a => ({
    ...a,
    value: balance(book.value, a),
  })))
  const overall = computed(() => cards.value.some(a => a.value === null)
    ? null
    : cards.value.reduce((sum, a) => sum + a.value!, 0))

  return {
    total,
    report,
    income,
    expenses,
    monthName,
    mobile,
    selected,
    hidden,
    toggle,
    cards,
    overall,
  }
}
