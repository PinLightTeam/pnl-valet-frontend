import { expect, it, vi } from 'vitest'
import { defineComponent, ref, toValue } from 'vue'
import { createDialogStore } from '../app/components/00.shared/stores/dialog'

const Content = defineComponent({ props: { name: { type: String, default: '' } } })

it('opens component dialogs in a reactive stack and closes the top first', () => {
  const store = createDialogStore()
  const closed = vi.fn()
  const title = ref('First')
  const first = store.open(
    Content,
    { name: 'one' },
    { title, onClose: () => closed('one') },
  )
  const second = store.open(
    Content,
    { name: 'two' },
    { closeOnOverlayClick: false, onClose: () => closed('two') },
  )
  expect(store.hasDialogs.value).toBe(true)
  expect(store.dialogs.value.map(d => d.id)).toEqual([first, second])
  expect(store.dialogs.value[0]?.component).toBe(Content)
  expect(store.dialogs.value[0]?.options.closeOnOverlayClick).toBe(true)
  expect(store.dialogs.value[1]?.options.closeOnOverlayClick).toBe(false)
  title.value = 'Updated'
  expect(toValue(store.dialogs.value[0]?.options.title)).toBe('Updated')
  store.close()
  expect(store.dialogs.value.map(d => d.id)).toEqual([first])
  expect(closed).toHaveBeenCalledExactlyOnceWith('two')
  store.destroy()
  expect(closed.mock.calls).toEqual([['two'], ['one']])
  expect(store.hasDialogs.value).toBe(false)
})

it('closes descendants with their parent but ignores stale ids', () => {
  const store = createDialogStore()
  const parent = store.open(Content, {})
  const nested = store.open(Content, {})
  store.close(parent)
  expect(store.dialogs.value).toEqual([])
  const next = store.open(Content, {})
  store.close(nested)
  expect(store.dialogs.value.map(d => d.id)).toEqual([next])
})
