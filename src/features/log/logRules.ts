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
export const LOG_PAGE_DAYS = 120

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

/* ---------- Timeline: days gathered into weeks and months ---------- */

export function itemCount(entries: LogEntry[]): number {
  return entries.reduce((n, e) => n + e.items.length, 0)
}

/** The Monday of the week a date falls in. */
export function weekStart(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  return addDays(date, -((weekday + 6) % 7))
}

/** A week's dates, short: "23 – 29 Nov", or "30 Nov – 6 Dec" across months. */
export function weekRange(start: string): string {
  const end = addDays(start, 6)
  const a = new Date(`${start}T00:00:00Z`)
  const b = new Date(`${end}T00:00:00Z`)
  const sameMonth = a.getUTCMonth() === b.getUTCMonth()
  return sameMonth
    ? `${a.getUTCDate()} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]}`
    : `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]}`
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "December", or "November 2025" when it isn't this year. */
export function monthLabel(month: string, today: string): string {
  const name = MONTH_NAMES[Number(month.slice(5, 7)) - 1]
  return month.slice(0, 4) === today.slice(0, 4) ? name : `${name} ${month.slice(0, 4)}`
}

export interface LogWeek {
  /** Monday, YYYY-MM-DD. */
  start: string
  days: LogDay[]
  items: number
  /** Chapters touched this week, most items first. */
  chapters: string[]
  /** Chapters that shipped this week. */
  shipped: string[]
}

export interface LogMonth {
  /** YYYY-MM. */
  month: string
  weeks: LogWeek[]
  items: number
  days: number
}

/**
 * Days (newest first) gathered into weeks, and weeks into months. A week that
 * spans two months sits under the month of its newest logged day.
 */
export function groupTimeline(days: LogDay[], chapters: LogChapter[]): LogMonth[] {
  const weeks = new Map<string, LogDay[]>()
  for (const day of days) {
    const start = weekStart(day.date)
    weeks.set(start, [...(weeks.get(start) ?? []), day])
  }
  const months = new Map<string, LogWeek[]>()
  for (const [start, list] of weeks) {
    const count = new Map<string, number>()
    for (const d of list) for (const e of d.entries) for (const i of e.items) if (i.chapter) count.set(i.chapter, (count.get(i.chapter) ?? 0) + 1)
    const end = addDays(start, 6)
    const week: LogWeek = {
      start,
      days: list,
      items: list.reduce((n, d) => n + itemCount(d.entries), 0),
      chapters: [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name),
      shipped: chapters.filter((c) => c.shipped_on && c.shipped_on >= start && c.shipped_on <= end).map((c) => c.name),
    }
    const month = list[0].date.slice(0, 7)
    months.set(month, [...(months.get(month) ?? []), week])
  }
  return [...months.entries()].map(([month, list]) => ({
    month,
    weeks: list,
    items: list.reduce((n, w) => n + w.items, 0),
    days: list.reduce((n, w) => n + w.days.length, 0),
  }))
}

/** Only the items in one Chapter; days and Entries left empty are dropped. */
export function filterByChapter(days: LogDay[], chapter: string | null): LogDay[] {
  if (!chapter) return days
  return days
    .map((day) => ({
      ...day,
      entries: day.entries
        .map((e) => ({ ...e, items: e.items.filter((i) => i.chapter === chapter) }))
        .filter((e) => e.items.length > 0),
    }))
    .filter((day) => day.entries.length > 0)
}

export interface ActivityCell {
  date: string
  items: number
  /** False for days outside what's been loaded, or still to come. */
  inRange: boolean
}

/** A calendar of item counts: one column per week (oldest first), Monday to Sunday. */
export function activityGrid(from: string, today: string, days: LogDay[]): ActivityCell[][] {
  const counts = new Map(days.map((d) => [d.date, itemCount(d.entries)]))
  const columns: ActivityCell[][] = []
  for (let start = weekStart(from); start <= today; start = addDays(start, 7)) {
    columns.push(
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(start, i)
        return { date, items: counts.get(date) ?? 0, inRange: date >= from && date <= today }
      }),
    )
  }
  return columns
}

/** What a delete removed, as the database's delete_from_log returns it. */
export interface Deleted {
  deleted_entries: { entry_id: string }[]
  deleted_items: { item_id: string }[]
}

/**
 * What deleting these Entries and items removes, by the same rule as the
 * database: an Entry left with no items goes too. Used where nothing is saved
 * (the sample preview), and to warn before deleting an Entry's last item.
 */
export function plannedDelete(entries: LogEntry[], entryIds: string[], itemIds: string[]): Deleted {
  const items = new Set(itemIds)
  const gone = new Set(entryIds)
  for (const e of entries) if (e.items.length > 0 && e.items.every((i) => items.has(i.item_id))) gone.add(e.entry_id)
  return {
    deleted_entries: entries.filter((e) => gone.has(e.entry_id)).map((e) => ({ entry_id: e.entry_id })),
    deleted_items: entries.flatMap((e) =>
      e.items.filter((i) => gone.has(e.entry_id) || items.has(i.item_id)).map((i) => ({ item_id: i.item_id })),
    ),
  }
}

/** The log without what was deleted. Chapters stay, even with no items left. */
export function withoutDeleted(log: Log, deleted: Deleted): Log {
  const entries = new Set(deleted.deleted_entries.map((e) => e.entry_id))
  const items = new Set(deleted.deleted_items.map((i) => i.item_id))
  return {
    ...log,
    entries: log.entries
      .filter((e) => !entries.has(e.entry_id))
      .map((e) => ({ ...e, items: e.items.filter((i) => !items.has(i.item_id)) })),
  }
}
