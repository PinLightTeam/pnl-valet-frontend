import type { ComponentsDir } from 'nuxt/schema'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function findComponentDirs(startPath: string): ComponentsDir[] {
  const entries = readdirSync(startPath, { withFileTypes: true })

  if (entries.some(entry => entry.isFile() && entry.name === 'index.ts')
    && entries.some(entry => entry.isDirectory() && entry.name === 'ui')) {
    return [{
      path: startPath,
      pathPrefix: false,
      pattern: 'index.ts',
      extensions: ['ts'],
    }]
  }

  return entries
    .filter(entry => entry.isDirectory())
    .flatMap(entry => findComponentDirs(resolve(startPath, entry.name)))
}

export const componentsConfig = {
  dirs: findComponentDirs(fileURLToPath(new URL('../app/components/01.kit', import.meta.url))),
}

export const componentsWatch = [/^components\/01\.kit\/(?:[^/]+\/)*H[^/]+\/index\.ts$/]
