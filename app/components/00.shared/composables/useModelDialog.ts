import type { DialogOptions } from '../stores/dialog'
import { useDialogStore } from '../stores/dialog'

interface Model { open: Ref<boolean>, dirty?: Ref<boolean> }

export function openModelDialog<M extends Model>(
  component: Component,
  model: M,
  options: DialogOptions,
  props: Record<string, unknown> = {},
) {
  const store = useDialogStore()
  let stop: (() => void) | undefined
  const id = store.open(
    component,
    { model, ...props },
    {
      ...options,
      dirty: options.dirty ?? model.dirty ?? false,
      onClose() {
        stop?.()
        model.open.value = false
        options.onClose?.()
      },
    },
  )
  stop = watch(
    model.open,
    (visible) => {
      if (!visible)
        store.close(id)
    },
    { flush: 'sync' },
  )

  return id
}
