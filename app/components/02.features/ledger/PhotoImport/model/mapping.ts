import type { Ref } from 'vue'
import type { PhotoDraft } from './types'

export function useMapping(rows: Ref<PhotoDraft[]>) {
  function mappedAccount(hint: string) {
    const values = new Set(rows.value.flatMap(row => [
      ...(row.accountHint === hint ? [row.account] : []),
      ...(row.toHint === hint ? [row.to] : []),
    ]))

    return values.size === 1 ? [...values][0]! : ''
  }

  function mapAccount(hint: string, value: string) {
    for (const row of rows.value) {
      if (row.accountHint === hint)
        row.account = value

      if (row.toHint === hint)
        row.to = value
    }
  }

  return { mappedAccount, mapAccount }
}
