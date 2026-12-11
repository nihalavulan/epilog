import { useEffect, useMemo, useRef, useState } from 'react'
import { daysOffText, deleteText, labels, logText } from '../../config/labels.ts'
import { isRestDay, isWeekendOnly, MONDAY_FIRST, streak, WEEKDAY_SHORT, WEEKEND, type Weekday } from './activityRules.ts'
import { DaysOffSetting } from './DaysOffSetting.tsx'
import { deleteFromLog, fetchLog } from './logRemote.ts'
import {
  activityGrid,
  addDays,
  chapterStatus,
  checkInLine,
  dateInZone,
  dayLabel,
  filterByChapter,
  groupByDay,
  groupTimeline,
  itemCount,
  LOG_PAGE_DAYS,
  monthLabel,
  plannedDelete,
  weekRange,
  weekStart,
  withoutDeleted,
  type Deleted,
  type Log,
  type LogChapter,
  type LogDay,
  type LogEntry,
  type LogImpact,
  type LogWeek,
} from './logRules.ts'

/** Furthest back the log goes, matching the one-year limit of a recap. */
const MAX_DAYS_BACK = 365

export type LogFetcher = (from: string, to: string) => Promise<Log>
export type LogDeleter = (entryIds: string[], itemIds: string[]) => Promise<Deleted>

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; log: Log; loadingMore: boolean; moreFailed: boolean }

