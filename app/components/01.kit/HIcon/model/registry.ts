import { addCollection, getIcon } from '@iconify/vue'
import still from './app-static.json'
import app from './app.json'

let registered = false
export function localIcon(prefix: string, name: string) {
  if (!registered) {
    addCollection(app)
    addCollection(still)
    registered = true
  }

  return getIcon(`${prefix}:${name}`) ?? getIcon('app-static:info') ?? { body: '', width: 24, height: 24 }
}
