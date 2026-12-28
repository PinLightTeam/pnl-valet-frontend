import { createApiClient } from '../services/fetch'

export function useApi() {
  return createApiClient(
    useRuntimeConfig().public.walletApiBase,
    (path, options) => $fetch(path, options),
  )
}
