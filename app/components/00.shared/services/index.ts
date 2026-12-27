import type { Ledger } from '../lib'
import { empty, validate } from '../lib'
import { extendCatalog } from '../lib/catalog'

export interface Repository {
  load: () => Promise<Ledger>
  save: (next: Ledger, expected: number, backup?: boolean) => Promise<Ledger>
}
export function localRepository(factory?: IDBFactory): Repository {
  function run(next?: Ledger, expected?: number, backup = false) {
    return new Promise<Ledger>((resolve, reject) => {
      const open = (factory ?? indexedDB).open('pnl-valet', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('ledger')
      open.onerror = () => reject(open.error)
      let blocked = false
      open.onblocked = () => {
        blocked = true
        reject(new Error('Закройте другие вкладки и повторите'))
      }
      open.onsuccess = () => {
        const db = open.result
        if (blocked)
          return db.close()
        db.onversionchange = () => db.close()
        const tx = db.transaction('ledger', 'readwrite')
        const store = tx.objectStore('ledger')
        const req = store.get('current')
        let result: Ledger
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => resolve(result)
        req.onsuccess = () => {
          try {
            result = validate(req.result === undefined ? empty() : req.result)
            if (!next) {
              const count = result.categories.length
              extendCatalog(result.categories, result.categoryTombstones?.ids)
              if (result.categories.length !== count) {
                store.put({
                  ...req.result,
                  categories: [...req.result.categories, ...result.categories.slice(count)],
                }, 'current')
              }
              return
            }
            if (expected !== result.revision) {
              throw new Error(
                'Данные изменены в другой вкладке. Обновите страницу.',
              )
            }
            if (backup)
              store.put(result, 'beforeRestore')
            result = validate({ ...next, revision: result.revision + 1 })
            extendCatalog(result.categories, result.categoryTombstones?.ids)
            store.put(result, 'current')
          }
          catch (e) {
            reject(e)
            tx.abort()
          }
        }
        db.close()
      }
    })
  }
  return { load: () => run(), save: run }
}
