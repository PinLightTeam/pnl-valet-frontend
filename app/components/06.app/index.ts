import { book, connect, load } from '../00.shared/stores'
import { watchKeyboardViewport } from './keyboard'

export function useInit() {
  let stopViewport: (() => void) | undefined
  let disconnect: (() => void) | undefined
  const systemLight = ref(false)
  let preference: MediaQueryList | undefined
  function updateSystemTheme() {
    systemLight.value = preference?.matches ?? false
  }
  const themeColor = computed(() => book.value.theme === 'light' || (book.value.theme === 'system' && systemLight.value)
    ? '#f4f3f8'
    : '#111116')
  useHead(computed(() => ({
    htmlAttrs: {
      'data-hui-theme': book.value.theme,
      'data-hui-accent': book.value.accent,
    },
    meta: [{ name: 'theme-color', content: themeColor.value }],
  })))
  onMounted(() => {
    stopViewport = watchKeyboardViewport()
    preference = matchMedia('(prefers-color-scheme: light)')
    updateSystemTheme()
    preference.addEventListener('change', updateSystemTheme)
    disconnect = connect()
    load()
  })
  onUnmounted(() => {
    preference?.removeEventListener('change', updateSystemTheme)
    disconnect?.()
    stopViewport?.()
  })
}
