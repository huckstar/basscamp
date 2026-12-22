import {
  HOME,
  PAGES,
  PAGES_PATH,
  API,
  validSecret,
  digest,
  random,
  loginPath,
  linkReturn,
} from './protocol'
import type { Shared } from './model'

export type Account = { account: string; label: string }
export type Access = Account & { grant?: string }
export type Snapshot = {
  account: string
  revision: number
  updated: number
  data?: Shared | null
  unchanged?: boolean
}
export const onPages = () =>
  location.origin === PAGES &&
  (location.pathname === PAGES_PATH || location.pathname === PAGES_PATH + 'index.html')
export const supported = () => location.origin === HOME || onPages()
const active = 'basscamp-signed-in-v1'
const pending = 'basscamp-sign-in-v1'
export const accountMarker = active

export class SyncError extends Error {
  constructor(public status: number) {
    super('Basscamp sync ' + status)
  }
}
async function send(action: string, args: object = {}, timeout = 12_000) {
  if (!supported()) throw new SyncError(403)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeout)
  try {
    const body = JSON.stringify({ action, ...args })
    const res = await fetch(HOME + API, {
      method: 'POST',
      cache: 'no-store',
      credentials: onPages() ? 'omit' : 'same-origin',
      redirect: 'error',
      referrerPolicy: 'origin',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
      signal: controller.signal,
      keepalive: action === 'write' && body.length < 55_000,
    })
    if (!res.ok && res.status !== 409) throw new SyncError(res.status)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function reconcile(
  access: Access,
  revision?: number,
  data?: Shared,
  timeout?: number,
): Promise<Snapshot> {
  const result = await send(
    data ? 'write' : 'read',
    { account: access.account, grant: access.grant, revision, data },
    timeout,
  )
  if (
    result.account !== access.account ||
    !Number.isSafeInteger(result.revision) ||
    (!result.unchanged && result.data === undefined)
  )
    throw new SyncError(502)
  return result
}

// Only the Pages deployment keeps a site-specific grant. Keep it out of
// localStorage, all URLs, the public repository and all course snapshots.
function deviceGrant(id: string, next?: string | null): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('basscamp-device-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('connections')
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Browser storage unavailable'))
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('connections', next === undefined ? 'readonly' : 'readwrite')
      const table = tx.objectStore('connections')
      const work =
        next === undefined ? table.get(id) : next === null ? table.delete(id) : table.put(next, id)
      tx.oncomplete = () => {
        db.close()
        resolve(next === undefined ? work.result : undefined)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}

export async function restoreAccess(): Promise<Access | null> {
  if (!supported()) return null
  const saved = JSON.parse(localStorage.getItem(active) ?? 'null')
  if (!validSecret(saved?.account) || typeof saved.label !== 'string') return null
  const grant = onPages() ? await deviceGrant(saved.account) : undefined
  if (onPages() && !validSecret(grant)) throw new SyncError(401)
  return { account: saved.account, label: saved.label, grant }
}
export async function remember(access: Access) {
  if (access.grant) await deviceGrant(access.account, access.grant)
  localStorage.setItem(active, JSON.stringify({ account: access.account, label: access.label }))
}
export async function forget(access: Access) {
  localStorage.removeItem(active)
  if (access.grant) {
    const revoke = send('disconnect', { grant: access.grant }, 4000).catch(() => null)
    await deviceGrant(access.account, null).catch(() => {})
    await revoke
  }
}
export const disconnectAll = async (account: string) => {
  await send('disconnectAll', { account })
}

type Pending = { state: string; verifier: string; start: number; play: string | null }
export async function prepareLogin() {
  if (!supported()) throw new SyncError(403)
  const verifier = random(),
    state = await digest(verifier)
  const entry: Pending = {
    state,
    verifier,
    start: Date.now(),
    play: new URL(location.href).searchParams.get('play'),
  }
  sessionStorage.setItem(pending, JSON.stringify(entry))
  return loginPath(onPages() ? 'link' : 'login', state)
}

export type Return = {
  step: 'link' | 'login' | 'exchange' | 'cancel'
  state: string
  code?: string
}
export function returning(): Return | null {
  if (!supported()) return null
  const url = new URL(location.href),
    params = url.searchParams
  const fragment = new URLSearchParams(url.hash.slice(1))
  let result: Return | null = null
  if (onPages() && fragment.has('bc_state')) {
    result = {
      step: fragment.has('bc_cancel') ? 'cancel' : 'exchange',
      state: fragment.get('bc_state')!,
      code: fragment.get('bc_code') ?? undefined,
    }
  } else if (!onPages()) {
    if (params.has('bc_link')) result = { step: 'link', state: params.get('bc_link')! }
    else if (params.has('bc_login')) result = { step: 'login', state: params.get('bc_login')! }
  }
  if (result) {
    // Strip short-lived return data before any content or external links render.
    history.replaceState(null, '', location.pathname)
    if (!validSecret(result.state)) throw new SyncError(400)
  }
  return result
}
export async function finishLogin(result: Return) {
  const entry: Pending | null = JSON.parse(sessionStorage.getItem(pending) ?? 'null')
  if (
    !entry ||
    entry.state !== result.state ||
    Date.now() - entry.start > 20 * 60_000 ||
    !validSecret(entry.verifier) ||
    (await digest(entry.verifier)) !== result.state
  )
    throw new SyncError(400)
  sessionStorage.removeItem(pending)
  if (entry.play && /^[a-z0-9-]{1,32}$/.test(entry.play))
    history.replaceState(null, '', location.pathname + '?play=' + entry.play)
  if (result.step === 'cancel') return null
  if (result.step === 'login' && !onPages()) return identify()
  if (result.step !== 'exchange' || !validSecret(result.code) || !onPages())
    throw new SyncError(400)
  const access: Access = await send('exchange', { verifier: entry.verifier, code: result.code })
  if (
    !validSecret(access.account) ||
    !validSecret(access.grant) ||
    typeof access.label !== 'string'
  )
    throw new SyncError(401)
  return access
}
export async function identify(): Promise<Account> {
  const info = await send('identity')
  if (!validSecret(info.account) || typeof info.label !== 'string') throw new SyncError(401)
  return { account: info.account, label: info.label }
}
export async function approveLink(state: string, account: string) {
  const result = await send('connect', { challenge: state, account })
  if (!validSecret(result.code)) throw new SyncError(401)
  location.replace(linkReturn(state, result.code))
}
