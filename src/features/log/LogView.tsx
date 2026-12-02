import { useEffect, useState } from 'react'
import { labels, logText } from '../../config/labels.ts'
import { fetchLog } from './logRemote.ts'
import {
  addDays,
  chapterStatus,
  checkInLine,
  dateInZone,
  dayLabel,
  groupByDay,
  LOG_PAGE_DAYS,
  type Log,
  type LogChapter,
  type LogEntry,
  type LogImpact,
} from './logRules.ts'

/** Furthest back the log goes, matching the one-year limit of a recap. */
const MAX_DAYS_BACK = 365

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

function Detail({ label, text }: { label: string; text: string | null }) {
  if (!text) return null
  return (
    <p className="mt-1 text-sm leading-relaxed text-ink/65">
      <span className="font-medium text-ink/80">{label}:</span> {text}
    </p>
  )
}

function EntryCard({ entry }: { entry: LogEntry }) {
  return (
    <article className="rounded-2xl border border-line bg-white">
      <ul className="divide-y divide-line">
        {entry.items.map((item) => (
          <li key={item.item_id} className="px-5 py-4">
            <p className="text-[16px] leading-relaxed">{item.what}</p>
            <Detail label={logText.outcome} text={item.outcome} />
            <Detail label={logText.why} text={item.why} />
            <Detail label={logText.whoHelped} text={item.who_helped} />
            <span className={item.chapter ? 'chip mt-2' : 'chip chip-quiet mt-2'}>{item.chapter ?? logText.noChapter}</span>
          </li>
        ))}
      </ul>
      <details className="group border-t border-line px-5 py-3">
        <summary className="cursor-pointer list-none text-sm font-medium text-ink/60 hover:text-ink">
          <span className="group-open:hidden">Show {logText.yourWords.toLowerCase()}</span>
          <span className="hidden group-open:inline">Hide {logText.yourWords.toLowerCase()}</span>
        </summary>
        <p className="mt-3 border-l-2 border-indigo-light pl-4 text-[15px] leading-relaxed whitespace-pre-wrap text-ink/80">
          {entry.raw_text}
        </p>
      </details>
      {entry.corrections.map((c) => (
        <p key={c.saved_at} className="mx-5 mb-4 rounded-xl bg-mist px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
          <span className="font-medium">{logText.correction}:</span> {c.raw_text}
        </p>
      ))}
    </article>
  )
}

function Chapters({ chapters, impacts, today }: { chapters: LogChapter[]; impacts: LogImpact[]; today: string }) {
  if (chapters.length === 0) return null
  return (
    <section>
      <h3 className="heading text-xl">{logText.chaptersTitle}</h3>
      <ul className="mt-4 space-y-3">
        {[...chapters]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((chapter) => (
            <li key={chapter.chapter_id} className="rounded-2xl border border-line bg-white p-4">
              <p className="heading text-lg">{chapter.name}</p>
              {chapter.purpose && <p className="mt-1 text-sm leading-relaxed text-ink/65">{chapter.purpose}</p>}
              <span className={chapter.status === 'shipped' ? 'chip chip-shipped mt-2' : 'chip chip-quiet mt-2'}>
                {chapterStatus(chapter, today)}
              </span>
              {checkInLine(chapter, today) && <p className="mt-2 text-xs text-ink/55">{checkInLine(chapter, today)}</p>}
              {impacts
                .filter((m) => m.chapter === chapter.name)
                .map((m) => (
                  <div key={`${m.noted_on}-${m.summary}`} className="mt-3 rounded-xl bg-mist p-3 text-sm leading-relaxed">
                    <p>{m.summary}</p>
                    <p className="mt-1 text-xs text-ink/55">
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
            </li>
          ))}
      </ul>
    </section>
  )
}

/** The signed-in person's log, newest day first, a month at a time. Read-only. */
export function LogView({ timeZone, aside }: { timeZone: string; aside?: React.ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    const today = dateInZone(new Date(), timeZone)
    fetchLog(addDays(today, -(LOG_PAGE_DAYS - 1)), today)
      .then((log) => {
        if (!active) return
        setState({ status: 'ready', log, loadingMore: false, moreFailed: false })
      })
      .catch((error: unknown) => {
        console.warn('Could not load the log:', error)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [timeZone])

  if (state.status === 'loading') return <p className="text-ink/60">{logText.loading}</p>
  if (state.status === 'error') {
    return (
      <p role="alert" className="text-base text-red-700">
        {logText.failed}
      </p>
    )
  }

  const { log } = state
  const oldest = addDays(log.today, -MAX_DAYS_BACK)
  const canLoadMore = log.from > oldest

  async function loadEarlier() {
    if (state.status !== 'ready') return
    setState({ ...state, loadingMore: true, moreFailed: false })
    const to = addDays(log.from, -1)
    const from = [addDays(to, -(LOG_PAGE_DAYS - 1)), oldest].sort().at(-1)!
    try {
      const older = await fetchLog(from, to)
      setState({ status: 'ready', log: merge(log, older), loadingMore: false, moreFailed: false })
    } catch (error) {
      console.warn('Could not load earlier days:', error)
      setState({ status: 'ready', log, loadingMore: false, moreFailed: true })
    }
  }

  const days = groupByDay(log.entries)
  const itemCount = (entries: LogEntry[]) => entries.reduce((n, e) => n + e.items.length, 0)

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
      <div>
        {days.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center">
            <p className="heading text-2xl">{logText.emptyTitle}</p>
            <p className="mx-auto mt-3 max-w-sm leading-relaxed text-ink/65">
              {log.from === addDays(log.today, -(LOG_PAGE_DAYS - 1)) ? logText.empty : logText.emptyRange}
            </p>
          </div>
        ) : (
          <ol className="space-y-10">
            {days.map((day) => (
              <li key={day.date}>
                <h3 className="flex items-baseline justify-between gap-3">
                  <span className="heading text-2xl">{dayLabel(day.date, log.today)}</span>
                  <span className="text-sm text-ink/50">{logText.items(itemCount(day.entries))}</span>
                </h3>
                <div className="mt-3 space-y-3">
                  {day.entries.map((entry) => (
                    <EntryCard key={entry.entry_id} entry={entry} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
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

      <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
        <Chapters chapters={log.chapters} impacts={log.impacts} today={log.today} />
        {aside}
      </aside>
    </div>
  )
}
