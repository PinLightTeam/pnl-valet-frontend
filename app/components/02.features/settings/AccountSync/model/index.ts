import { onMounted, ref } from 'vue'
import { useApi } from '~/components/00.shared/composables/useApi'
import { walletApi } from '~/components/00.shared/services/wallet'

const storageKey = 'pnl-valet:guest-account'

export function useAccountSync() {
  const primaryId = ref('')
  const verified = ref(false)
  const count = ref(0)
  const busy = ref(false)
  const error = ref('')
  const api = walletApi(useApi())

  onMounted(() => {
    try {
      primaryId.value = localStorage.getItem(storageKey) ?? ''
    }
    catch {
      error.value = 'Настройки подключения недоступны.'
    }
  })

  async function connect() {
    if (busy.value)
      return
    busy.value = true
    verified.value = false
    error.value = ''
    try {
      const result = await api.verifyGuest(primaryId.value || undefined)
      localStorage.setItem(storageKey, result.primaryId)
      primaryId.value = result.primaryId
      count.value = result.accounts.length
      verified.value = true
    }
    catch (e) {
      error.value = e instanceof TypeError || e instanceof DOMException
        ? 'Не удалось связаться с API. Проверьте интернет и настройки cookie.'
        : e instanceof Error ? e.message : 'Не удалось проверить аккаунт.'
    }
    finally {
      busy.value = false
    }
  }

  function disconnect() {
    if (busy.value)
      return
    try {
      localStorage.removeItem(storageKey)
      primaryId.value = ''
      verified.value = false
      count.value = 0
      error.value = ''
    }
    catch {
      error.value = 'Не удалось отключить проверку аккаунта.'
    }
  }

  return { primaryId, verified, count, busy, error, connect, disconnect }
}
