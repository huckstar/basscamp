import {
  changed,
  fromGuest,
  hasWork,
  initialProgress,
  merge,
  shared,
  type Progress,
  type Shared,
} from './model'
import {
  accountMarker,
  type Access,
  type Account,
  reconcile,
  SyncError,
  forget,
} from './connection'

export const guestKey = 'basscamp-progress-v1'
const settingsKey = 'basscamp-device-settings-v1'
const cacheKey = (id: string) => 'basscamp-account-v1:' + id
export type SyncStatus =
  | 'guest'
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error'
  | 'expired'
  | 'limit'
type View = {
  progress: Progress
  account: Account | null
  status: SyncStatus
  dirty: boolean
  lastSync: number
  storageIssue: boolean
}
type Cache = { data: Shared; revision?: number; dirty: boolean; lastSync: number }
const same = (a: Shared, b: Shared) => JSON.stringify(a) === JSON.stringify(b)
const parse = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null')
const device = (p: Partial<Progress>) => ({
  reduced: p.reduced === true,
  latency: typeof p.latency === 'number' && Number.isFinite(p.latency) ? p.latency : 0,
})
export function guestProgress(): Progress {
  try {
    const p = parse(guestKey)
    const settings = device(parse(settingsKey) ?? p ?? {})
    if (!p?.lessons || !p?.days || !Array.isArray(p.saved))
      return { ...initialProgress(), ...settings }
    return { ...shared(p), ...settings }
  } catch {
    return initialProgress()
  }
}

export class ProgressStore {
  private listeners = new Set<() => void>()
  private state: View
  private revision?: number
  private inFlight?: Promise<void>
  private delay?: number
  private disposed = false
  private active = false
  constructor(
    private readonly access: Access | null = null,
    private readonly transport = reconcile,
  ) {
    const guest = guestProgress()
    this.state = {
      account: access ? { account: access.account, label: access.label } : null,
      status: access ? 'syncing' : 'guest',
      progress: access ? { ...initialProgress(), ...device(guest) } : guest,
      dirty: false,
      lastSync: 0,
      storageIssue: false,
    }
    if (access) {
      try {
        const cache: Cache = parse(cacheKey(access.account))
        if (cache?.data) {
          this.revision = cache.revision
          this.state.progress = { ...shared(cache.data), ...device(guest) }
          this.state.dirty = !!cache.dirty
          this.state.lastSync = cache.lastSync
        }
      } catch {
        this.state.storageIssue = true
      }
    }
  }
  snapshot = () => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private emit(patch: Partial<View>, save = false) {
    if (this.disposed) return
    this.state = { ...this.state, ...patch }
    if (save) this.persist()
    for (const listener of this.listeners) listener()
  }
  private persist() {
    const { progress, account, dirty, lastSync } = this.state
    try {
      if (account) {
        const entry: Cache = { revision: this.revision, data: shared(progress), dirty, lastSync }
        localStorage.setItem(cacheKey(account.account), JSON.stringify(entry))
      } else localStorage.setItem(guestKey, JSON.stringify(progress))
      localStorage.setItem(settingsKey, JSON.stringify(device(progress)))
      this.state.storageIssue = false
    } catch {
      this.state.storageIssue = true
    }
  }

