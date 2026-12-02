import { useEffect, useState } from 'react'
import { labels, logText } from '../../config/labels.ts'
import { fetchLog } from './logRemote.ts'
import {
  addDays,
  chapterStatus,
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
    <p className="mt-1 text-sm leading-relaxed text-ink/70">
      <span className="font-mono text-xs uppercase tracking-wide text-ink/50">{label}</span> {text}
    </p>
  )
}

function EntryCard({ entry }: { entry: LogEntry }) {
  return (
    <article className="rounded-xl border border-ink/10 bg-paper px-4 py-3">
      <ul className="divide-y divide-ink/5">
        {entry.items.map((item) => (
          <li key={item.item_id} className="py-2 first:pt-0 last:pb-0">
            <p className="text-base leading-relaxed">{item.what}</p>
            <Detail label={logText.outcome} text={item.outcome} />
            <Detail label={logText.why} text={item.why} />
            <Detail label={logText.whoHelped} text={item.who_helped} />
            <p className="mt-1.5">
              <span
                className={
                  item.chapter
                    ? 'inline-block rounded-full bg-indigo/10 px-2 py-0.5 font-mono text-xs text-indigo'
                    : 'inline-block rounded-full bg-ink/5 px-2 py-0.5 font-mono text-xs text-ink/50'
                }
              >
                {item.chapter ?? logText.noChapter}
              </span>
            </p>
          </li>
        ))}
      </ul>
      <details className="mt-3 border-t border-ink/10 pt-2">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-wide text-ink/50 hover:text-ink">
          {logText.yourWords}
        </summary>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink/75">{entry.raw_text}</p>
      </details>
      {entry.corrections.map((c) => (
        <p key={c.saved_at} className="mt-2 rounded-md bg-ink/5 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
          <span className="font-mono text-xs uppercase tracking-wide text-ink/50">{logText.correction}</span> {c.raw_text}
        </p>
      ))}
    </article>
  )
}

function Chapters({ chapters, impacts, today }: { chapters: LogChapter[]; impacts: LogImpact[]; today: string }) {
  if (chapters.length === 0) return null
  return (
    <section className="mt-8">
      <h3 className="font-mono text-xs uppercase tracking-wide text-ink/60">{logText.chaptersTitle}</h3>
      <ul className="mt-3 space-y-3">
        {[...chapters]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((chapter) => (
            <li key={chapter.chapter_id} className="rounded-xl border border-ink/10 px-4 py-3">
              <p className="font-serif text-lg leading-snug">{chapter.name}</p>
              {chapter.purpose && <p className="mt-0.5 text-sm text-ink/70">{chapter.purpose}</p>}
              <p className="mt-1 font-mono text-xs text-ink/60">{chapterStatus(chapter, today)}</p>
              {impacts
                .filter((m) => m.chapter === chapter.name)
                .map((m) => (
                  <p key={`${m.noted_on}-${m.summary}`} className="mt-2 text-sm leading-relaxed">
                    <span className="font-mono text-xs uppercase tracking-wide text-ink/50">
                      {labels.impact.singular} · {dayLabel(m.noted_on, today)} · {logText.basis[m.basis] ?? m.basis}
                    </span>{' '}
                    {m.summary}
                    {m.link && (
                      <>
                        {' '}
                        <a href={m.link} target="_blank" rel="noopener noreferrer" className="text-indigo underline underline-offset-2">
                          link
                        </a>
                      </>
                    )}
                  </p>
                ))}
            </li>
          ))}
      </ul>
    </section>
  )
}

/** The signed-in person's log, newest day first, a month at a time. Read-only. */
export function LogView({ timeZone, onLoaded }: { timeZone: string; onLoaded?: (hasEntries: boolean) => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    const today = dateInZone(new Date(), timeZone)
    fetchLog(addDays(today, -(LOG_PAGE_DAYS - 1)), today)
      .then((log) => {
        if (!active) return
        setState({ status: 'ready', log, loadingMore: false, moreFailed: false })
        onLoaded?.(log.entries.length > 0)
      })
      .catch((error: unknown) => {
        console.warn('Could not load the log:', error)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [timeZone, onLoaded])

  if (state.status === 'loading') return <p className="mt-6 font-mono text-sm text-ink/60">{logText.loading}</p>
  if (state.status === 'error') {
    return (
      <p role="alert" className="mt-6 text-base text-red-700">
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
    <>
      <Chapters chapters={log.chapters} impacts={log.impacts} today={log.today} />

      {days.length === 0 ? (
        <p className="mt-6 text-base leading-relaxed text-ink/75">
          {log.from === addDays(log.today, -(LOG_PAGE_DAYS - 1)) ? logText.empty : logText.emptyRange}
        </p>
      ) : (
        <ol className="mt-8 space-y-8">
          {days.map((day) => (
            <li key={day.date}>
              <h3 className="flex items-baseline justify-between gap-3">
                <span className="font-serif text-xl">{dayLabel(day.date, log.today)}</span>
                <span className="font-mono text-xs text-ink/50">{logText.items(itemCount(day.entries))}</span>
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

      <div className="mt-8">
        {canLoadMore ? (
          <button
            type="button"
            onClick={() => void loadEarlier()}
            disabled={state.loadingMore}
            className="h-10 rounded-lg border border-ink/20 px-4 text-sm font-medium transition hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-60"
          >
            {state.loadingMore ? logText.loadingEarlier : logText.showEarlier}
          </button>
        ) : (
          <p className="font-mono text-xs text-ink/50">{logText.noEarlier}</p>
        )}
        {state.moreFailed && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {logText.failed}
          </p>
        )}
      </div>
    </>
  )
}
