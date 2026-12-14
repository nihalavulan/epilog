/**
 * Rules for the new full-screen look (the "momentum" UI) and the switch
 * between it and the classic log. The choice is kept in this browser only.
 */
import type { Log, LogChapter, LogImpact, LogItem } from '../log/logRules.ts'

export type UiChoice = 'classic' | 'momentum'

export const UI_CHOICE_KEY = 'epilog.ui'

/** Reads a stored choice; anything unknown (or nothing) means the classic log. */
export function parseUiChoice(stored: string | null | undefined): UiChoice {
  return stored === 'momentum' ? 'momentum' : 'classic'
}

export type PartOfDay = 'dawn' | 'day' | 'dusk' | 'night'

/** Which sky to paint for an hour (0–23) in the person's time zone. */
export function partOfDay(hour: number): PartOfDay {
  if (hour >= 5 && hour < 10) return 'dawn'
  if (hour >= 10 && hour < 17) return 'day'
  if (hour >= 17 && hour < 21) return 'dusk'
  return 'night'
}

/** "Good morning", "Good afternoon" or "Good evening" for an hour (0–23). */
export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** The first word of a Google name, or '' when there is no name. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

/** The hour and minute (24-hour) at `now` in a time zone. */
export function clockInZone(now: Date, timeZone: string): { hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now)
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
    return { hour: get('hour') % 24, minute: get('minute') }
  } catch {
    return { hour: now.getHours(), minute: now.getMinutes() }
  }
}

/** Everything logged for today, in saved order. */
export function todaysItems(log: Log): LogItem[] {
  return log.entries
    .filter((e) => e.work_date === log.today)
    .sort((a, b) => a.saved_at.localeCompare(b.saved_at))
    .flatMap((e) => e.items)
}

/** The newest Impact, to show at the foot of the screen, or null when there is none. */
export function latestImpact(impacts: LogImpact[]): LogImpact | null {
  return [...impacts].sort((a, b) => b.noted_on.localeCompare(a.noted_on))[0] ?? null
}

/** Chapters still in progress, the ones with the most items first. */
export function activeChapters(log: Log): { chapter: LogChapter; items: number }[] {
  const counts = new Map<string, number>()
  for (const e of log.entries) for (const i of e.items) if (i.chapter_id) counts.set(i.chapter_id, (counts.get(i.chapter_id) ?? 0) + 1)
  return log.chapters
    .filter((c) => c.status !== 'shipped')
    .map((chapter) => ({ chapter, items: counts.get(chapter.chapter_id) ?? 0 }))
    .sort((a, b) => b.items - a.items || a.chapter.name.localeCompare(b.chapter.name))
}
