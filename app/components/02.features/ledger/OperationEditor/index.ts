import type { Operation } from '~/components/00.shared/lib'
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useOperationEditor } from './model'
import { useAddOperation } from './model/add'
import AddOperation from './ui/AddOperation.vue'
import OperationEditor from './ui/OperationEditor.vue'

export function openOperationEditor(
  operation?: Operation,
  selected = '',
  onSaved = () => {},
) {
  if (!operation) {
    const flow = useAddOperation(selected, onSaved)

    return openModelDialog(
      AddOperation,
      flow,
      {
        title: flow.title,
        width: flow.width,
        onClose: () => {
          flow.photo.stop()
          flow.pdf.stop()
        },
      },
    )
  }

  const model = useOperationEditor(onSaved)
  model.edit(operation, selected)

  return openModelDialog(
    OperationEditor,
    model,
    { title: 'Изменить операцию' },
  )
}
