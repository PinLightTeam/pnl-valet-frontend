import type { AllowedComponentProps, Component, MaybeRefOrGetter, VNodeProps } from 'vue'
import { computed, shallowRef } from 'vue'

type ComponentProps<C extends Component> = C extends new (...args: never[]) => { $props: infer P }
  ? Omit<P, keyof VNodeProps | keyof AllowedComponentProps>
  : Record<string, unknown>

export interface DialogOptions {
  title?: MaybeRefOrGetter<string>
  width?: MaybeRefOrGetter<string>
  height?: string
  dirty?: MaybeRefOrGetter<boolean>
  headerModal?: boolean
  closeable?: boolean
  closeOnOverlayClick?: boolean
  onClose?: () => void
}

const defaults = {
  title: '',
  width: '440px',
  height: 'auto',
  dirty: false,
  headerModal: true,
  closeable: true,
  closeOnOverlayClick: true,
}

export interface DialogEntry {
  id: number
  component: Component
  props: Record<string, unknown>
  options: Required<Omit<DialogOptions, 'onClose'>> & Pick<DialogOptions, 'onClose'>
}

export function createDialogStore() {
  const dialogs = shallowRef<DialogEntry[]>([])
  const hasDialogs = computed(() => dialogs.value.length > 0)
  let sequence = 0

  function open<C extends Component>(
    component: C,
    props: ComponentProps<C>,
    options: DialogOptions = {},
  ) {
    const id = ++sequence
    dialogs.value = [...dialogs.value, { id, component, props, options: { ...defaults, ...options } } as DialogEntry]

    return id
  }

  function close(id = dialogs.value.at(-1)?.id) {
    const index = dialogs.value.findIndex(dialog => dialog.id === id)

    if (index < 0)
      return

    const removed = dialogs.value.slice(index)
    dialogs.value = dialogs.value.slice(0, index)

    for (const dialog of removed.reverse())
      dialog.options.onClose?.()
  }

  function destroy() {
    if (dialogs.value.length)
      close(dialogs.value[0]?.id)
  }

  return {
    dialogs,
    hasDialogs,
    open,
    close,
    destroy,
  }
}

// The application is client-side only; component references are never serialized.
const dialogStore = createDialogStore()
export const useDialogStore = () => dialogStore
