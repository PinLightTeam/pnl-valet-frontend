import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const output = fileURLToPath(new URL('../public/ocr/v7/', import.meta.url))
const engine = dirname(require.resolve('tesseract.js/package.json'))
const core = dirname(require.resolve('tesseract.js-core/package.json'))
const rus = dirname(require.resolve('@tesseract.js-data/rus/package.json'))
const eng = dirname(require.resolve('@tesseract.js-data/eng/package.json'))

mkdirSync(output, { recursive: true })
copyFileSync(join(engine, 'dist/worker.min.js'), join(output, 'worker.min.js'))

for (const variant of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) {
  for (const suffix of ['wasm.js', 'wasm']) {
    const name = `tesseract-core-${variant}.${suffix}`
    copyFileSync(join(core, name), join(output, name))
  }
}

copyFileSync(join(engine, 'LICENSE.md'), join(output, 'tesseract-LICENSE.md'))
copyFileSync(join(core, 'LICENSE'), join(output, 'core-LICENSE'))
copyFileSync(join(rus, '4.0.0_best_int/rus.traineddata.gz'), join(output, 'rus.traineddata.gz'))
copyFileSync(join(eng, '4.0.0_best_int/eng.traineddata.gz'), join(output, 'eng.traineddata.gz'))
