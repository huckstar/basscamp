import { useMemo, useState } from 'react'
import { FingerGuide, FingerReadout } from './FingerGuide'
import { planFingers } from '../music/fingers'
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Headphones,
  Mic,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  BookOpen,
  Disc3,
} from 'lucide-react'
import { songs, strings, pad, beatLabel, midiName, type Segment } from '../music/course'
import { defaultMix, preview } from '../music/engine'
import { dateKey, passScore, lessonKey } from '../progress'
import type { Studio } from '../useStudio'
import { Dialog } from './Layout'
import { SignIn, ProfileSync } from './Account'
import { Cover, Fire, Bolt, GoalStar } from './Artwork'
import { Fretboard, fretName } from './Fretboard'
import { CatBadge } from './Mascot'
import { Connect, Tuner } from './Microphone'
import { EarCheck } from './EarCheck'
import { TakeReview, location } from './TakeReview'
import { LessonDialog } from './Lesson'
import { RecordingsDialog, MarkerDialog } from './Recordings'
import { PlanDialog } from './Plan'
import { Library, Original } from './Library'

function Guide({ studio: s }: { studio: Studio }) {
  const { song } = s
  const [sel, setSel] = useState(0)
  const target = song.notes[sel]
  const hands = useMemo(() => planFingers(song.notes), [song])
  return (
    <Dialog
      title={song.skill}
      name="guide"
      eyebrow={`Chapter ${pad(songs.indexOf(s.base) + 1)} · Day ${s.day + 1}`}
      close={() => s.open(null)}
    >
      <div className="record-row">
        <Cover song={song} />
        <div>
          <strong>{song.title}</strong>
          <p>
            {song.artist} · {song.bpm} BPM · {song.meter}/4
          </p>
        </div>
      </div>
      <div className="guide-intro">
        <p>{song.listenFor}</p>
        <Original song={song} />
      </div>
      <button className="settings-link ear-link" onClick={() => s.open('ear')}>
        <span>
          <Headphones size={19} />
          Ear check
        </span>
        <span>
          Opening riff
          <ChevronRight size={18} />
        </span>
      </button>
      <ol className="guide-steps">
        {song.instructions.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <section className="find-note">
        <h3>Find it on the neck</h3>
        <p>
          Tap any tab number to hear the note and see where it lives. The thick E string is at the
          bottom.
        </p>
        <div className="mini-notes">
          {song.notes.map((n, i) => (
            <button
              key={i}
              className={'s' + n.string + (sel === i ? ' chosen' : '')}
              onClick={() => {
                setSel(i)
                preview(n.midi)
              }}
              aria-label={`Note ${i + 1}, ${fretName(n)}`}
            >
              <small>{strings[n.string]}</small>
              <b>{n.fret}</b>
            </button>
          ))}
        </div>
        <div className="mini-description">
          <strong>
            {midiName(target.midi)} · {fretName(target)}
          </strong>
          <span>Beat {beatLabel(target.tick, song.meter)}</span>
        </div>
        <FingerReadout cue={hands[sel]} />
        <Fretboard target={target} notes={song.notes} play={(midi) => preview(midi)} />
      </section>
      <p className="micro-copy">
        {s.alternate?.detected
          ? 'Fret positions are suggestions based on the estimated bass pitches. Check uncertain notes against Bass solo.'
          : 'This is a teaching arrangement. Use Play along for the full band or to add your own recording.'}
      </p>
      <button
        className="solid-button wide"
        onClick={() => {
          s.part(0)
          s.chooseMode('Practice')
        }}
      >
        Practice this riff <ArrowRight size={17} />
      </button>
    </Dialog>
  )
}
function HowTo({ studio: s }: { studio: Studio }) {
  const close = () => s.open(null)
  return (
    <Dialog title="How to play" name="howto" close={close}>
      <div className="learn-key">
        <div className="info-row">
          <span>
            <BookOpen />
          </span>
          <div>
            <h3>Daily lesson · 5 XP</h3>
            <p>
              Each song is a chapter. Choose any of the seven days. Learn one idea, try a rhythm
              exercise for 5 extra XP and answer the quick check. Finish the check, practice the
              riff and play along to complete a day.
            </p>
          </div>
        </div>
        <div className="info-row">
          <span>
            <Headphones />
          </span>
          <div>
            <h3>Listen · 5 XP</h3>
            <p>
              Listen plays the short riff with bass and drums. For guitar and the rest of the band,
              choose Play along. Follow the red line from left to right. Each number is a fret. Zero
              means play the open string. Select the fretboard icon to watch each note on the neck.
              Open the <button className="finger-link" onClick={() => s.open('fingers')}>Finger guide</button> under
              the tab to see which fingers to use and practice the rhythm slowly.
            </p>
          </div>
        </div>
        <div
          className="tiny-tab"
          aria-label="A zero on the E line is open E. A three on the A line is fret 3 on the A string."
        >
          {strings.map((str, i) => (
            <div className={'s' + i} key={str}>
              <b>{str}</b>
              <i />
              {i > 1 && <strong>{i === 2 ? '3' : '0'}</strong>}
            </div>
          ))}
        </div>
        <p>
          G is the thinnest string at the top. E is the thickest at the bottom. A colored trail
          shows a longer note. Count the numbers under the tab as beats. Each “&amp;” is an offbeat.
          Count sixteenths as “1 e &amp; a”. Swipe sideways to see more on a phone.
        </p>
        <div className="info-row">
          <span>
            <Mic />
          </span>
          <div>
            <h3>Practice · 10 XP</h3>
            <p>
              Connect a mic or tap the matching note on the fretboard. Take your time. Select the
              riff name to focus on a smaller section.
            </p>
          </div>
        </div>
        <div className="info-row">
          <span>
            <Trophy />
          </span>
          <div>
            <h3>Challenge · 15 XP</h3>
            <p>
              After four clicks, play two rounds with the drums. Mic mode checks your notes and
              timing. Without a mic, tap the pad or press Space in rhythm. Score at least{' '}
              {passScore}% to pass.
            </p>
          </div>
        </div>
        <div className="info-row">
          <span>
            <Disc3 />
          </span>
          <div>
            <h3>Play along · 10 XP</h3>
            <p>
              Play today’s passage from the start. Day 7 covers the whole song. Pick Bass solo to
              study the line or No bass to take over. Use Add recording for local audio you can
              edit. Headphones keep the backing out of your microphone.
            </p>
          </div>
        </div>
      </div>
      <p className="micro-copy">
        Each step earns XP once per lesson per calendar day. In Listen, Space plays or pauses. Use ←
        and → to preview notes.
      </p>
      <div className="actions">
        <button className="secondary-button" onClick={() => s.open('guide')}>
          Riff guide
        </button>
        <button className="solid-button" onClick={close}>
          Got it <Check size={17} />
        </button>
      </div>
    </Dialog>
  )
}
function Settings({ studio: s }: { studio: Studio }) {
  const labels = { bass: 'Bass', kit: 'Drums', click: 'Metronome' }
  return (
    <Dialog title="Sound & tab" close={() => s.open(null)}>
      <div className="settings-group">
        {(['bass', 'kit', 'click'] as const).map((k) => (
          <label className="slider-label" key={k}>
            <span>
              <Volume2 size={17} />
              {labels[k]}
            </span>
            <b>{s.mix[k]}%</b>
            <input
              aria-label={labels[k] + ' volume'}
              type="range"
              value={s.mix[k]}
              onChange={(e) => s.setMix({ ...s.mix, [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <button className="switch-row" aria-pressed={s.metro} onClick={() => s.setMetro(!s.metro)}>
        Metronome
        <span />
      </button>
      <button className="switch-row" aria-pressed={s.names} onClick={() => s.setNames(!s.names)}>
        Show note names instead of frets
        <span />
      </button>
      <p className="micro-copy">
        Listen uses bass and drums. Open Play along to mix the whole band. Challenge mutes the guide
        bass. The count-in stays audible even when the metronome is off.
      </p>
      <div className="actions">
        <button
          className="secondary-button"
          onClick={() => {
            s.setMix(defaultMix)
            s.setNames(false)
            s.setMetro(false)
          }}
        >
          <RotateCcw size={17} />
          Reset
        </button>
        <button className="solid-button" onClick={() => s.open(null)}>
          Done <Check size={17} />
        </button>
      </div>
    </Dialog>
  )
}

function Goal({ studio: s }: { studio: Studio }) {
  const { stats, progress, update } = s.course
  const [goal, setGoal] = useState(progress.goal)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return {
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      xp: progress.days[dateKey(d)] ?? 0,
    }
  })
  return (
    <Dialog name="goal" title="Daily goal" close={() => s.open(null)}>
      <div className="goal-card">
        <div>
          <h3>
            {stats.today} / {progress.goal} XP today
          </h3>
          <p>
            {stats.today >= progress.goal
              ? 'Goal reached. Keep the groove going!'
              : `${progress.goal - stats.today} XP to go`}
          </p>
          <span className="progress-bar">
            <span style={{ width: Math.min(100, (stats.today / progress.goal) * 100) + '%' }} />
          </span>
        </div>
        <GoalStar />
      </div>
      <h3 className="streak-title">
        <Fire /> {stats.streak} day streak
      </h3>
      <div className="day-list">
        {days.map((d, i) => (
          <div key={i} className={d.xp ? 'earned' : ''} title={d.xp + ' XP'}>
            <span>{d.xp ? <Check size={18} /> : i === 6 ? '•' : ''}</span>
            {d.label}
          </div>
        ))}
      </div>
      <p className="micro-copy">
        The quick check earns 5 XP. Practice and Play along earn 10 XP each. Add 5 XP for tapping,
        listening or an ear check, and 15 XP for a passed challenge. Each step earns XP once per
        lesson per calendar day.
      </p>
      <h3 className="section-title">Choose your daily goal</h3>
      <div className="choices">
        {[15, 30, 60, 90].map((n) => (
          <button key={n} aria-pressed={goal === n} onClick={() => setGoal(n)}>
            {n} XP
          </button>
        ))}
      </div>
      <button
        className="solid-button wide"
        onClick={() => {
          update({ goal })
          s.open(null)
        }}
      >
        Save goal <Check size={18} />
      </button>
    </Dialog>
  )
}
function Profile({ studio: s }: { studio: Studio }) {
  const { stats, progress, update } = s.course
  const records = songs
    .flatMap((song) =>
      Array.from({ length: 7 }, (_, day) => ({ song, day, id: lessonKey(song.id, day) })),
    )
    .filter(({ id }) => progress.lessons[id]?.tap || progress.lessons[id]?.mic)
  return (
    <Dialog title="My progress" name="profile" close={() => s.open(null)}>
      <div className="personal">
        <div className="avatar">
          <CatBadge />
        </div>
        <div>
          <h3>
            {stats.chapters} / {songs.length} chapters · {stats.studied} days
          </h3>
          <p>
            <Fire />
            {stats.streak} day streak <Bolt />
            {stats.total} XP
          </p>
        </div>
      </div>
      <ProfileSync studio={s} />
      <button className="settings-link" onClick={() => s.open('goal')}>
        Daily goal{' '}
        <span>
          {stats.today} / {progress.goal} XP
          <ChevronRight size={17} />
        </span>
      </button>
      <button className="settings-link" onClick={() => s.open('connect')}>
        Microphone{' '}
        <span>
          {s.mic.on ? 'On' : 'Off'} <ChevronRight size={17} />
        </span>
      </button>
      <button
        className="switch-row"
        aria-pressed={progress.reduced}
        onClick={() => update({ reduced: !progress.reduced })}
      >
        Reduce decorative motion
        <span />
      </button>
      <h3 className="section-title">Personal bests</h3>
      {records.length ? (
        <div className="records">
          {records.map(({ song, day, id }) => {
            const h = progress.lessons[id]
            return (
              <button className="record-row" key={id} onClick={() => s.select(song, day)}>
                <Cover song={song} />
                <div>
                  <strong>
                    {song.title} · Day {day + 1}
                  </strong>
                  <p>
                    {(['mic', 'tap'] as const)
                      .flatMap((m) =>
                        h[m] ? [m + ' ' + h[m].score + '% at ' + h[m].speed + '×'] : [],
                      )
                      .join(' · ')}
                  </p>
                </div>
                <ChevronRight size={18} />
              </button>
            )
          })}
        </div>
      ) : (
        <p>Your best mic and tap scores will appear here after a challenge.</p>
      )}
      <p className="micro-copy">
        {s.course.storageIssue
          ? 'Browser storage is blocked. Offline changes may be lost when you close the page.'
          : s.course.cloud.account
            ? 'Progress syncs across signed-in devices. Audio, recordings, input delay and motion settings stay on this device.'
            : 'Guest progress stays in this browser on this device.'}
      </p>
      <button className="link" onClick={() => s.open('read')}>
        How to play <ArrowRight size={16} />
      </button>
      <p className="credit">
        Bass, guitar, piano, string and horn samples adapted from{' '}
        <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noreferrer">
          Tone.js Instruments
        </a>{' '}
        ·{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
          CC BY 3.0
        </a>
        . Trimmed, filtered and compressed. Drum samples from{' '}
        <a href="https://audizer.com/free-drum-kits/big-rusty/" target="_blank" rel="noreferrer">
          Big Rusty Drums
        </a>{' '}
        by Karoryfer Samples via Audizer (CC0). Bass isolation uses a quantized{' '}
        <a href="https://github.com/sigsep/open-unmix-pytorch" target="_blank" rel="noreferrer">
          Open-Unmix
        </a>{' '}
        model by Inria (MIT).
      </p>
    </Dialog>
  )
}

function ResultDialog({ studio: s }: { studio: Studio }) {
  const r = s.result!
  const pass = r.score >= passScore
  const next = songs[songs.indexOf(s.base) + 1]
  const earned = r.score >= 95 ? 3 : r.score >= 85 ? 2 : pass ? 1 : 0
  const wrong = r.targets.find((t) => t.grade?.kind === 'wrong')
  const missed = r.targets.find((t) => t.grade?.kind === 'miss')
  const first = wrong ?? missed
  const [target, setTarget] = useState(
    first ?? r.targets.find((t) => t.grade?.kind === 'good') ?? r.targets[0],
  )
  const part: Segment = target.note.tick < s.song.split ? 1 : 2
  const missedPart = missed && missed.note.tick < s.song.split ? 0 : 1
  const rhythm =
    Math.abs(r.tendency) > 40
      ? `Your hits averaged ${Math.abs(r.tendency)} ms ${r.tendency > 0 ? 'late' : 'early'}.`
      : ''
  const tip = wrong
    ? `Try ${fretName(wrong.note)} (${midiName(wrong.note.midi)}) at ${location(wrong, s.song)}. We heard ${midiName(wrong.grade!.detected!)}.`
    : missed
      ? `Try “${s.song.parts[missedPart]}” again. Play ${fretName(missed.note).replace('Open', 'the open')} at ${location(missed, s.song)}.`
      : r.extras
        ? `There ${r.extras === 1 ? 'was 1 extra hit' : 'were ' + r.extras + ' extra hits'}. Give each rest its full space.`
        : rhythm ||
          (r.speed >= 1
            ? 'You held the groove at full tempo.'
            : 'You’re locked in. Try raising the speed on the next take.')
  const faster = Math.min(1, Math.round((r.speed + 0.1) * 100) / 100)
  return (
    <Dialog
      title={pass ? (earned === 3 ? 'Nailed it!' : 'Challenge passed!') : 'Keep grooving'}
      eyebrow={s.song.title}
      name={'result' + (pass ? ' passed' : '')}
      close={() => s.open(null)}
    >
      <div className="score-card">
        {pass && (
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i
                key={i}
                style={{ left: ((i * 37) % 101) + '%', animationDelay: (i % 7) * 0.075 + 's' }}
              />
            ))}
          </div>
        )}
        <div className="stars">
          {[1, 2, 3].map((i) => (
            <Star key={i} fill={i <= earned ? '#ffda42' : '#fffefa'} />
          ))}
        </div>
        <b>{r.score}%</b>
        <strong>
          {r.input === 'mic' ? 'Pitch & timing' : 'Rhythm'} · {Math.round(s.song.bpm * r.speed)} BPM
        </strong>
        <span>
          {r.amount
            ? '+' + r.amount + ' XP'
            : pass
              ? s.alternate
                ? 'Extra phrase practice'
                : 'Today’s challenge XP collected'
              : passScore + '% to pass'}
        </span>
      </div>
      <div className="result-numbers">
        <div>
          <strong>{r.perfect}</strong>Perfect
        </div>
        <div>
          <strong>{r.good}</strong>Close
        </div>
        <div>
          <strong>{r.misses + r.pitchErrors}</strong>Missed
        </div>
        <div>
          <strong>{r.bestCombo}</strong>Best streak
        </div>
      </div>
      <p className="small-note">
        {tip} {first && rhythm}
      </p>
      <TakeReview song={s.song} result={r} target={target} setTarget={setTarget} />
      {!first && r.score >= 85 && r.speed < 1 && (
        <button className="link" onClick={() => s.retry(faster)}>
          Try {Math.round(faster * s.song.bpm)} BPM <ArrowRight size={16} />
        </button>
      )}
      {first && s.song.notes.length > 1 && (
        <button
          className="link"
          onClick={() => {
            s.chooseMode('Practice')
            s.part(part)
          }}
        >
          Practice this part <ArrowRight size={16} />
        </button>
      )}
      <div className="actions">
        <button className="secondary-button" onClick={() => s.retry()}>
          <RotateCcw size={16} />
          Try again
        </button>
        {pass ? (
          <button
            className="solid-button"
            onClick={() =>
              !s.history?.Jam
                ? s.goJam()
                : s.day < 6
                  ? s.selectDay(s.day + 1)
                  : next
                    ? s.select(next)
                    : s.open('library')
            }
          >
            {!s.history?.Jam
              ? 'Play along'
              : s.day < 6
                ? 'Next day'
                : next
                  ? 'Next song'
                  : 'All songs'}
            <ArrowRight size={17} />
          </button>
        ) : (
          <button
            className="solid-button"
            onClick={() =>
              r.speed > 0.4
                ? s.retry(Math.max(0.4, Math.round((r.speed - 0.1) * 100) / 100))
                : s.chooseMode('Practice')
            }
          >
            {r.speed > 0.4 ? 'Slow down' : 'Practice'}
            <AudioLines size={18} />
          </button>
        )}
      </div>
    </Dialog>
  )
}
export function Dialogs({ studio: s }: { studio: Studio }) {
  switch (s.overlay) {
    case 'rhythm':
    case 'lesson':
      return <LessonDialog studio={s} />
    case 'recording':
      return <RecordingsDialog studio={s} />
    case 'markers':
      return s.recordings.track ? <MarkerDialog studio={s} /> : null
    case 'plan':
      return <PlanDialog studio={s} />
    case 'ear':
      return <EarCheck studio={s} />
    case 'guide':
      return <Guide studio={s} />
    case 'fingers':
      return <FingerGuide studio={s} />
    case 'read':
      return <HowTo studio={s} />
    case 'mix':
      return <Settings studio={s} />
    case 'goal':
      return <Goal studio={s} />
    case 'signin':
      return <SignIn studio={s} />
    case 'profile':
      return <Profile studio={s} />
    case 'library':
      return <Library studio={s} />
    case 'tuner':
      return <Tuner studio={s} />
    case 'connect':
      return <Connect studio={s} />
    case 'result':
      return s.result ? <ResultDialog studio={s} /> : null
    default:
      return null
  }
}
