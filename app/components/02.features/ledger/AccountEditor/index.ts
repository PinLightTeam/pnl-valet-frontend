import type { Account } from '~/components/00.shared/lib'
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useAccountEditor } from './model'
import AccountEditor from './ui/AccountEditor.vue'

export function openAccountEditor(account?: Account) {
  const model = useAccountEditor()
  model.edit(account)

  return openModelDialog(
    AccountEditor,
    model,
    { title: account ? 'Изменить счёт' : 'Новый счёт' },
  )
}
