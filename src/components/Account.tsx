import { useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  Cloud,
  CloudCheck,
  CloudOff,
  RefreshCw,
  LockKeyhole,
  LogIn,
  LogOut,
  Music2,
  ShieldCheck,
} from 'lucide-react'
import { Dialog } from './Layout'
import { Logo } from './Artwork'
import { digest, HOME, linkReturn, loginPath, signOutPath } from '../cloud/protocol'
import {
  approveLink,
  disconnectAll,
  finishLogin,
  identify,
  onPages,
  prepareLogin,
  remember,
  restoreAccess,
  returning,
  supported,
  SyncError,
} from '../cloud/connection'
import { guestProgress, ProgressStore, type SyncStatus } from '../cloud/store'
import { hasWork, shared, type Progress } from '../cloud/model'
import { resumeDay, stats } from '../progress'
import { songs } from '../music/course'
import type { Studio } from '../useStudio'

function SyncArt() {
  return (
    <div className="sync-art" aria-hidden="true">
      <svg
        viewBox="0 0 360 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="translate(45 22) rotate(-5 61 40)">
          <rect x="5" y="0" width="111" height="70" rx="9" fill="#fffefa" />
          <rect x="13" y="8" width="95" height="54" rx="4" fill="#bea6ff" />
          <path d="M0 70h121v4q-2 7-11 7H11Q2 81 0 74Z" fill="#fffefa" />
          <path d="M48 70v4h26v-4" fill="#ffdb58" />
          <g className="sync-vinyl">
            <circle cx="60" cy="35" r="21" fill="#1b191a" />
            <circle cx="60" cy="35" r="10" fill="#ff6948" />
            <circle cx="60" cy="35" r="2" fill="#fffefa" stroke="none" />
            <path d="M46 33q1-9 11-12m17 16q-1 10-11 12" stroke="#fffefa" strokeWidth="2" />
          </g>
        </g>
        <path d="M171 66q32 32 66 3" strokeDasharray="1 8" strokeWidth="4" />
        <g className="sync-note" transform="translate(189 23)">
          <path d="M7 27V6l23-4v20" strokeWidth="4" />
          <path d="M7 12l23-4" />
          <ellipse cx="1" cy="28" rx="7" ry="5" fill="#ff6948" transform="rotate(-20 1 28)" />
          <ellipse cx="24" cy="23" rx="7" ry="5" fill="#ff6948" transform="rotate(-20 24 23)" />
        </g>
        <g transform="translate(253 18) rotate(9 24 44)">
          <rect x="0" y="0" width="49" height="86" rx="10" fill="#fffefa" />
          <rect x="6" y="10" width="37" height="63" rx="4" fill="#79e2ac" strokeWidth="2" />
          <path d="M18 5h13m-10 74h7" strokeWidth="2.5" />
          <path d="m14 42 7 7 14-16" strokeWidth="5" />
        </g>
        <path
          d="M26 46v14m-7-7h14m295 9v14m-7-7h14M151 8v10m-5-5h10M231 94v9m-5-4h10"
          strokeWidth="2.5"
        />
      </svg>
    </div>
  )
}

function LoginLink() {
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    prepareLogin()
      .then((link) => {
        if (alive) setUrl(link)
      })
      .catch(() => {
        if (alive) setError(true)
      })
    return () => {
      alive = false
    }
  }, [])
  if (error)
    return (
      <p role="alert" className="error">
        Sign-in needs browser storage. Allow site data, then try again.
      </p>
    )
  if (!url)
    return (
      <button disabled className="solid-button wide">
        Preparing sign-in…
      </button>
    )
  return (
    <a className="solid-button wide cloud-login" href={url} target="_top">
      <LogIn size={20} /> Sign in with ChatGPT
    </a>
  )
}

