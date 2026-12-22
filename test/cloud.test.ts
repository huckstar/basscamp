import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type Database, progressAPI } from '../worker/progress'
import { API, HOME, PAGES, random, digest, linkReturn, loginPath } from '../src/cloud/protocol'
import { changed, fromGuest, initialProgress, merge, shared } from '../src/cloud/model'
import { credit, finishedDay, sectionCredit, stats } from '../src/progress'

describe('Cloud progress', () => {
  const day = '2026-11-18'
  const guest = initialProgress()
  it('combines different achievements while preserving a single daily award', () => {
    const a = credit(guest, 'dust', 'Listen', undefined, day).progress
    const b = credit(a, 'dust', 'Practice', undefined, day).progress
    const c = credit(a, 'army', 'Practice', undefined, day).progress
    const d = merge(b, c)
    expect(d.days[day]).toBe(25)
    expect(merge(c, b)).toEqual(d)
    expect(merge(d, b)).toEqual(d)
    expect(merge(d, d)).toEqual(d)
    const next = credit({ ...guest, ...d }, 'dust', 'Practice', undefined, '2026-11-19').progress
    expect(merge(next, c).days).toEqual({ [day]: 25, '2026-11-19': 10 })
    expect(stats({ ...guest, ...merge(next, c) }, new Date(2026, 10, 19)).streak).toBe(2)
  })
  it('keeps the latest day and goal and propagates bookmark removals', () => {
    const a = changed(
      guest,
      { saved: ['dust'], goal: 60, lastSong: 'dust', chapterDays: { dust: 4 } },
      110,
    )
    const b = changed(a, { saved: [], goal: 15, chapterDays: { dust: 2 } }, 120)
    const c = changed(
      a,
      { saved: ['dust', 'army'], lastSong: 'army', chapterDays: { dust: 4, army: 6 } },
      130,
    )
    expect(merge(c, b)).toMatchObject({
      saved: ['army'],
      goal: 15,
      chapterDays: { dust: 2, army: 6 },
      lastSong: 'army',
    })
    expect(merge(c, b)).toEqual(merge(b, c))
    expect(merge(merge(a, b), c)).toEqual(merge(a, merge(c, b)))
  })
  it('unions practiced bars and sections, keeping separate best scores and faster ties', () => {
    const a = {
      ...guest,
      phrases: { army: [2, 3] },
      lessons: {
        army: { passages: [0, 1], tap: { score: 88, speed: 0.8 }, mic: { score: 99, speed: 0.7 } },
      },
    }
    const b = {
      ...guest,
      phrases: { army: [3, 7] },
      lessons: {
        army: { passages: [2, 1], tap: { score: 88, speed: 1 }, mic: { score: 72, speed: 1 } },
      },
    }
    const p = merge(a, b)
    expect(p.phrases?.army).toEqual([2, 3, 7])
    expect(p.lessons.army).toEqual({
      passages: [0, 1, 2],
      tap: { score: 88, speed: 1 },
      mic: { score: 99, speed: 0.7 },
    })
    expect(sectionCredit({ ...guest, ...p }, 'army', 0, 3, 3).complete).toBe(true)
  })
  it('finishes a multi-section play-along split across two offline devices just once', () => {
    const id = 'dust-day4'
    const practice = credit(guest, id, 'Practice', undefined, day).progress
    const base = credit(practice, id, 'Lesson', undefined, day).progress
    const a = sectionCredit(base, id, 5, 7, 5, day).progress
    const b = sectionCredit(base, id, 5, 7, 7, '2026-11-19').progress
    const c = sectionCredit(b, id, 5, 7, 6, '2026-11-19').progress
    expect(merge(a, b).lessons[id].Jam).toBeUndefined()
    const complete = merge(a, c)
    expect(complete.lessons[id].Jam).toBe('2026-11-19')
    expect(finishedDay({ ...guest, ...complete }, 'dust', 3)).toBe(true)
    expect(complete.days).toEqual({ [day]: 15, '2026-11-19': 10 })
    expect(merge(c, a)).toEqual(complete)
    expect(merge(complete, c)).toEqual(complete)
    expect(merge(complete, a)).toEqual(complete)
    expect(merge(complete, complete)).toEqual(complete)
  })
  it('keeps the full-song pass separate from partial sections', () => {
    const parts = Array.from({ length: 14 }, (_, i) => i)
    const partial = { ...guest, lessons: { 'dust-day7': { passages: parts, lastPassage: day } } }
    expect(shared(partial).lessons['dust-day7'].Jam).toBeUndefined()
    expect(shared(partial).days).toEqual({})
  })
  it('preserves previously accumulated daily totals when importing old saves', () => {
    const a = fromGuest({
      ...guest,
      lastSong: 'army',
      saved: ['army'],
      days: { [day]: 95 },
      lessons: { army: { Listen: day } },
    })
    expect(merge(a, a).days[day]).toBe(95)
    expect(merge(a, shared(guest)).lastSong).toBe('army')
    expect(merge(a, shared(guest)).saved).toEqual(['army'])
  })
  it('allowlists fields and lesson IDs, excluding private device data', () => {
    const x = {
      ...guest,
      latency: 130,
      reduced: true,
      recording: 'secret',
      mic: 'secret',
      saved: ['dust', 'secret'],
      lessons: { dust: { Practice: day, track: 'secret' }, secret: { Listen: day } },
      phrases: { secret: [0], dust: [1] },
    }
    const out = JSON.stringify(shared(x))
    expect(out).not.toMatch(/secret|latency|reduced|recording/)
  })
})

