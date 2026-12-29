import type { SelectOption } from './types'

export function optionLabel(options: SelectOption[], values: string[]) {
  if (values.length > 1)
    return `Выбрано: ${values.length}`

  return options.find(option => option.value === values[0])?.label
}
