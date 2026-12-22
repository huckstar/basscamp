import { digest, HOME, PAGES, validSecret, random } from '../src/cloud/protocol'
import { merge, shared, type Shared } from '../src/cloud/model'

interface Result {
  meta: { changes: number }
}
interface Query {
  bind(...values: (number | string)[]): Query
  first<T>(): Promise<T | null>
  run(): Promise<Result>
}
export interface Database {
  prepare(sql: string): Query
  batch(queries: Query[]): Promise<unknown>
}
type Link = { account: string; label: string }
type RecordRow = { revision: number; data: string; updated: number }
const maxBytes = 1_000_000
const linkLifetime = 2 * 60_000
const deviceLifetime = 90 * 24 * 60 * 60_000
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const json = (body: unknown, status: number, origin: string) => {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  })
  if (origin === PAGES) {
    headers.set('Access-Control-Allow-Origin', PAGES)
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Content-Type')
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers })
}

// Read at most the documented limit, including for requests without Content-Length.
async function bodyOf(req: Request) {
  if (!req.body || Number(req.headers.get('content-length')) > maxBytes) return null
  const reader = req.body.getReader(),
    decoder = new TextDecoder()
  let body = '',
    size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    body += decoder.decode(value, { stream: true })
  }
  try {
    return JSON.parse(body + decoder.decode()) as unknown
  } catch {
    return null
  }
}

function displayHint(email: string, account: string) {
  const [name, host] = email.split('@')
  return name && host
    ? name.slice(0, 2) + '•••@' + host.slice(0, 1) + '•••'
    : 'Player ' + account.slice(0, 6)
}

// Dispatch authenticates the Sites visitor. Pages never sees ChatGPT cookies,
// OAuth tokens, emails or user IDs. Its revocable grant only covers this API.
export async function progressAPI(req: Request, db: Database, now = Date.now()): Promise<Response> {
  const origin = req.headers.get('Origin') ?? ''
  const reply = (body: unknown, status = 200) => json(body, status, origin)
  const deny = () => reply({ error: 'Sign in again to sync this browser.' }, 401)
  const invalid = () => reply({ error: 'Invalid sync request.' }, 400)
  const forbidden = () => reply({ error: 'This request is not allowed.' }, 403)
  if (origin !== HOME && origin !== PAGES) return forbidden()
  if (req.method === 'OPTIONS') return reply(null, 204)
  if (req.method !== 'POST') return reply({ error: 'Use POST.' }, 405)
  if (!/^(text\/plain|application\/json)(;|$)/i.test(req.headers.get('content-type') ?? ''))
    return invalid()
  try {
    const body = await bodyOf(req)
    if (!record(body)) return invalid()
    const { action } = body
    let account: string,
      label: string | undefined,
      grantHash = ''
    if (origin === HOME) {
      const user = req.headers.get('oai-authenticated-user-id')
      if (!user) return deny()
      account = await digest('basscamp-progress-v1:' + user)
      label = displayHint(req.headers.get('oai-authenticated-user-email') ?? '', account)
      if (action === 'identity') return reply({ account, label })
      if (action === 'connect') {
        if (body.account !== account) return deny()
        if (!validSecret(body.challenge)) return invalid()
        const code = random()
        await db.batch([
          db
            .prepare('DELETE FROM connections WHERE expires <= ? OR (account=? AND challenge=?)')
            .bind(now, account, body.challenge),
          db.prepare('DELETE FROM devices WHERE expires <= ?').bind(now),
          db
            .prepare(
              'INSERT INTO connections(code_hash,challenge,account,label,expires) VALUES(?,?,?,?,?)',
            )
            .bind(await digest(code), body.challenge, account, label, now + linkLifetime),
        ])
        return reply({ code })
      }
      if (action === 'disconnectAll') {
        if (body.account !== account) return deny()
        await db.batch([
          db.prepare('DELETE FROM devices WHERE account=?').bind(account),
          db.prepare('DELETE FROM connections WHERE account=?').bind(account),
        ])
        return reply({ ok: true })
      }
    } else {
      if (action === 'exchange') {
        if (!validSecret(body.code) || !validSecret(body.verifier)) return invalid()
        // The code is consumed exactly once and only by the browser that began
        // the link. A copied URL alone cannot give anyone access.
        const link = await db
          .prepare(
            'DELETE FROM connections WHERE code_hash=? AND challenge=? AND expires>? RETURNING account,label',
          )
          .bind(await digest(body.code), await digest(body.verifier), now)
          .first<Link>()
        if (!link) return deny()
        const grant = random()
        await db
          .prepare('INSERT INTO devices(grant_hash,account,expires) VALUES(?,?,?)')
          .bind(await digest(grant), link.account, now + deviceLifetime)
          .run()
        return reply({ grant, account: link.account, label: link.label })
      }
      if (!validSecret(body.grant)) return deny()
      grantHash = await digest(body.grant)
      if (action === 'disconnect') {
        await db.prepare('DELETE FROM devices WHERE grant_hash=?').bind(grantHash).run()
        return reply({ ok: true })
      }
      const grant = await db
        .prepare('SELECT account FROM devices WHERE grant_hash=? AND expires>?')
        .bind(grantHash, now)
        .first<{ account: string }>()
      if (!grant) return deny()
      account = grant.account
    }
    if (action !== 'read' && action !== 'write') return forbidden()
    // The account in the payload is a mismatch guard, never an identity source.
    if (body.account !== account) return deny()
    const load = () =>
      db
        .prepare('SELECT revision,data,updated FROM progress WHERE account=?')
        .bind(account)
        .first<RecordRow>()
    const row = await load()
    const revision = row?.revision ?? 0
    const snapshot = (r: RecordRow | null, status = 200) =>
      reply(
        {
          account,
          revision: r?.revision ?? 0,
          updated: r?.updated ?? 0,
          data: r ? JSON.parse(r.data) : null,
        },
        status,
      )
    if (action === 'read') {
      if (body.revision === revision)
        return reply({ account, revision, unchanged: true, updated: row?.updated ?? 0 })
      return snapshot(row)
    }
    if (body.revision !== revision) return snapshot(row, 409)
    if (
      !record(body.data) ||
      !record(body.data.lessons) ||
      !record(body.data.days) ||
      !Array.isArray(body.data.saved) ||
      typeof body.data.lastSong !== 'string'
    )
      return invalid()
    const incoming = shared(body.data as Shared)
    const data = row ? merge(JSON.parse(row.data), incoming) : incoming
    const serialized = JSON.stringify(data)
    if (serialized.length > maxBytes - 4096)
      return reply({ error: 'Progress storage limit reached.' }, 413)
    if (row && row.data === serialized) return snapshot(row)
    // Conditional writes prevent simultaneous devices from replacing each other.
    // A losing client merges the current snapshot and retries.
    const result = row
      ? await db
          .prepare(
            'UPDATE progress SET revision=revision+1,data=?,updated=? WHERE account=? AND revision=?',
          )
          .bind(serialized, now, account, revision)
          .run()
      : await db
          .prepare(
            'INSERT INTO progress(account,revision,data,updated) VALUES(?,1,?,?) ON CONFLICT(account) DO NOTHING',
          )
          .bind(account, serialized, now)
          .run()
    if (!result.meta.changes) return snapshot(await load(), 409)
    return reply({ account, revision: revision + 1, updated: now, data })
  } catch {
    // Never log requests. They can contain a one-time link or a device grant.
    return reply({ error: 'Sync is temporarily unavailable.' }, 503)
  }
}
