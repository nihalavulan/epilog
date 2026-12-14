import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { logText, momentumText as t } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { streak, WEEKEND, type Weekday } from '../log/activityRules.ts'
import { deleteFromLog, fetchLog } from '../log/logRemote.ts'
import { LogView, type LogDeleter, type LogFetcher } from '../log/LogView.tsx'
import { addDays, dateInZone, LOG_PAGE_DAYS, type Log } from '../log/logRules.ts'
import { Scene } from './Scene.tsx'
import { activeChapters, clockInZone, firstName, greetingFor, latestImpact, partOfDay, todaysItems } from './uiRules.ts'

/** How many of today's items show on the main screen before "and N more". */
const TODAY_SHOWN = 5

/** The current time, updated a little after each minute turns. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const untilNextMinute = (d: Date) => 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50
    const tick = () => {
      const next = new Date()
      setNow(next)
      timer = window.setTimeout(tick, untilNextMinute(next))
    }
    timer = window.setTimeout(tick, untilNextMinute(new Date()))
    return () => window.clearTimeout(timer)
  }, [])
  return now
}

/** The time in the person's own clock style (12- or 24-hour), split so the am/pm can sit smaller. */
function clockParts(now: Date, timeZone: string): { time: string; period: string } {
  try {
    const parts = new Intl.DateTimeFormat(undefined, { timeZone, hour: 'numeric', minute: '2-digit' }).formatToParts(now)
    const time = parts
      .filter((p) => p.type === 'hour' || p.type === 'minute' || (p.type === 'literal' && p.value.trim() === ':'))
      .map((p) => p.value)
      .join('')
    const period = parts.find((p) => p.type === 'dayPeriod')?.value ?? ''
    return { time, period }
  } catch {
    return { time: now.toTimeString().slice(0, 5), period: '' }
  }
}

type LogState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; log: Log }

/** A panel that slides in from the right with the whole log, over the scene. */
function LogDrawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      before?.focus()
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label={t.closeLog} tabIndex={-1} onClick={onClose} className="m-scrim absolute inset-0 h-full w-full cursor-default" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={logText.title}
        tabIndex={-1}
        className="m-drawer absolute inset-y-0 right-0 flex w-full max-w-[1120px] flex-col bg-mist text-ink outline-none"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
          <h2 className="heading text-2xl">{logText.title}</h2>
          <button type="button" onClick={onClose} className="btn btn-line h-9 px-4 text-sm">
            {t.closeLog}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8">{children}</div>
      </div>
    </div>
  )
}

/**
 * The new look: a full-screen landscape that follows the time of day, a large
 * clock and greeting, and what's been logged today. The whole log opens in a
 * panel on top, so nothing from the classic log is lost.
 */
