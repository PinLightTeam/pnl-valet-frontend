import { book, connect, load } from '../00.shared/stores'

export function useInit() {
  let disconnect: (() => void) | undefined
  onMounted(() => {
    disconnect = connect()
    load()
  })
  onUnmounted(() => disconnect?.())
  watchEffect(() => {
    if (import.meta.client) {
      document.documentElement.dataset.huiTheme = book.value.theme
      document.documentElement.dataset.huiAccent = book.value.accent
    }
  })
}