/** Adds an older page of the log to what's already shown. */
function merge(newer: Log, older: Log): Log {
  const chapters = new Map<string, LogChapter>()
  for (const c of [...newer.chapters, ...older.chapters]) if (!chapters.has(c.chapter_id)) chapters.set(c.chapter_id, c)
  return {
    ...newer,
    from: older.from,
    entries: [...newer.entries, ...older.entries],
    chapters: [...chapters.values()],
    impacts: [...newer.impacts, ...older.impacts],
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}>
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------- Summary: totals and a calendar of activity ---------- */

function level(items: number): string {
  if (items === 0) return 'cal-0'
  if (items <= 2) return 'cal-1'
  if (items <= 4) return 'cal-2'
  return 'cal-3'
}

/** Every row is named (Mon to Sun), whether or not there are days off; days off are tinted. */
function rowLabel(row: number, daysOff: Weekday[]): { text: string; off: boolean } {
  const day = MONDAY_FIRST[row]
  return { text: WEEKDAY_SHORT[day], off: daysOff.includes(day) }
}

function Summary({
  log,
  days,
  onPick,
  daysOff,
  setting,
}: {
  log: Log
  days: LogDay[]
  onPick: (date: string) => void
  daysOff: Weekday[]
  setting: React.ReactNode
}) {
  const grid = activityGrid(log.from, log.today, days)
  const scroller = useRef<HTMLDivElement>(null)
  // On narrow screens the calendar scrolls; start at the newest weeks.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [])
  const span = Math.round((Date.parse(log.today) - Date.parse(log.from)) / 86400000) + 1
  const shipped = log.chapters.filter((c) => c.shipped_on && c.shipped_on >= log.from).length
  const stats = [
    { label: logText.daysLogged, value: days.length },
    { label: logText.itemsLogged, value: days.reduce((n, d) => n + itemCount(d.entries), 0) },
    { label: logText.shippedCount, value: shipped },
    { label: daysOffText.streak, value: streak(log.today, new Set(days.map((d) => d.date)), daysOff), hint: daysOffText.streakHint },
  ]

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-start sm:gap-10 sm:p-6">
      <dl className="flex shrink-0 gap-8 sm:flex-col sm:gap-4">
        {stats.map((s) => (
          <div key={s.label} title={'hint' in s ? s.hint : undefined}>
            <dt className="text-xs font-medium tracking-wide text-ink/50 uppercase">{s.label}</dt>
            <dd className="heading mt-1 text-3xl tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="min-w-0 flex-1">
      <p className="text-sm text-ink/50">{logText.activityTitle(span)}</p>
      <div ref={scroller} className="cal mt-3 overflow-x-auto pb-1">
        <div className="flex gap-[3px]">
          <div className="mr-1 grid grid-rows-7 gap-[3px] pt-[18px] text-[10px] text-ink/40">
            {MONDAY_FIRST.map((_, i) => {
              const label = rowLabel(i, daysOff)
              return (
                <span key={i} className={`cal-label ${label.off ? 'font-medium text-plum/80' : ''}`}>
                  {label.text}
                </span>
              )
            })}
          </div>
          {grid.map((week, w) => {
            const first = week.find((c) => c.inRange) ?? week[0]
            const month = week[6].date.slice(0, 7)
            const newMonth = w === 0 ? grid[1]?.[6].date.slice(0, 7) === month : grid[w - 1][6].date.slice(0, 7) !== month
            return (
              <div key={first.date} className="flex flex-col gap-[3px]">
                <span className="h-[15px] text-[10px] whitespace-nowrap text-ink/45">
                  {newMonth ? monthLabel(month, log.today).slice(0, 3) : ''}
                </span>
                {week.map((cell) => {
                  if (!cell.inRange) return <span key={cell.date} className="cal-cell cal-out" />
                  const rest = isRestDay(cell.date, cell.items, daysOff)
                  const text = `${dayLabel(cell.date, log.today)}: ${rest ? daysOffText.off : logText.items(cell.items)}`
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      title={text}
                      aria-label={text}
                      disabled={cell.items === 0}
                      onClick={() => onPick(cell.date)}
                      className={`cal-cell ${rest ? 'cal-off' : level(cell.items)} ${cell.date === log.today ? 'cal-today' : ''}`}
                    />
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-ink/45">
        {logText.activityLess}
        {['cal-0', 'cal-1', 'cal-2', 'cal-3'].map((c) => (
          <span key={c} className={`cal-cell ${c}`} />
        ))}
        {logText.activityMore}
        {daysOff.length > 0 && (
          <>
            <span className="cal-cell cal-off ml-3" />
            {isWeekendOnly(daysOff) ? daysOffText.weekend : daysOffText.off}
          </>
        )}
      </div>
      <div className="mt-4 border-t border-line pt-4">{setting}</div>
      </div>
    </section>
  )
}

/* ---------- The timeline ---------- */

function Detail({ label, text }: { label: string; text: string | null }) {
  if (!text) return null
  return (
    <span className="mr-4 inline-block text-[13px] text-ink/60">
      <span className="text-ink/40">{label}</span> {text}
    </span>
  )
}

/** Deletes Entries and items; throws if nothing was deleted. */
type OnDelete = (entryIds: string[], itemIds: string[]) => Promise<void>

/** An inline "are you sure?" in place of a pop-up, so it stays next to what it deletes. */
function ConfirmDelete({ text, onConfirm, onCancel }: { text: string; onConfirm: () => Promise<void>; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function confirm() {
    setBusy(true)
    setFailed(false)
    try {
      await onConfirm()
    } catch (error) {
      console.warn('Could not delete:', error)
      setFailed(true)
      setBusy(false)
    }
  }
  return (
    <div role="group" aria-label={text} className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px]">
      <p className="leading-relaxed text-red-900">{text}</p>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={() => void confirm()} disabled={busy} className="rounded-md bg-red-700 px-3 py-1 font-medium text-white hover:bg-red-800 disabled:opacity-60">
          {busy ? deleteText.deleting : deleteText.confirm}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-md px-3 py-1 font-medium text-ink/60 hover:bg-white">
          {deleteText.cancel}
        </button>
        {failed && (
          <span role="alert" className="text-red-700">
            {deleteText.failed}
          </span>
        )}
      </div>
    </div>
  )
}

function EntryBlock({ entry, onChapter, onDelete }: { entry: LogEntry; onChapter: (name: string) => void; onDelete: OnDelete }) {
  const [words, setWords] = useState(false)
  /** The item being deleted, or 'entry' for the whole Entry. */
  const [asking, setAsking] = useState<string | null>(null)
  return (
    <div className="space-y-2.5">
      {entry.items.map((item) => (
        <div key={item.item_id} className="tl-item">
          <div className="flex items-start gap-3">
            <p className="min-w-0 flex-1 text-[15px] leading-snug">{item.what}</p>
            <button
              type="button"
              onClick={() => setAsking(item.item_id)}
              aria-label={deleteText.deleteItemLabel(item.what)}
              className="tl-del shrink-0 text-[12px] font-medium text-ink/40 hover:text-red-700"
            >
              {deleteText.deleteItem}
            </button>
          </div>
          {(item.chapter || item.outcome || item.why || item.who_helped) && (
            <div className="mt-1 flex flex-wrap items-center gap-y-1">
              {item.chapter && (
                <button type="button" onClick={() => onChapter(item.chapter!)} title={logText.showChapter} className="chip mr-3 hover:brightness-95">
                  {item.chapter}
                </button>
              )}
              <Detail label={logText.outcome} text={item.outcome} />
              <Detail label={logText.why} text={item.why} />
              <Detail label={logText.whoHelped} text={item.who_helped} />
            </div>
          )}
          {asking === item.item_id && (
            <ConfirmDelete
              text={entry.items.length === 1 ? deleteText.confirmLastItem : deleteText.confirmItem}
              onConfirm={() => onDelete([], [item.item_id])}
              onCancel={() => setAsking(null)}
            />
          )}
        </div>
      ))}
      {entry.corrections.map((c) => (
        <p key={c.saved_at} className="rounded-lg bg-mist px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap">
          <span className="font-medium">{logText.correction}:</span> {c.raw_text}
        </p>
      ))}
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => setWords(!words)} aria-expanded={words} className="text-[12.5px] font-medium text-ink/45 hover:text-ink">
          {words ? logText.hideWords : logText.showWords}
        </button>
        <button type="button" onClick={() => setAsking('entry')} className="text-[12.5px] font-medium text-ink/45 hover:text-red-700">
          {deleteText.deleteEntry}
        </button>
      </div>
      {asking === 'entry' && (
        <ConfirmDelete
          text={deleteText.confirmEntry(entry.items.length)}
          onConfirm={() => onDelete([entry.entry_id], [])}
          onCancel={() => setAsking(null)}
        />
      )}
      {words && (
        <p className="border-l-2 border-indigo-light pl-3 text-[14px] leading-relaxed whitespace-pre-wrap text-ink/75">{entry.raw_text}</p>
      )}
    </div>
  )
}

function DayRow({ day, today, onChapter, onDelete }: { day: LogDay; today: string; onChapter: (name: string) => void; onDelete: OnDelete }) {
  const [open, setOpen] = useState(true)
  return (
    <li id={`day-${day.date}`} className="tl-day scroll-mt-28">
      <span className={`tl-dot ${day.date === today ? 'tl-dot-today' : ''}`} aria-hidden />
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-baseline gap-2 text-left">
        <span className="font-medium">{dayLabel(day.date, today)}</span>
        <span className="text-[13px] text-ink/45">{logText.items(itemCount(day.entries))}</span>
        <span className="ml-auto self-center text-ink/35">
          <Chevron open={open} />
        </span>
      </button>
      {open && (
        <div className="mt-2.5 space-y-4">
          {day.entries.map((entry) => (
            <EntryBlock key={entry.entry_id} entry={entry} onChapter={onChapter} onDelete={onDelete} />
          ))}
        </div>
      )}
    </li>
  )
}

/** Seven dots, Monday to Sunday, filled for each day with something logged. */
function WeekDots({ week }: { week: LogWeek }) {
  const logged = new Set(week.days.map((d) => d.date))
  return (
    <span className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${logged.has(addDays(week.start, i)) ? 'bg-indigo' : 'bg-line'}`} />
      ))}
    </span>
  )
}

function WeekRow({
  week,
  today,
  open,
  onToggle,
  onChapter,
  onDelete,
}: {
  week: LogWeek
  today: string
  open: boolean
  onToggle: () => void
  onChapter: (name: string) => void
  onDelete: OnDelete
}) {
  const current = weekStart(today)
  const name = week.start === current ? logText.thisWeek : week.start === addDays(current, -7) ? logText.lastWeek : null
  const shown = week.chapters.slice(0, 3)
  return (
    <li id={`week-${week.start}`} className={`tl-week ${open ? 'tl-week-open' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="tl-week-head">
        <span className="text-ink/40">
          <Chevron open={open} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{weekRange(week.start)}</span>
            {name && <span className="text-[13px] text-indigo">{name}</span>}
          </span>
          {!open && (shown.length > 0 || week.shipped.length > 0) && (
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {week.shipped.map((s) => (
                <span key={`s-${s}`} className="chip chip-shipped">
                  {logText.shippedThisWeek} · {s}
                </span>
              ))}
              {shown
                .filter((c) => !week.shipped.includes(c))
                .map((c) => (
                  <span key={c} className="chip chip-quiet">
                    {c}
                  </span>
                ))}
              {week.chapters.length > 3 && <span className="chip chip-quiet">{logText.more(week.chapters.length - 3)}</span>}
            </span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="text-[13px] text-ink/50 tabular-nums">
            {logText.days(week.days.length)} · {logText.items(week.items)}
          </span>
          <WeekDots week={week} />
        </span>
      </button>
      {open && (
        <div className="px-4 pb-5 sm:px-5">
          {week.shipped.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {week.shipped.map((s) => (
                <span key={s} className="chip chip-shipped">
                  {logText.shippedThisWeek} · {s}
                </span>
              ))}
            </div>
          )}
          <ol className="tl-rail">
            {week.days.map((day) => (
              <DayRow key={day.date} day={day} today={today} onChapter={onChapter} onDelete={onDelete} />
            ))}
          </ol>
        </div>
      )}
    </li>
  )
}

/* ---------- Chapters, beside the timeline ---------- */

function Chapters({
  log,
  days,
  active,
  onPick,
}: {
  log: Log
  days: LogDay[]
  active: string | null
  onPick: (name: string | null) => void
}) {
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const d of days) for (const e of d.entries) for (const i of e.items) if (i.chapter) m.set(i.chapter, (m.get(i.chapter) ?? 0) + 1)
    return m
  }, [days])
  if (log.chapters.length === 0) return null
  const sorted = [...log.chapters].sort(
    (a, b) => Number(a.status === 'shipped') - Number(b.status === 'shipped') || (b.shipped_on ?? '').localeCompare(a.shipped_on ?? '') || a.name.localeCompare(b.name),
  )
  return (
    <section>
      <h3 className="heading text-xl">{logText.chaptersTitle}</h3>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {sorted.map((chapter) => (
          <ChapterRow
            key={chapter.chapter_id}
            chapter={chapter}
            impacts={log.impacts.filter((m) => m.chapter === chapter.name)}
            today={log.today}
            count={counts.get(chapter.name) ?? 0}
            active={active === chapter.name}
            onPick={() => onPick(active === chapter.name ? null : chapter.name)}
          />
        ))}
      </ul>
    </section>
  )
}

function ChapterRow({
  chapter,
  impacts,
  today,
  count,
  active,
  onPick,
}: {
  chapter: LogChapter
  impacts: LogImpact[]
  today: string
  count: number
  active: boolean
  onPick: () => void
}) {
  const [open, setOpen] = useState(false)
  const checkIn = checkInLine(chapter, today)
  return (
    <li className={active ? 'bg-indigo-light/15' : ''}>
      <div className="flex items-center gap-2 px-4 py-3">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="text-ink/35">
            <Chevron open={open} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{chapter.name}</span>
            <span className="text-[12.5px] text-ink/50">
              {chapterStatus(chapter, today)} · {logText.items(count)}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={onPick}
          aria-pressed={active}
          title={logText.showChapter}
          className={`rounded-lg px-2 py-1 text-[12px] font-medium ${active ? 'bg-indigo text-white' : 'text-ink/45 hover:bg-mist hover:text-ink'}`}
        >
          {active ? 'On' : 'Filter'}
        </button>
      </div>
      {open && (
        <div className="space-y-2 px-4 pb-4 pl-10">
          {chapter.purpose && <p className="text-[13px] leading-relaxed text-ink/65">{chapter.purpose}</p>}
          {checkIn && <p className="text-[12px] text-ink/50">{checkIn}</p>}
          {impacts.map((m) => (
            <div key={`${m.noted_on}-${m.summary}`} className="rounded-xl bg-mist p-3 text-[13px] leading-relaxed">
              <p>{m.summary}</p>
              <p className="mt-1 text-[11.5px] text-ink/50">
                {labels.impact.singular}, {logText.basis[m.basis] ?? m.basis}, {dayLabel(m.noted_on, today)}
                {m.link && (
                  <>
                    {', '}
                    <a href={m.link} target="_blank" rel="noopener noreferrer" className="text-indigo underline underline-offset-2">
                      source
                    </a>
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      )}
    </li>
  )
}

/* ---------- The whole log ---------- */

/**
 * The signed-in person's log as a timeline: months, then weeks you can open
 * and close, then days. Newest first. Entries and items can be deleted.
 */
export function LogView({
  timeZone,
  aside,
  fetcher = fetchLog,
  deleter = deleteFromLog,
  initialDaysOff = WEEKEND,
  saveDaysOff,
}: {
  timeZone: string
  aside?: React.ReactNode
  fetcher?: LogFetcher
  /** Deletes for real. null on the sample preview, where deleting only changes the screen. */
  deleter?: LogDeleter | null
  initialDaysOff?: Weekday[]
  /** Saves the days off. Left out on the sample preview, where they only change on screen. */
  saveDaysOff?: (daysOff: Weekday[]) => Promise<void>
}) {
  const [daysOff, setDaysOff] = useState<Weekday[]>(initialDaysOff)
  const [daysOffFailed, setDaysOffFailed] = useState(false)

  async function changeDaysOff(next: Weekday[]) {
    const before = daysOff
    setDaysOff(next)
    setDaysOffFailed(false)
    if (!saveDaysOff) return
    try {
      await saveDaysOff(next)
    } catch (error) {
      console.warn('Could not save days off:', error)
      setDaysOff(before)
      setDaysOffFailed(true)
    }
  }

  const [state, setState] = useState<State>({ status: 'loading' })
  const [chapter, setChapter] = useState<string | null>(null)
  /** Weeks the person opened or closed; anything not here follows the default (only the newest week open). */
  const [toggled, setToggled] = useState<Map<string, boolean>>(new Map())
  const [closedMonths, setClosedMonths] = useState<Set<string>>(new Set())

  useEffect(() => {
    let active = true
    const today = dateInZone(new Date(), timeZone)
    fetcher(addDays(today, -(LOG_PAGE_DAYS - 1)), today)
      .then((log) => {
        if (active) setState({ status: 'ready', log, loadingMore: false, moreFailed: false })
      })
      .catch((error: unknown) => {
        console.warn('Could not load the log:', error)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [timeZone, fetcher])

  const log = state.status === 'ready' ? state.log : null
  const allDays = useMemo(() => (log ? groupByDay(log.entries) : []), [log])
  const days = useMemo(() => filterByChapter(allDays, chapter), [allDays, chapter])
  const months = useMemo(
    () => groupTimeline(days, (log?.chapters ?? []).filter((c) => !chapter || c.name === chapter)),
    [days, log, chapter],
  )

  if (state.status === 'loading') return <p className="text-ink/60">{logText.loading}</p>
  if (state.status === 'error' || !log) {
    return (
      <p role="alert" className="text-base text-red-700">
        {logText.failed}
      </p>
    )
  }

  const oldest = addDays(log.today, -MAX_DAYS_BACK)
  const canLoadMore = log.from > oldest
  const newestWeek = months[0]?.weeks[0]?.start
  // With a Chapter chosen the timeline is short, so every week opens.
  const isOpen = (start: string) => toggled.get(start) ?? (chapter !== null || start === newestWeek)
  const allWeeks = months.flatMap((m) => m.weeks)
  const anyClosed = allWeeks.some((w) => !isOpen(w.start)) || closedMonths.size > 0

  function setAll(open: boolean) {
    setToggled(new Map(allWeeks.map((w) => [w.start, open])))
    setClosedMonths(new Set())
  }

  function toggleWeek(start: string) {
    setToggled(new Map(toggled).set(start, !isOpen(start)))
  }

  function toggleMonth(month: string) {
    const next = new Set(closedMonths)
    if (next.has(month)) next.delete(month)
    else next.add(month)
    setClosedMonths(next)
  }

  function jumpTo(date: string) {
    const start = weekStart(date)
    setChapter(null)
    setToggled(new Map(toggled).set(start, true))
    setClosedMonths(new Set([...closedMonths].filter((m) => m !== date.slice(0, 7))))
    requestAnimationFrame(() => {
      const el = document.getElementById(`day-${date}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      el?.classList.add('tl-flash')
      setTimeout(() => el?.classList.remove('tl-flash'), 1400)
    })
  }

  async function remove(entryIds: string[], itemIds: string[]) {
    if (state.status !== 'ready') return
    const deleted = deleter ? await deleter(entryIds, itemIds) : plannedDelete(state.log.entries, entryIds, itemIds)
    setState((s) => (s.status === 'ready' ? { ...s, log: withoutDeleted(s.log, deleted) } : s))
  }

  async function loadEarlier() {
    if (state.status !== 'ready') return
    setState({ ...state, loadingMore: true, moreFailed: false })
    const to = addDays(state.log.from, -1)
    const from = [addDays(to, -(LOG_PAGE_DAYS - 1)), oldest].sort().at(-1)!
    try {
      const older = await fetcher(from, to)
      setState({ status: 'ready', log: merge(state.log, older), loadingMore: false, moreFailed: false })
    } catch (error) {
      console.warn('Could not load earlier days:', error)
      setState({ ...state, loadingMore: false, moreFailed: true })
    }
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
      <div className="min-w-0">
        {allDays.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center">
            <p className="heading text-2xl">{logText.emptyTitle}</p>
            <p className="mx-auto mt-3 max-w-sm leading-relaxed text-ink/65">
              {log.from === addDays(log.today, -(LOG_PAGE_DAYS - 1)) ? logText.empty : logText.emptyRange}
            </p>
          </div>
        ) : (
          <>
            <Summary
              log={log}
              days={allDays}
              onPick={jumpTo}
              daysOff={daysOff}
              setting={<DaysOffSetting daysOff={daysOff} onChange={(next) => void changeDaysOff(next)} failed={daysOffFailed} />}
            />

            <div className="sticky top-0 z-20 -mx-2 mt-8 flex flex-wrap items-center gap-2 bg-mist/90 px-2 py-3 backdrop-blur">
              {chapter ? (
                <span className="chip">
                  {logText.filteringBy(chapter)}
                  <button type="button" onClick={() => setChapter(null)} aria-label={logText.clearFilter} className="-mr-1 ml-1 px-1 font-semibold">
                    ×
                  </button>
                </span>
              ) : (
                <span className="text-sm text-ink/50">{logText.allChapters}</span>
              )}
              <button type="button" onClick={() => setAll(anyClosed)} className="btn btn-line ml-auto h-8 px-3 text-[13px]">
                {anyClosed ? logText.expandAll : logText.collapseAll}
              </button>
            </div>

            <div className="mt-2 space-y-8">
              {months.map((m) => {
                const open = !closedMonths.has(m.month)
                return (
                  <section key={m.month}>
                    <button
                      type="button"
                      onClick={() => toggleMonth(m.month)}
                      aria-expanded={open}
                      className="flex w-full items-baseline gap-3 border-b border-line pb-2 text-left"
                    >
                      <span className="heading text-2xl">{monthLabel(m.month, log.today)}</span>
                      <span className="text-sm text-ink/45">
                        {logText.days(m.days)} · {logText.items(m.items)}
                      </span>
                      <span className="ml-auto self-center text-ink/40">
                        <Chevron open={open} />
                      </span>
                    </button>
                    {open && (
                      <ol className="mt-3 space-y-2">
                        {m.weeks.map((w) => (
                          <WeekRow
                            key={w.start}
                            week={w}
                            today={log.today}
                            open={isOpen(w.start)}
                            onToggle={() => toggleWeek(w.start)}
                            onChapter={setChapter}
                            onDelete={remove}
                          />
                        ))}
                      </ol>
                    )}
                  </section>
                )
              })}
            </div>
          </>
        )}

        <div className="mt-10">
          {canLoadMore ? (
            <button type="button" onClick={() => void loadEarlier()} disabled={state.loadingMore} className="btn btn-line">
              {state.loadingMore ? logText.loadingEarlier : logText.showEarlier}
            </button>
          ) : (
            <p className="text-sm text-ink/50">{logText.noEarlier}</p>
          )}
          {state.moreFailed && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {logText.failed}
            </p>
          )}
        </div>
      </div>

      <aside className="space-y-8 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto">
        <Chapters log={log} days={allDays} active={chapter} onPick={setChapter} />
        {aside}
      </aside>
    </div>
  )
}