export function SignIn({ studio: s }: { studio: Studio }) {
  return (
    <Dialog
      title="Keep your place"
      name="account-dialog"
      eyebrow="BASSCAMP ACCOUNT"
      close={() => s.open(null)}
    >
      <SyncArt />
      <p>Sign in with the same ChatGPT account on your phone, computer and both Basscamp sites.</p>
      <ul className="sync-benefits">
        <li>
          <Check /> Resume the last song and day you picked.
        </li>
        <li>
          <Check /> Keep your XP, streak, scores and saved songs.
        </li>
        <li>
          <Check /> Practice offline and sync when you reconnect.
        </li>
      </ul>
      <div className="private-note">
        <LockKeyhole />{' '}
        <span>
          Mic audio, recordings and device settings stay here. You choose whether to add guest
          progress.
        </span>
      </div>
      <LoginLink />
      <button className="account-skip" onClick={() => s.open(null)}>
        {s.course.cloud.account ? 'Go back' : 'Continue as guest'}
      </button>
    </Dialog>
  )
}

function GateCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="sync-gate">
      <div className="gate-brand">
        <Logo />
      </div>
      <section className="paper gate-card">
        <SyncArt />
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  )
}

type GuestSave = { guest: Progress; tag: string; mark: string }

async function guestSave(account: string, automatic: boolean): Promise<GuestSave | null> {
  const guest = guestProgress()
  if (!hasWork(guest)) return null
  const tag = 'basscamp-import-v1:' + account
  const mark = await digest(JSON.stringify(shared(guest)))
  const previous = localStorage.getItem(tag)
  if (previous === 'merged:' + mark || (automatic && previous === mark)) return null
  return { guest, tag, mark }
}

function rememberChoice(save: GuestSave, include: boolean) {
  try {
    localStorage.setItem(save.tag, (include ? 'merged:' : '') + save.mark)
  } catch {
    /* The next sign-in will ask again. */
  }
}

type Screen =
  | { kind: 'loading' }
  | { kind: 'ready'; store: ProgressStore }
  | { kind: 'link'; state: string; label: string; account: string }
  | { kind: 'decide'; store: ProgressStore; save: GuestSave }
  | { kind: 'problem'; message: string; retryLink?: string; store?: ProgressStore }

async function begin(): Promise<Screen> {
  if (!supported()) return { kind: 'ready', store: new ProgressStore() }
  const result = returning()
  if (result?.step === 'link') {
    // Never show or accept the connection confirmation inside an embedding site.
    if (window.top !== window.self) throw new SyncError(403)
    try {
      const owner = await identify()
      return { kind: 'link', state: result.state, label: owner.label, account: owner.account }
    } catch (error) {
      if (error instanceof SyncError && error.status === 401) {
        return {
          kind: 'problem',
          message: 'Sign in to connect your progress on GitHub Pages.',
          retryLink: loginPath('link', result.state),
        }
      }
      throw error
    }
  }
  const access = result ? await finishLogin(result) : await restoreAccess()
  if (!access) return { kind: 'ready', store: new ProgressStore() }
  const store = new ProgressStore(access)
  if (result) await remember(access)
  await store.sync(result ? 12_000 : 4500)
  const view = store.snapshot()
  if (view.status === 'expired') {
    return {
      kind: 'problem',
      message:
        'Your connection has expired or your account changed. Sign in again to pick up your progress.',
      store,
    }
  }
  if (result) {
    const save = await guestSave(access.account, true)
    if (save) return { kind: 'decide', store, save }
  }
  return { kind: 'ready', store }
}

