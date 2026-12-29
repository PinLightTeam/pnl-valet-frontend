import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import type { TestProject } from 'vitest/node'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import process from 'node:process'

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.gz': 'application/gzip',
}

function serveGuest(req: IncomingMessage, res: ServerResponse) {
  const guest = req.headers.cookie?.match(/(?:^|; )testGuest=([\w-]+)/)?.[1] ?? randomUUID()
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Set-Cookie': `testGuest=${guest}; Path=/api; HttpOnly; SameSite=Lax`,
  }).end(JSON.stringify([{
    id: guest,
    name: 'Основной',
    type: 'debit',
    currency: 'RUB',
    balance: 100,
    is_primary: true,
  }]))
}

async function serve(root: string) {
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)

      if (pathname === '/api/accounts' && req.method === 'GET')
        return serveGuest(req, res)

      const relative = pathname.endsWith('/') ? `${pathname}index.html` : pathname
      let file = resolve(root, `.${relative}`)

      if (!file.startsWith(root + sep)) {
        res.writeHead(403).end()

        return
      }

      if (!extname(file))
        file = resolve(file, 'index.html')

      const data = await readFile(file)
      res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(data)
    }
    catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(
      0,
      '127.0.0.1',
      resolve,
    )
  })
  const address = server.address()

  if (!address || typeof address === 'string')
    throw new Error('Could not start the browser test server')

  return { server, url: `http://127.0.0.1:${address.port}/` }
}

function close(server: Server) {
  return new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve())
    server.closeAllConnections()
  })
}

export default async function setup(project: TestProject) {
  if (process.env.VALET_URL) {
    const url = new URL(process.env.VALET_URL)

    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || !['http:', 'https:'].includes(url.protocol))
      throw new Error('VALET_URL must point to a local test server')

    const local = url.href.endsWith('/') ? url.href : `${url.href}/`
    project.provide('browserUrls', { primary: local, secondary: local })

    return
  }

  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production' }
  // All browser checks use a same-origin mocked API, never the production wallet.
  env.WALLET_API_URL = 'https://wallet.example/api'
  delete env.VITEST
  execFileSync(
    'bun',
    ['run', 'generate'],
    { stdio: 'inherit', env },
  )
  const root = resolve(env.VERCEL === '1' ? '.vercel/output/static' : '.output/public')
  const primary = await serve(root)

  try {
    const secondary = await serve(root)
    project.provide('browserUrls', { primary: primary.url, secondary: secondary.url })

    return async () => {
      await Promise.all([close(primary.server), close(secondary.server)])
    }
  }
  catch (error) {
    await close(primary.server)
    throw error
  }
}
