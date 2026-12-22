// Run after build:site, in the managed Sites checkout. The Pages build stays
// static and never includes server code, credentials or Cloudflare metadata.
import { build } from 'vite'
import { mkdir, readFile, writeFile, cp, readdir, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname } from 'node:path'
const metadata = JSON.parse(await readFile('.openai/hosting.json', 'utf8'))
if (!metadata.project_id || metadata.static || metadata.d1 !== 'DB')
  throw Error('Expected a Sites Worker with DB')
const mime = {
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
}
const files = {}
for (const file of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const path = (file.parentPath + '/' + file.name).replaceAll('\\', '/')
  const key = path.slice('dist'.length)
  const type = mime[extname(key)]
  if (!type || key === '/Basscamp.html' || !key.startsWith('/'))
    throw Error('Unexpected file in build: ' + key)
  const bytes = await readFile(path)
  if (key.startsWith('/audio/') || key.startsWith('/models/')) {
    files[key] = { type, hash: createHash('sha256').update(bytes).digest('hex') }
  } else files[key] = { type, data: bytes.toString('base64') }
}
if (!files['/index.html'] || !files['/models/umx-bass.bin']) throw Error('Incomplete client bundle')
await mkdir('dist/client', { recursive: true })
for (const name of ['audio', 'models']) await rename('dist/' + name, 'dist/client/' + name)
await mkdir('dist/.openai', { recursive: true })
await writeFile('dist/.openai/hosting.json', JSON.stringify(metadata, null, 2) + '\n')
await cp('drizzle', 'dist/drizzle', { recursive: true })
await build({
  configFile: false,
  publicDir: false,
  define: { __FILES__: JSON.stringify(files) },
  build: {
    outDir: 'dist/server',
    target: 'es2022',
    minify: true,
    lib: { entry: 'worker/index.ts', formats: ['es'], fileName: () => 'index.js' },
  },
})
