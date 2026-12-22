// Vite produces one local ES module with all components. Embed it and the
// static assets to also support opening the course from a local HTML file.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const read = (file, encoding = 'utf8') => readFileSync(join(dist, file), encoding)
const base64 = (file) => read(file, 'base64')
let html = read('index.html')
const samples = Object.fromEntries(
  readdirSync(join(dist, 'audio'))
    .filter((f) => f.endsWith('.mp3'))
    .map((file) => [file.split('.')[0], base64('audio/' + file)]),
)
for (const file of ['kernel.wasm', 'umx-bass.bin']) samples[file] = base64('models/' + file)
const script = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if (!script || !style) throw new Error('Expected one script and one stylesheet in the build.')
const css = read(style[1]).replace(
  /url\(["']?(?:\.\/)?([^()"']+\.woff2)["']?\)/g,
  (_, file) => 'url(data:font/woff2;base64,' + base64('assets/' + file) + ')',
)
const js = read(script[1]).replace(/<\/script/gi, '<\\/script')
const notices = read('credits.txt').replace(/--/g, '—')
html = html
  .replace(/\.\/record\.svg/, 'data:image/svg+xml;base64,' + base64('record.svg'))
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace(
    script[0],
    () =>
      '<script type="module">window.basscampSounds=' + JSON.stringify(samples) + ';\n' + js + '</script>',
  )
  .replace('</body>', () => '<!--\n' + notices + '\n-->\n</body>')
writeFileSync(join(dist, 'Basscamp.html'), html)
console.log(
  'Self-contained course written to dist/Basscamp.html (' +
    (Buffer.byteLength(html) / 1e6).toFixed(2) +
    ' MB)',
)
