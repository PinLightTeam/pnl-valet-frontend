import type { Ref } from 'vue'
import type { Rule } from './rules'
import type { PhotoDraft } from './types'
import { computed, ref, watch } from 'vue'
import { book, error } from '../../../../00.shared/stores'
import { assignRule, classifier, readRules, ruleKey, writeRules } from './rules'

export function reusable(row: PhotoDraft, rule: Rule) {
  if (rule.type === 'transfer')
    return row.pdf?.internal !== undefined

  return ['income', 'expense'].includes(rule.type) && rule.type === row.pdf?.kind
}

export function useGroups(
  rows: Ref<PhotoDraft[]>,
  account: Ref<string>,
  issue: (row: PhotoDraft) => string,
) {
  const enabled = ref(true)
  const warning = ref('')
  const pending = new Map<string, Rule>()
  const mapped = new Set<string>()
  watch(
    account,
    () => {
      pending.clear()

      if (!rows.value[0]?.pdf)
        return

      for (const row of rows.value) {
        if (!mapped.has(row.id))
          continue

        assignRule(row, { type: row.pdf!.kind ?? '', target: '' })
        row.selected = false
      }

      initialize(rows.value)
      warning.value = 'Счёт изменён. Проверьте назначения строк заново.'
    },
    { flush: 'sync' },
  )
  const groups = computed(() => {
    const map = new Map<string, PhotoDraft[]>()

    for (const row of rows.value) {
      const key = row.pdf?.key

      if (!key || row.pdf?.blocked)
        continue

      const list = map.get(key) ?? []
      list.push(row)
      map.set(key, list)
    }

    return [...map.values()].sort((a, b) => b.length - a.length)
  })
  function choose(list: PhotoDraft[] = rows.value) {
    for (const row of list)
      row.selected = false

    const valid = list.filter(row => !issue(row))

    for (const row of valid)
      row.selected = true

    for (const row of valid.filter(issue))
      row.selected = false
  }
  function initialize(list: PhotoDraft[]) {
    pending.clear()
    mapped.clear()
    warning.value = ''
    let rules = new Map<string, Rule>()

    if (enabled.value) {
      try {
        rules = readRules()
      }
      catch {
        warning.value = 'Локальные правила недоступны. Проверьте хранилище браузера.'
      }
    }

    const classify = classifier(
      book.value,
      account.value,
      rules,
    )

    for (const row of list) {
      classify(row)

      if (rules.has(ruleKey(row, account.value)))
        mapped.add(row.id)
    }

    rows.value = list
    choose()
  }
  function safeGroup(list: PhotoDraft[], rule: Rule) {
    const pdf = list[0]?.pdf

    if (!pdf?.key || !rule.type || list.some(row => row.pdf?.key !== pdf.key))
      return false

    const sources = ['refund', 'compensation']

    return !sources.includes(pdf.kind ?? '') || sources.includes(rule.type) || rule.type === 'unresolved'
  }
  function apply(
    list: PhotoDraft[],
    rule: Rule,
    remember: boolean,
  ) {
    if (!safeGroup(list, rule))
      return

    const first = list[0]!
    const key = ruleKey(first, account.value)
    pending.delete(key)

    if (remember && enabled.value && rule.target && reusable(first, rule))
      pending.set(key, rule)

    for (const row of list) {
      mapped.add(row.id)
      assignRule(row, rule)
    }

    choose(list)
  }
  function persist(list: PhotoDraft[]) {
    if (!enabled.value || !pending.size)
      return

    try {
      const rules = readRules()

      for (const row of list) {
        const key = ruleKey(row, account.value)
        const rule = pending.get(key)

        if (rule && rule.type === row.type && rule.target === (row.category || row.account || row.to))
          rules.set(key, rule)
      }

      writeRules(rules)
    }
    catch {
      error.value = 'Операции импортированы. Не удалось сохранить правила на устройстве.'
    }
  }
  function clearRules() {
    pending.clear()

    try {
      writeRules(new Map())
      warning.value = 'Правила удалены. Для обновления предложений прочитайте PDF заново.'
    }
    catch {
      warning.value = 'Не удалось удалить правила.'
    }
  }

  return {
    groups,
    choose,
    initialize,
    apply,
    persist,
    enabled,
    warning,
    clearRules,
  }
}
