import { useDialogStore } from '~/components/00.shared/stores/dialog'
import DiscardConfirmation from '../ui/DiscardConfirmation.vue'

let pending: Promise<boolean> | undefined

export function confirmDiscard() {
  if (pending)
    return pending

  const store = useDialogStore()
  pending = new Promise<boolean>((resolve) => {
    let accepted = false
    const id = store.open(
      DiscardConfirmation,
      {
        onContinue: () => store.close(id),
        onDiscard: () => {
          if (store.dialogs.value.at(-1)?.id !== id)
            return

          accepted = true
          store.close(id)
        },
        onFinished() {
          pending = undefined
          resolve(accepted)
        },
      },
      {
        title: 'Закрыть без сохранения?',
        width: '380px',
      },
    )
  })

  return pending
}