export function AccountGate({ children }: { children: (store: ProgressStore) => ReactNode }) {
  const [screen, setScreen] = useState<Screen>({ kind: 'loading' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    begin()
      .then(setScreen)
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'SecurityError') {
          setScreen({ kind: 'ready', store: new ProgressStore() })
          return
        }
        setScreen({
          kind: 'problem',
          message:
            e instanceof SyncError && [400, 401].includes(e.status)
              ? 'The sign-in link expired or was opened in a different browser. Start again here.'
              : 'We couldn’t connect to your account. Check your network and allow browser storage, then retry.',
        })
      })
  }, [])
  if (screen.kind === 'ready') return children(screen.store)
  if (screen.kind === 'loading')
    return (
      <div className="app-start" role="status">
        <Logo />
        <span>Opening Basscamp…</span>
      </div>
    )
  if (screen.kind === 'problem')
    return (
      <GateCard title="Sign in again">
        <p role="alert">{screen.message}</p>
        {screen.retryLink ? (
          <a className="solid-button wide" target="_top" href={screen.retryLink}>
            Sign in with ChatGPT
          </a>
        ) : (
          <LoginLink />
        )}
        <button
          className="account-skip"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            if (screen.store) await screen.store.logout().catch(() => {})
            if (screen.retryLink) {
              location.replace(HOME + '/')
              return
            }
            setScreen({ kind: 'ready', store: new ProgressStore() })
          }}
        >
          Continue as guest
        </button>
      </GateCard>
    )
  if (screen.kind === 'link')
    return (
      <GateCard title="Connect your progress">
        <div className="account-hint">
          <ShieldCheck size={18} /> Signed in as {screen.label}
        </div>
        <p>
          Allow Basscamp at <strong>huckstar.github.io/basscamp</strong> to read and save your
          learning progress in this browser?
        </p>
        <p className="fine-print">
          This connection lasts 90 days. You can sign out anytime. It has no access to your ChatGPT
          chats, recordings or microphone.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          className="solid-button wide"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await approveLink(screen.state, screen.account)
            } catch {
              setBusy(false)
              setError('The connection failed. Please try again.')
            }
          }}
        >
          <Cloud size={20} />
          {busy ? 'Connecting…' : 'Connect GitHub Pages'}
        </button>
        <a className="account-skip" href={linkReturn(screen.state)}>
          Cancel and return
        </a>
      </GateCard>
    )
  const { store, save } = screen
  const { guest } = save,
    totals = stats(guest)
  async function choose(include: boolean) {
    setBusy(true)
    if (include) await store.importGuest(save.guest)
    rememberChoice(save, include)
    setScreen({ kind: 'ready', store })
  }
  return (
    <GateCard title="Bring your practice along?">
      <div className="account-hint">
        <ShieldCheck size={18} /> Signed in as {store.snapshot().account?.label}
      </div>
      <p>This browser has guest progress. Add it now or merge it later from your profile.</p>
      <div className="import-totals">
        <strong>{totals.total} XP</strong>
        <span>
          {totals.studied} {totals.studied === 1 ? 'day' : 'days'} complete
        </span>
        <span>
          {guest.saved.length} saved {guest.saved.length === 1 ? 'song' : 'songs'}
        </span>
      </div>
      <p className="fine-print">
        Merging keeps your best scores and counts a matching daily step once. Your original guest
        copy stays in this browser.
      </p>
      <button disabled={busy} className="solid-button wide" onClick={() => void choose(true)}>
        <CloudCheck size={20} />
        {busy ? 'Saving…' : 'Merge guest progress'}
      </button>
      <button disabled={busy} className="account-skip" onClick={() => void choose(false)}>
        Keep guest progress separate
      </button>
    </GateCard>
  )
}

const labels: Record<SyncStatus, string> = {
  guest: 'Guest mode',
  pending: 'Saving changes…',
  syncing: 'Syncing…',
  synced: 'Synced',
  offline: 'Offline',
  error: 'Sync paused',
  expired: 'Sign in again',
  limit: 'Sync storage full',
}

