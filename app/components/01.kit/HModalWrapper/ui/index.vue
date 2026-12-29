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
let unlockScroll: (() => void) | undefined

function syncScroll(locked: boolean) {
  if (locked && !unlockScroll) {
    const style = document.body.style
    const previous = {
      overflow: style.overflow,
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
    }
    const y = window.scrollY
    const path = route.fullPath
    const mobile = matchMedia('(pointer: coarse)').matches
    style.overflow = 'hidden'

    if (mobile) {
      style.position = 'fixed'
      style.top = `-${y}px`
      style.left = '0'
      style.right = '0'
    }

    unlockScroll = () => {
      Object.assign(style, previous)

      if (mobile && route.fullPath === path)
        window.scrollTo({ top: y, behavior: 'instant' })
    }
  }
  else if (!locked && unlockScroll) {
    unlockScroll()
    unlockScroll = undefined
  }
}

watch(
  () => rendered.value.length > 0,
  syncScroll,
  { flush: 'pre' },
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
