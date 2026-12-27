import { onMounted, onUnmounted, watchEffect } from 'vue'
import { book, connect, load, offlineError } from '../00.shared/stores'

export function useInit() {
  let disconnect: (() => void) | undefined
  onMounted(() => {
    disconnect = connect()
    load()
    if (!import.meta.dev && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        offlineError.value = true
      })
    }
  })
  onUnmounted(() => disconnect?.())
  watchEffect(() => {
    if (import.meta.client) {
      document.documentElement.dataset.huiTheme = book.value.theme
      document.documentElement.dataset.huiAccent = book.value.accent
    }
  })
}
