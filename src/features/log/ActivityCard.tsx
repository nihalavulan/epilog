import { useEffect, useRef, useState } from 'react'
import { activityText as t } from '../../config/labels.ts'
import { saveDaysOff } from '../profile/profileRemote.ts'
import {
  activityGrid,
  daysOffName,
  isWeekendOnly,
  streak,
  WEEKDAY_SHORT,
  WEEKEND,
  type DayKind,
  type Weekday,
} from './activityRules.ts'
import { fetchLoggedDates } from './logRemote.ts'
import { addDays, dateInZone, dayLabel } from './logRules.ts'

/** How many weeks the card shows, newest at the bottom. */
const WEEKS = 10
/** Grid columns, Monday first. */
const COLUMNS: Weekday[] = [1, 2, 3, 4, 5, 6, 0]

/** Soft diagonal stripes: a day off, so it reads as rest, not as a gap. */
const offStyle: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(135deg, #e7e2f4 0 3px, #f6f4fb 3px 6px)',
}

const cellClass: Record<DayKind, string> = {
  logged: 'bg-indigo',
  off: 'border border-[#e2dcf1]',
  missed: 'bg-mist border border-line',
  today: 'border-2 border-dashed border-indigo/50',
  future: 'border border-line/60',
}

const kindLabel: Partial<Record<DayKind, string>> = { logged: t.logged, off: t.off, missed: t.missed, today: t.missed }

/** Runs of neighbouring days off in Monday-first order, for the labels above the grid. */
function offRuns(daysOff: Weekday[]): { start: number; length: number }[] {
  const runs: { start: number; length: number }[] = []
  COLUMNS.forEach((d, i) => {
    if (!daysOff.includes(d)) return
    const last = runs.at(-1)
    if (last && last.start + last.length === i) last.length++
    else runs.push({ start: i, length: 1 })
  })
  return runs
}

function Swatch({ kind }: { kind: DayKind }) {
  return <span className={`inline-block h-3 w-3 rounded-[4px] ${cellClass[kind]}`} style={kind === 'off' ? offStyle : undefined} />
}

