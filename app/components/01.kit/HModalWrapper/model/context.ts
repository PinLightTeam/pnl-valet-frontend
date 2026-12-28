import type { InjectionKey } from 'vue'
import { inject } from 'vue'

export const modalCloseKey: InjectionKey<() => void> = Symbol('modal-close')

export function useModalClose() {
  const close = inject(modalCloseKey)
  if (!close)
    throw new Error('Modal content must be rendered by HModalWrapper')
  return close
}
