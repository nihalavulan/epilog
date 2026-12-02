/**
 * Rules for showing the signed-in person's log: their dates (in their own time
 * zone, the same one Epilog uses to date each Entry) and grouping by day.
 */

export interface LogItem {
  item_id: string
  what: string
  why: string | null
  who_helped: string | null
  outcome: string | null
  chapter_id: string | null
  chapter: string | null
}

export interface LogEntry {
  entry_id: string
  work_date: string
  saved_at: string
  raw_text: string
  items: LogItem[]
  corrections: { raw_text: string; saved_at: string }[]
}

export interface LogChapter {
  chapter_id: string
  name: string
  purpose: string | null
  status: string
  shipped_on: string | null
  check_in_on: string | null
}

export interface LogImpact {
  chapter: string
  noted_on: string
  summary: string
  basis: string
  link: string | null
  raw_text: string
}

export interface Log {
  today: string
  from: string
  to: string
  entries: LogEntry[]
  chapters: LogChapter[]
  impacts: LogImpact[]
}

/** How many days the log shows at first, and adds with each "Show earlier". */
export const LOG_PAGE_DAYS = 30

/** The calendar date (YYYY-MM-DD) at `now` in a time zone, e.g. "Asia/Kolkata". */
export function dateInZone(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

/** A YYYY-MM-DD date moved by a number of days. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Today", "Yesterday", or a short date like "Mon, 30 Nov" (with the year if it's not this year). */
export function dayLabel(date: string, today: string): string {
  if (date === today) return 'Today'
  if (date === addDays(today, -1)) return 'Yesterday'
  const d = new Date(`${date}T00:00:00Z`)
  const weekday = WEEKDAYS[d.getUTCDay()]
  const month = MONTHS[d.getUTCMonth()]
  const year = date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${d.getUTCFullYear()}`
  return `${weekday}, ${d.getUTCDate()} ${month}${year}`
}

export interface LogDay {
  date: string
  entries: LogEntry[]
}

/** Entries grouped by work date, newest day first, and in saved order within a day. */
export function groupByDay(entries: LogEntry[]): LogDay[] {
  const days = new Map<string, LogEntry[]>()
  for (const entry of entries) {
    const list = days.get(entry.work_date) ?? []
    list.push(entry)
    days.set(entry.work_date, list)
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, list]) => ({ date, entries: [...list].sort((x, y) => x.saved_at.localeCompare(y.saved_at)) }))
}

/** Where a Chapter is: in progress, or when it shipped. */
export function chapterStatus(chapter: LogChapter, today: string): string {
  if (chapter.status !== 'shipped' || !chapter.shipped_on) return 'In progress'
  return `Shipped ${dayLabel(chapter.shipped_on, today).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())}`
}

/** When Epilog next asks about a Chapter's Impact, if it will. */
export function checkInLine(chapter: LogChapter, today: string): string | null {
  if (!chapter.check_in_on) return null
  const when = dayLabel(chapter.check_in_on, today)
  return `Impact check-in ${/^(Today|Yesterday)$/.test(when) ? when.toLowerCase() : `on ${when}`}`
}
