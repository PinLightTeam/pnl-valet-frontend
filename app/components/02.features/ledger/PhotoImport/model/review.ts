import type { Ref } from 'vue'
import type { useEditor } from '../../../../00.shared/composables'
import type { PhotoDraft } from './types'
import { computed, ref, watch } from 'vue'
import { prepareImport } from '../../../../00.shared/lib/import'
import { book, describe } from '../../../../00.shared/stores'
import { useGroups } from './groups'
import { movementIndex, pdfDuplicates, rowIssue, toOperation } from './operations'

interface Review {
  pdf: boolean
  account: Ref<string>
  rows: Ref<PhotoDraft[]>
  recognizing: Ref<boolean>
  editor: ReturnType<typeof useEditor>
}

export function useReview({
  pdf,
  account,
  rows,
  recognizing,
  editor,
}: Review) {
  const { open, submit, error } = editor
  const selected = computed(() => rows.value.filter(row => row.selected))
  const confirmed = ref(false)

  const index = computed(() => pdf ? movementIndex(book.value) : undefined)
  const repeats = computed(() => pdf ? pdfDuplicates(rows.value, account.value) : undefined)
  // Selection changes affect batch repeats, not the validation of every individual draft.
  const cached = new WeakMap<PhotoDraft, Ref<string>>()
  const empty = new Set<string>()
  function issue(row: PhotoDraft) {
    if (!pdf) {
      return rowIssue(
        row,
        account.value,
        book.value,
        rows.value,
      )
    }

    if (repeats.value?.has(row.id) && !row.allowDuplicate)
      return 'Подтвердите возможный повтор'

    let result = cached.get(row)

    if (!result) {
      result = computed(() => rowIssue(
        row,
        account.value,
        book.value,
        rows.value,
        empty,
        index.value,
      ))
      cached.set(row, result)
    }

    return result.value
  }

  const { persist, ...batch } = useGroups(
    rows,
    account,
    issue,
  )
  function keepReady() {
    for (const row of selected.value.filter(issue))
      row.selected = false
  }

  const hasIssues = computed(() => selected.value.some(issue))
  const preview = computed(() => {
    if (!selected.value.length || hasIssues.value)
      return {}

    try {
      const additions = selected.value.map(row => toOperation(
        row,
        account.value,
        book.value,
        index.value,
      ))

      const plan = prepareImport(book.value, additions)

      if (pdf) {
        const affected = new Set(additions.flatMap(item => [item.account, item.to]))
        plan.changes = book.value.accounts.flatMap(before => affected.has(before.id)
          ? [{ before, after: plan.next.accounts.find(item => item.id === before.id)! }]
          : [])
      }

      return { plan }
    }
    catch (e) {
      return { conflict: describe(e) }
    }
  })

  // Traverse the whole draft only while a balance confirmation is active.
  watch(
    confirmed,
    (
      enabled,
      _,
      onCleanup,
    ) => {
      if (enabled) {
        onCleanup(watch(
          [rows, account, () => book.value.revision],
          () => {
            confirmed.value = false
          },
          { deep: true, flush: 'sync' },
        ))
      }
    },
    { flush: 'sync' },
  )

  const canSave = computed(() => !!preview.value.plan && (!preview.value.plan.changes.length || confirmed.value))

  async function commit() {
    const plan = preview.value.plan

    if (!plan || !canSave.value || recognizing.value)
      return false

    const importing = selected.value
    error.value = ''
    await submit((ledger) => {
      ledger.accounts = plan.next.accounts
      ledger.operations = plan.next.operations
    })

    if (pdf && !open.value)
      persist(importing)

    return !open.value
  }

  return {
    ...batch,
    selected,
    confirmed,
    repeats,
    issue,
    hasIssues,
    preview,
    keepReady,
    canSave,
    commit,
  }
}
