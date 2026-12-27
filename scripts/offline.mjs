import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = '.output/public'
const files = readdirSync(root, { recursive: true }).filter(
  file => /\.(?:html|js|css|woff2|json|svg)$/.test(file) && file !== 'sw.js',
)
const version = createHash('sha256')
for (const file of files)
  version.update(file).update(readFileSync(`${root}/${file}`))
const paths = files.map(file => `/${file}`)
const source = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  `${root}/sw.js`,
  source
    .replace('/* assets */', JSON.stringify(paths))
    .replace('BUILD_ID', version.digest('hex')),
)