export function MomentumScreen({
  name,
  timeZone,
  status = 'ready',
  menu,
  connect,
  fetcher = fetchLog,
  deleter = deleteFromLog,
  daysOff: initialDaysOff = WEEKEND,
  saveDaysOff,
}: {
  name: string
  timeZone: string
  /** Whether the profile (and so the right time zone) is ready yet. */
  status?: 'loading' | 'ready' | 'error'
  /** The avatar menu, top right. */
  menu: React.ReactNode
  /** How to connect an AI app, shown beside the log. */
  connect?: React.ReactNode
  fetcher?: LogFetcher
  deleter?: LogDeleter | null
  daysOff?: Weekday[]
  saveDaysOff?: (daysOff: Weekday[]) => Promise<void>
}) {
  const now = useNow()
  const { hour } = clockInZone(now, timeZone)
  const part = partOfDay(hour)
  const clock = clockParts(now, timeZone)

  const [daysOff, setDaysOff] = useState(initialDaysOff)
  const [open, setOpen] = useState(false)
  const [chaptersOpen, setChaptersOpen] = useState(false)
  /** Bumped when the log panel closes, so anything deleted there disappears here too. */
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<LogState>({ status: 'loading' })

  useEffect(() => {
    if (status !== 'ready') return
    let active = true
    const today = dateInZone(new Date(), timeZone)
    fetcher(addDays(today, -(LOG_PAGE_DAYS - 1)), today)
      .then((log) => active && setState({ status: 'ready', log }))
      .catch((error: unknown) => {
        console.warn('Could not load the log:', error)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [status, timeZone, fetcher, version])

  const log = state.status === 'ready' ? state.log : null
  const today = useMemo(() => (log ? todaysItems(log) : []), [log])
  const impact = log ? latestImpact(log.impacts) : null
  const chapters = log ? activeChapters(log) : []
  const days = log ? streak(log.today, new Set(log.entries.map((e) => e.work_date)), daysOff) : 0

  const closeLog = useCallback(() => {
    setOpen(false)
    setVersion((v) => v + 1)
  }, [setOpen, setVersion])

  async function changeDaysOff(next: Weekday[]) {
    setDaysOff(next)
    if (saveDaysOff) await saveDaysOff(next)
  }

  return (
    <div className="m-screen relative isolate flex min-h-dvh flex-col overflow-hidden text-white">
      <Scene part={part} />

      <header className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-6">
        <Wordmark tone="white" className="h-7 w-auto opacity-90 sm:h-8" />
        <div className="flex items-center gap-4">
          {days > 0 && <span className="m-soft hidden text-sm sm:inline">{t.streak(days)}</span>}
          {menu}
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <p className="m-clock tabular-nums" aria-label={`${clock.time} ${clock.period}`.trim()}>
          {clock.time}
          {clock.period && <span className="m-period">{clock.period}</span>}
        </p>
        <h1 className="m-greeting mt-1">{t.greeting(greetingFor(hour), firstName(name))}</h1>

        <div className="m-rise mt-10 w-full max-w-md" style={{ animationDelay: '220ms' }}>
          {status === 'error' || state.status === 'error' ? (
            <p role="alert" className="m-soft">
              {status === 'error' ? t.failed : logText.failed}
            </p>
          ) : !log ? (
            <p className="m-soft">{t.loading}</p>
          ) : today.length === 0 ? (
            <>
              <p className="m-prompt">{t.nothingYet}</p>
              <p className="m-soft mt-2">{t.nothingYetHint}</p>
              {log.entries.length === 0 && (
                <button type="button" onClick={() => setOpen(true)} className="m-link mt-4">
                  {t.howToConnect}
                </button>
              )}
            </>
          ) : (
            <section className="m-glass px-5 py-4 text-left" aria-label={t.todayTitle(today.length)}>
              <h2 className="m-soft text-sm">{t.todayTitle(today.length)}</h2>
              <ul className="mt-2 space-y-1.5">
                {today.slice(0, TODAY_SHOWN).map((item) => (
                  <li key={item.item_id} className="m-today-item text-[16px] leading-snug">
                    {item.what}
                  </li>
                ))}
              </ul>
              {today.length > TODAY_SHOWN && (
                <button type="button" onClick={() => setOpen(true)} className="m-link mt-2 text-sm">
                  {t.moreToday(today.length - TODAY_SHOWN)}
                </button>
              )}
            </section>
          )}
        </div>
      </main>

      <footer className="grid grid-cols-1 items-end gap-4 px-5 pb-5 sm:grid-cols-[1fr_auto_1fr] sm:px-8 sm:pb-6">
        <span className="hidden sm:block" />
        <div className="max-w-xl text-center">
          {impact && (
            <figure>
              <blockquote className="m-quote">“{impact.summary}”</blockquote>
              <figcaption className="m-soft mt-1 text-[13px]">{t.impactFrom(impact.chapter)}</figcaption>
            </figure>
          )}
        </div>
        <div className="relative flex items-center justify-center gap-2 sm:justify-end">
          {chaptersOpen && (
            <div className="m-glass m-pop absolute right-0 bottom-12 w-72 p-4 text-left" role="region" aria-label={t.chapters}>
              {chapters.length === 0 ? (
                <p className="m-soft text-sm">{t.noChapters}</p>
              ) : (
                <ul className="space-y-2">
                  {chapters.slice(0, 8).map(({ chapter, items }) => (
                    <li key={chapter.chapter_id} className="flex items-baseline justify-between gap-3 text-[14px]">
                      <span className="truncate">{chapter.name}</span>
                      <span className="m-soft shrink-0 text-[12.5px] tabular-nums">{logText.items(items)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <button type="button" onClick={() => setChaptersOpen((v) => !v)} aria-expanded={chaptersOpen} className="m-button">
            {t.chapters}
          </button>
          <button type="button" onClick={() => setOpen(true)} className="m-button m-button-solid">
            {t.openLog}
          </button>
        </div>
      </footer>

      {open && (
        <LogDrawer onClose={closeLog}>
          <LogView
            timeZone={timeZone}
            aside={connect}
            fetcher={fetcher}
            deleter={deleter}
            initialDaysOff={daysOff}
            saveDaysOff={changeDaysOff}
          />
        </LogDrawer>
      )}
    </div>
  )
}