/** A few weeks of logging at a glance, with days off shown as rest. */
export function ActivityCard({ userId, timeZone, initialDaysOff }: { userId: string; timeZone: string; initialDaysOff: Weekday[] }) {
  const [today] = useState(() => dateInZone(new Date(), timeZone))
  const [logged, setLogged] = useState<Set<string> | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [daysOff, setDaysOff] = useState<Weekday[]>(initialDaysOff)
  const [saveFailed, setSaveFailed] = useState(false)
  const [picking, setPicking] = useState(false)
  // What "on" brings back after switching days off off and on again.
  const lastDaysOff = useRef<Weekday[]>(initialDaysOff.length ? initialDaysOff : WEEKEND)

  useEffect(() => {
    let active = true
    // A year back, so the streak can be counted past the edge of the grid.
    fetchLoggedDates(addDays(today, -366), today)
      .then((dates) => active && setLogged(dates))
      .catch((error: unknown) => {
        console.warn('Could not load logged days:', error)
        if (active) setLoadFailed(true)
      })
    return () => {
      active = false
    }
  }, [today])

  async function change(next: Weekday[]) {
    const before = daysOff
    if (next.length) lastDaysOff.current = next
    setDaysOff(next)
    setSaveFailed(false)
    try {
      await saveDaysOff(userId, next)
    } catch (error) {
      console.warn('Could not save days off:', error)
      setDaysOff(before)
      setSaveFailed(true)
    }
  }

  function toggleDay(d: Weekday) {
    const next = daysOff.includes(d) ? daysOff.filter((x) => x !== d) : [...daysOff, d]
    if (next.length < 7) void change(next)
  }

  const hasDaysOff = daysOff.length > 0
  const switchLabel = !hasDaysOff || isWeekendOnly(daysOff) ? t.weekendsOff : t.daysOff(daysOffName(daysOff))
  const grid = activityGrid(today, logged ?? new Set(), daysOff, WEEKS)
  const runs = offRuns(daysOff)
  const days = logged ? streak(today, logged, daysOff) : 0

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="heading text-xl">{t.title}</h3>
        {logged && <span className="text-sm font-medium text-indigo">{days > 0 ? t.streak(days) : t.noStreak}</span>}
      </div>
      {hasDaysOff && <p className="mt-1 text-xs text-ink/55">{t.streakNote}</p>}

      {loadFailed ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {t.loadFailed}
        </p>
      ) : (
        <div className="mt-4" aria-busy={!logged}>
          {/* Labels for days off, over their columns. */}
          <div className="grid h-4 grid-cols-7 gap-1.5">
            {runs.map((run) => (
              <span
                key={run.start}
                className="truncate text-center text-[10px] font-medium tracking-wide text-plum/80 uppercase"
                style={{ gridColumn: `${run.start + 1} / span ${run.length}` }}
              >
                {run.length > 1 && isWeekendOnly(daysOff) ? t.weekend : t.offShort}
              </span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {COLUMNS.map((d) => (
              <span key={d} className={`text-center text-[11px] ${daysOff.includes(d) ? 'text-plum/70' : 'text-ink/45'}`}>
                {WEEKDAY_SHORT[d].slice(0, 1)}
              </span>
            ))}
          </div>
          <div className={`mt-1.5 grid grid-cols-7 gap-1.5 transition-opacity ${logged ? '' : 'opacity-40'}`}>
            {grid.flat().map((day) => {
              const label = kindLabel[day.kind]
              return (
                <span
                  key={day.date}
                  title={label ? `${dayLabel(day.date, today)} · ${label}` : undefined}
                  className={`aspect-square rounded-[5px] ${cellClass[day.kind]}`}
                  style={day.kind === 'off' ? offStyle : undefined}
                />
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/55">
            <span className="flex items-center gap-1.5">
              <Swatch kind="logged" /> {t.logged}
            </span>
            {hasDaysOff && (
              <span className="flex items-center gap-1.5">
                <Swatch kind="off" /> {t.off}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Swatch kind="missed" /> {t.missed}
            </span>
          </div>
        </div>
      )}

      <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <label className="flex min-w-0 cursor-pointer items-center gap-2.5 text-sm">
          <button
            type="button"
            role="switch"
            aria-checked={hasDaysOff}
            onClick={() => void change(hasDaysOff ? [] : lastDaysOff.current)}
            className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${hasDaysOff ? 'bg-indigo' : 'bg-ink/20'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${hasDaysOff ? 'translate-x-4' : ''}`}
            />
          </button>
          <span className="truncate">{switchLabel}</span>
        </label>
        <button
          type="button"
          onClick={() => setPicking((p) => !p)}
          aria-expanded={picking}
          className="shrink-0 text-sm font-medium text-indigo underline-offset-2 hover:underline"
        >
          {t.customize}
        </button>

        {picking && (
          <div
            role="dialog"
            aria-label={t.pickTitle}
            className="absolute right-0 bottom-full left-0 z-10 mb-2 rounded-2xl border border-line bg-white p-4 shadow-lg"
          >
            <p className="text-sm font-medium">{t.pickTitle}</p>
            <div className="mt-3 grid grid-cols-7 gap-1">
              {COLUMNS.map((d) => {
                const on = daysOff.includes(d)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDay(d)}
                    disabled={!on && daysOff.length === 6}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                      on ? 'bg-plum text-white' : 'bg-mist text-ink/70 hover:bg-line'
                    }`}
                  >
                    {WEEKDAY_SHORT[d]}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-ink/55">{t.pickHint}</p>
              <button type="button" onClick={() => setPicking(false)} className="btn btn-line h-8 px-3 text-sm">
                {t.done}
              </button>
            </div>
          </div>
        )}
      </div>
      {saveFailed && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t.saveFailed}
        </p>
      )}
    </section>
  )
}
