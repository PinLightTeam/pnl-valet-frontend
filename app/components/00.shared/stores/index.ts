import type { Ledger } from '../lib'
import { computed, ref, shallowRef } from 'vue'
import { empty } from '../lib'
import { localRepository } from '../services'

const repo = localRepository()
export const book = shallowRef(empty())
export const ready = ref(false)
export const busy = ref(false)
export const error = ref('')
export const active = computed(() =>
  book.value.accounts.filter(a => !a.archived))
export const sorted = computed(() =>
  book.value.operations.toSorted((a, b) => b.date.localeCompare(a.date)))
export function describe(e: unknown) {
  return e instanceof Error && !(e instanceof DOMException)
    ? e.message
    : 'Хранилище недоступно. Проверьте разрешения и свободное место.'
}
let channel: BroadcastChannel | undefined
export async function load() {
  error.value = ''

  try {
    const data = await repo.load()

    if (data.revision >= book.value.revision)
      book.value = data

    ready.value = true
  }
  catch (e) {
    error.value = describe(e)
  }
}
export function connect() {
  if (typeof BroadcastChannel === 'undefined')
    return

  channel = new BroadcastChannel('pnl-valet')
  channel.onmessage = () => load()

  return () => channel?.close()
}
export async function save(
  change: (s: Ledger) => void,
  expected = book.value.revision,
  backup = false,
  errorTarget = error,
) {
  if (busy.value)
    return false

  busy.value = true
  errorTarget.value = ''

  try {
    const draft = structuredClone(book.value)
    change(draft)
    book.value = await repo.save(
      draft,
      expected,
      backup,
    )
    channel?.postMessage('refresh')

    return true
  }
  catch (e) {
    errorTarget.value = describe(e)

    return false
  }
  finally {
    busy.value = false
  }
}
