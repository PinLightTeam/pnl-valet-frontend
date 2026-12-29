import type { Operation } from '~/components/00.shared/lib'
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useOperationEditor } from './model'
import OperationEditor from './ui/OperationEditor.vue'

export function openOperationEditor(
  operation?: Operation,
  selected = '',
  onSaved = () => {},
) {
  const model = useOperationEditor(onSaved)
  model.edit(operation, selected)

  return openModelDialog(
    OperationEditor,
    model,
    { title: operation ? 'Изменить операцию' : 'Новая операция' },
    { onSaved },
  )
}
