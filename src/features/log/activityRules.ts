/**
 * Rules for the activity grid: which days were logged, which are days off,
 * and the streak. A day off never breaks a streak, and today never does
 * either (there's still time to log it).
 */
import { addDays } from './logRules.ts'

/** Weekdays numbered like getDay(): 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export const WEEKEND: Weekday[] = [0, 6]

/** How many weeks the grid shows. */
export const GRID_WEEKS = 18

export type DayKind = 'logged' | 'off' | 'missed' | 'today' | 'future'

export interface GridDay {
  date: string
  kind: DayKind
}

export function weekday(date: string): Weekday {
  return new Date(`${date}T00:00:00Z`).getUTCDay() as Weekday
}

export function isWeekendOnly(daysOff: Weekday[]): boolean {
  return daysOff.length === 2 && daysOff.includes(0) && daysOff.includes(6)
}

/** What one day looks like. A logged day off still counts as logged. */
export function dayKind(date: string, today: string, logged: Set<string>, daysOff: Weekday[]): DayKind {
  if (date > today) return 'future'
  if (logged.has(date)) return 'logged'
  if (daysOff.includes(weekday(date))) return 'off'
  return date === today ? 'today' : 'missed'
}

/**
 * The grid as columns of weeks (Monday to Sunday), oldest first, ending with
 * the week that holds today.
 */
export function activityGrid(today: string, logged: Set<string>, daysOff: Weekday[], weeks = GRID_WEEKS): GridDay[][] {
  const sinceMonday = (weekday(today) + 6) % 7
  const start = addDays(today, -sinceMonday - (weeks - 1) * 7)
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d)
      return { date, kind: dayKind(date, today, logged, daysOff) }
    }),
  )
}

/**
 * Logged work days in a row, ending today or on the last work day before it.
 * Days off are skipped (logging on one still adds to the streak). An
 * unlogged today doesn't end it.
 */
export function streak(today: string, logged: Set<string>, daysOff: Weekday[], maxDays = 366): number {
  let count = 0
  for (let i = 0; i < maxDays; i++) {
    const date = addDays(today, -i)
    if (logged.has(date)) count++
    else if (date === today || daysOff.includes(weekday(date))) continue
    else break
  }
  return count
}

const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** "Weekend" for Saturday and Sunday, otherwise the days, like "Fri" or "Fri, Sat". */
export function daysOffName(daysOff: Weekday[]): string {
  if (isWeekendOnly(daysOff)) return 'Weekend'
  return [...daysOff].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => SHORT[d]).join(', ')
}

export const WEEKDAY_SHORT = SHORT