describe('Authenticated progress API with a real SQLite database', () => {
  let db: DatabaseSync
  let binding: Database
  let now = Date.now()
  beforeEach(() => {
    db = new DatabaseSync(':memory:')
    db.exec(readFileSync('drizzle/0000_basscamp.sql', 'utf8'))
    const query = (
      sql: string,
      params: (string | number)[] = [],
    ): ReturnType<Database['prepare']> => ({
      bind: (...v) => query(sql, v),
      first: async <T>() => (db.prepare(sql).get(...params) ?? null) as T | null,
      run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...params).changes) } }),
    })
    binding = {
      prepare: query,
      batch: async (all) => {
        for (const q of all) await q.run()
        return []
      },
    }
    now = Date.now()
  })
  afterEach(() => db.close())
  async function api(data: unknown, user = 'alice', origin = HOME) {
    const request = new Request(HOME + API, {
      method: 'POST',
      headers: {
        Origin: origin,
        'Content-Type': 'text/plain',
        ...(user
          ? {
              'oai-authenticated-user-id': user,
              'oai-authenticated-user-email': user + '@test.invalid',
            }
          : {}),
      },
      body: JSON.stringify(data),
    })
    const res = await progressAPI(request, binding, now)
    return {
      status: res.status,
      headers: res.headers,
      body: (await res.json()) as Record<string, any>,
    }
  }
  const pages = (data: unknown) => api(data, '', PAGES)
  async function connect() {
    const { account } = (await api({ action: 'identity' })).body
    const verifier = random(),
      challenge = await digest(verifier)
    const { code } = (await api({ action: 'connect', challenge, account })).body
    return { account, verifier, challenge, code, action: 'exchange' }
  }
  it('allows only the two fixed origins and rejects anonymous access', async () => {
    const alien = await api({ action: 'identity' }, 'alice', 'https://example.net')
    expect(alien.status).toBe(403)
    expect(alien.headers.has('access-control-allow-origin')).toBe(false)
    expect((await api({ action: 'identity' }, '')).status).toBe(401)
    expect((await api({ action: 'read' }, 'alice', PAGES)).status).toBe(401)
    expect((await pages({ action: 'read' })).headers.get('access-control-allow-origin')).toBe(PAGES)
    expect((await api({ action: 'identity' })).headers.get('cache-control')).toContain('no-store')
    expect((await api({ action: 'identity' })).body.label).not.toContain('alice@')
  })
  it('binds a one-time code to its original browser and fixed destination', async () => {
    const c = await connect()
    expect(c.code).toHaveLength(64)
    expect(
      (await api({ action: 'connect', challenge: c.challenge, account: c.account }, 'bob')).status,
    ).toBe(401)
    expect(linkReturn(c.challenge, c.code)).toMatch(/^https:\/\/huckstar\.github\.io\/basscamp\/#/)
    expect(() => linkReturn('https://evil.invalid', c.code)).toThrow()
    expect(new URL(loginPath('link', c.challenge)).searchParams.get('return_to')).toBe(
      '/?bc_link=' + c.challenge,
    )
    expect((await pages({ ...c, verifier: random() })).status).toBe(401)
    const res = await pages(c)
    expect(res.body.grant).toHaveLength(64)
    expect(res.body.account).toBe(c.account)
    expect((await pages(c)).status).toBe(401)
    expect(JSON.stringify(db.prepare('SELECT * FROM devices').all())).not.toContain(res.body.grant)
  })
  it('expires codes and device grants and never uses a viewer-supplied ID', async () => {
    const c = await connect()
    now += 3 * 60_000
    expect((await pages(c)).status).toBe(401)
    const { grant, account } = (await pages(await connect())).body
    expect((await api({ action: 'read', account }, 'bob')).status).toBe(401)
    expect((await pages({ action: 'read', grant, account: random() })).status).toBe(401)
    expect((await pages({ action: 'read', grant, account })).status).toBe(200)
    now += 91 * 86400_000
    expect((await pages({ action: 'read', grant, account })).status).toBe(401)
  })
  it('syncs both directions, isolates accounts and rejects stale writes', async () => {
    const { grant, account } = (await pages(await connect())).body
    const data = credit(initialProgress(), 'dust', 'Lesson', undefined, '2026-01-01').progress
    const first = await api({ action: 'write', account, revision: 0, data })
    expect(first.body.revision).toBe(1)
    expect((await pages({ action: 'read', grant, account })).body.data).toEqual(shared(data))
    const next = changed(data, { saved: ['army'] })
    const stale = await pages({ action: 'write', grant, account, revision: 0, data: next })
    expect(stale.status).toBe(409)
    expect(stale.body.data).toEqual(shared(data))
    expect(
      (await pages({ action: 'write', grant, account, revision: 1, data: next })).body.revision,
    ).toBe(2)
    expect((await api({ action: 'read', account })).body.data.saved).toEqual(['army'])
    expect((await api({ action: 'read', account, revision: 2 })).body.unchanged).toBe(true)
    const bob = (await api({ action: 'identity' }, 'bob')).body.account
    expect((await api({ action: 'read', account: bob }, 'bob')).body.data).toBeNull()
    expect((await pages({ action: 'write', account: bob, grant, revision: 0, data })).status).toBe(
      401,
    )
    const stored = JSON.stringify(db.prepare('SELECT * FROM progress').all())
    expect(stored).not.toMatch(/alice|latency|reduced|recording/)
  })
  it('supports per-device logout and disconnecting other devices from Sites', async () => {
    const a = (await pages(await connect())).body,
      b = (await pages(await connect())).body
    const c = await connect()
    expect((await pages({ ...a, action: 'disconnectAll' })).status).toBe(403)
    expect((await pages({ ...a, action: 'disconnect' })).status).toBe(200)
    expect((await pages({ ...a, action: 'read' })).status).toBe(401)
    expect((await pages({ ...b, action: 'read' })).status).toBe(200)
    expect((await api({ action: 'disconnectAll', account: b.account })).status).toBe(200)
    expect((await pages({ ...b, action: 'read' })).status).toBe(401)
    expect((await pages(c)).status).toBe(401)
  })
})