export function ProfileSync({ studio: s }: { studio: Studio }) {
  const { cloud, sync, logout } = s.course
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState<'signout' | 'disconnect' | 'merge' | null>(null)
  const [save, setSave] = useState<GuestSave | null>(null)
  const { account, status, lastSync, dirty } = cloud
  useEffect(() => {
    let current = true
    if (account) {
      guestSave(account.account, false)
        .then((pending) => {
          if (current) setSave(pending)
        })
        .catch(() => {})
    }
    return () => {
      current = false
    }
  }, [account])
  if (!supported())
    return (
      <p className="small-note">
        This copy saves progress locally.{' '}
        <a href={HOME + '/'} target="_blank" rel="noreferrer">
          Open the online course
        </a>{' '}
        to sign in on multiple devices.
      </p>
    )
  if (!account)
    return (
      <section className="profile-cloud guest-cloud">
        <div className="cloud-text">
          <Cloud size={23} />
          <div>
            <h3>Sync your progress</h3>
            <p>Pick up on any device.</p>
          </div>
        </div>
        <button className="solid-button" onClick={() => s.open('signin')}>
          Sign in
        </button>
      </section>
    )
  const failed = ['error', 'offline', 'expired', 'limit'].includes(status)
  const song = songs.find((song) => song.id === cloud.progress.lastSong) ?? s.base
  const day = resumeDay(cloud.progress, song.id)
  const resume = song !== s.base || day !== s.day
  const confirmOut = dirty && confirm !== 'signout'
  const ProblemIcon = failed ? CloudOff : CloudCheck
  const syncLabel =
    lastSync && status === 'synced'
      ? 'Synced at ' +
        new Date(lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : labels[status]
  async function signOut() {
    if (confirmOut) {
      setConfirm('signout')
      return
    }
    setBusy(true)
    await logout().catch(() => {})
    location.replace(location.pathname)
  }
  return (
    <section className={'profile-cloud' + (failed ? ' cloud-failed' : '')}>
      <div className="cloud-status">
        <div className="cloud-text">
          <ProblemIcon size={23} />
          <div>
            <h3>{account.label}</h3>
            <p aria-live="polite">{syncLabel}</p>
          </div>
        </div>
        {status === 'expired' ? (
          <button className="small-sync" onClick={() => s.open('signin')}>
            Sign in again
          </button>
        ) : (
          <button
            className="small-sync"
            disabled={busy || status === 'syncing'}
            onClick={() => void sync()}
          >
            <RefreshCw size={15} className={status === 'syncing' ? 'spinning' : ''} /> Sync now
          </button>
        )}
      </div>
      {failed && (
        <p className="sync-notice" role="status">
          {status === 'expired'
            ? 'Reconnect the same account to sync your changes.'
            : status === 'limit'
              ? 'Your history is too large to sync. New changes stay on this device.'
              : dirty
                ? 'Your changes are saved here. Sync will retry when the connection returns.'
                : 'You can keep practicing here. Sync will retry automatically.'}
        </p>
      )}
      {resume && (
        <button className="resume-cloud" onClick={() => s.select(song, day)}>
          <Music2 size={16} />
          Resume {song.title} · Day {day + 1}
        </button>
      )}
      {save && status !== 'expired' && (
        <button
          className="resume-cloud"
          disabled={busy}
          onClick={async () => {
            if (confirm !== 'merge') {
              setConfirm('merge')
              return
            }
            setBusy(true)
            await s.course.importGuest(save.guest)
            rememberChoice(save, true)
            setSave(null)
            setConfirm(null)
            setMessage('Guest progress merged. Your guest copy is still on this device.')
            setBusy(false)
          }}
        >
          <Cloud size={16} /> {confirm === 'merge' ? 'Confirm merge' : 'Merge guest progress'}
        </button>
      )}
      {confirm && (
        <div className="sync-notice">
          <p>
            {confirm === 'disconnect'
              ? 'All GitHub Pages browsers will need to sign in again. Your account progress stays saved.'
              : confirm === 'merge' && save
                ? `Add this browser’s guest progress (${stats(save.guest).total} XP) to ${account.label}? Matching steps count once. This merge can’t be undone.`
                : 'Some changes haven’t synced. Sign back in with this account on this browser to recover them.'}
          </p>
          <button onClick={() => setConfirm(null)}>Cancel</button>
        </div>
      )}
      {message && (
        <p role="status" className="sync-notice">
          {message}
        </p>
      )}
      <div className="account-options">
        {onPages() || confirmOut ? (
          <button onClick={() => void signOut()} disabled={busy}>
            <LogOut size={15} />
            {confirm === 'signout' ? 'Sign out anyway' : 'Sign out'}
          </button>
        ) : (
          <a href={signOutPath} target="_top" onClick={() => void logout()}>
            <LogOut size={15} />
            {confirm === 'signout' ? 'Sign out anyway' : 'Sign out'}
          </a>
        )}
        {!onPages() && (
          <button
            disabled={busy}
            onClick={async () => {
              if (confirm !== 'disconnect') {
                setConfirm('disconnect')
                return
              }
              setBusy(true)
              try {
                await disconnectAll(account.account)
                setMessage('GitHub Pages browsers disconnected.')
              } catch {
                setMessage('Couldn’t disconnect those browsers. Try again.')
              }
              setBusy(false)
              setConfirm(null)
            }}
          >
            {confirm === 'disconnect' ? 'Confirm disconnect' : 'Disconnect GitHub Pages'}
          </button>
        )}
      </div>
    </section>
  )
}
