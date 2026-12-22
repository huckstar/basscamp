// Test-only transport for sync_browser.py. It has no network listener. All
// simulated identities and the in-memory database live inside this process.
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { build } from 'vite'

const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'silent',
  build: { write: false, target: 'es2022', lib: { entry: 'worker/progress.ts', formats: ['es'] } },
})
const js = Buffer.from((Array.isArray(result) ? result[0] : result).output[0].code).toString(
  'base64',
)
const { progressAPI } = await import('data:text/javascript;base64,' + js)
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_basscamp.sql', 'utf8'))
const prepare = (sql, params = []) => ({
  bind: (...values) => prepare(sql, values),
  first: async () => db.prepare(sql).get(...params) ?? null,
  run: async () => ({ meta: db.prepare(sql).run(...params) }),
})
const binding = {
  prepare,
  batch: async (queries) => {
    for (const q of queries) await q.run()
  },
}
for await (const line of createInterface({ input: process.stdin })) {
  const { url, origin, user, body } = JSON.parse(line)
  const headers = { 'Content-Type': 'text/plain', Origin: origin }
  if (user) {
    headers['oai-authenticated-user-id'] = user
    headers['oai-authenticated-user-email'] = user + '@example.invalid'
  }
  const res = await progressAPI(new Request(url, { method: 'POST', headers, body }), binding)
  console.log(
    JSON.stringify({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body: await res.text(),
    }),
  )
}
db.close()