  update = (patch: Partial<Progress>) => {
    const current = this.state.progress
    const next = changed(current, patch)
    const upload = !!this.access && !same(shared(current), shared(next))
    this.emit(
      { progress: next, ...(upload ? { dirty: true, status: 'pending' as const } : {}) },
      true,
    )
    if (upload) this.queue()
  }
  private queue() {
    if (!this.active || this.disposed) return
    window.clearTimeout(this.delay)
    this.delay = window.setTimeout(() => void this.sync(), 450)
  }
  importGuest = async (guest: Progress) => {
    const other = fromGuest(guest)
    if (!this.access || !hasWork(other)) return
    const next = merge(this.state.progress, other)
    this.emit(
      { progress: { ...next, ...device(this.state.progress) }, dirty: true, status: 'pending' },
      true,
    )
    await this.sync()
  }
  sync = (timeout?: number): Promise<void> => {
    if (this.inFlight) return this.inFlight
    if (!this.access || this.disposed) return Promise.resolve()
    window.clearTimeout(this.delay)
    this.inFlight = this.run(this.access, timeout).finally(() => {
      this.inFlight = undefined
      if (this.state.status === 'pending') this.queue()
    })
    return this.inFlight
  }
  private async run(access: Access, timeout?: number) {
    if (!navigator.onLine) {
      this.emit({ status: 'offline' })
      return
    }
    this.emit({ status: 'syncing' })
    try {
      // Each conflict returns the newest snapshot. Merge with *current* state
      // so practice completed while the network request ran is also retained.
      for (let attempt = 0; attempt < 4; attempt++) {
        const sent =
          this.state.dirty && this.revision !== undefined ? shared(this.state.progress) : undefined
        const result = await this.transport(access, this.revision, sent, timeout)
        if (this.disposed) return
        if (result.unchanged) {
          if (this.state.dirty) continue
          this.emit({ lastSync: Date.now(), status: 'synced' })
          return
        }
        const local = this.state.progress
        const remote = result.data ? shared(result.data) : null
        const joined = remote ? (this.state.dirty ? merge(local, remote) : remote) : shared(local)
        this.revision = result.revision
        const dirty = remote ? !same(joined, remote) : hasWork(joined)
        this.emit(
          {
            progress: { ...joined, ...device(local) },
            dirty,
            status: dirty ? 'pending' : 'synced',
            lastSync: dirty ? this.state.lastSync : Date.now(),
          },
          true,
        )
        if (!dirty) return
      }
      this.emit({ status: 'error' })
    } catch (error) {
      const status = error instanceof SyncError ? error.status : 0
      this.emit({
        status:
          status === 401
            ? 'expired'
            : status === 413
              ? 'limit'
              : navigator.onLine
                ? 'error'
                : 'offline',
      })
    }
  }
  start = () => {
    this.active = true
    if (!this.access) this.persist()
    const refresh = () => {
      if (!document.hidden && this.state.status !== 'expired') void this.sync()
    }
    const offline = () => {
      if (this.access) this.emit({ status: 'offline' })
    }
    const onHide = () => {
      if (this.state.dirty) void this.sync()
    }
    const visibility = () => {
      if (document.hidden) onHide()
      else refresh()
    }
    const otherTab = (e: StorageEvent) => {
      if (e.key === accountMarker && e.oldValue !== e.newValue) {
        this.disposed = true
        location.reload()
        return
      }
      const key = this.access ? cacheKey(this.access.account) : guestKey
      if (e.key !== key || !e.newValue) return
      try {
        const entry = JSON.parse(e.newValue)
        const data = this.access ? entry.data : entry
        if (!data?.lessons || !data?.days) return
        const old = shared(this.state.progress)
        const combined = merge(old, data)
        if (!same(old, combined)) {
          const progress = { ...combined, ...device(this.state.progress) }
          const dirty =
            !!this.access && (this.state.dirty || entry.dirty || !same(combined, shared(data)))
          this.emit({ progress, dirty }, !same(combined, shared(data)))
          if (dirty) this.queue()
        }
      } catch {
        /* Ignore incomplete storage events. */
      }
    }
    window.addEventListener('storage', otherTab)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', offline)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', onHide)
    const interval = this.access ? window.setInterval(refresh, 45_000) : undefined
    if (this.state.dirty) this.queue()
    return () => {
      this.active = false
      window.clearInterval(interval)
      window.clearTimeout(this.delay)
      window.removeEventListener('storage', otherTab)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', offline)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', visibility)
    }
  }

  // Keep pending offline work under its original account key. It must never
  // become guest work or be uploaded to a different user's profile.
  logout = async () => {
    if (!this.access) return
    this.disposed = true
    window.clearTimeout(this.delay)
    if (!this.state.dirty) localStorage.removeItem(cacheKey(this.access.account))
    await forget(this.access)
  }
}
