<script setup lang="ts">
import type { DialogEntry } from '~/components/00.shared/stores/dialog'
import { useDialogStore } from '~/components/00.shared/stores/dialog'
import { confirmDiscard } from '../model/confirm'
import Panel from './Panel.vue'

const { dialogs, destroy } = useDialogStore()
const rendered = shallowRef<{ entry: DialogEntry, closing: boolean }[]>([])

watch(
  dialogs,
  (entries) => {
    const ids = new Set(entries.map(entry => entry.id))
    const existing = new Set(rendered.value.map(row => row.entry.id))
    rendered.value = [
      ...rendered.value.map(row => ({ ...row, closing: !ids.has(row.entry.id) })),
      ...entries.filter(entry => !existing.has(entry.id)).map(entry => ({ entry, closing: false })),
    ]
  },
  { immediate: true, flush: 'sync' },
)

function finish(id: number) {
  rendered.value = rendered.value.filter(row => row.entry.id !== id)
}
const route = useRoute()
const router = useRouter()
const removeGuard = router.beforeEach(() => {
  if (dialogs.value.some(entry => toValue(entry.options.dirty)))
    return confirmDiscard()

  return true
})
let previousOverflow: string | undefined

function syncScroll(locked: boolean) {
  if (locked && previousOverflow === undefined) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  else if (!locked && previousOverflow !== undefined) {
    document.body.style.overflow = previousOverflow
    previousOverflow = undefined
  }
}

watch(
  () => rendered.value.length > 0,
  syncScroll,
  { flush: 'post' },
)
watch(() => route.fullPath, destroy)
onBeforeUnmount(() => {
  removeGuard()
  destroy()
  syncScroll(false)
})
</script>

<template>
  <teleport to="body">
    <panel
      v-for="row in rendered"
      :key="row.entry.id"
      :entry="row.entry"
      :closing="row.closing"
      @closed="finish"
    />
  </teleport>
</template>
