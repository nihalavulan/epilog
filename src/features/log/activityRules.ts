/**
 * Rules for days off: which days the calendar shows as rest, and the streak.
 * A day off never breaks a streak, and today never does either (there's
 * still time to log it).
 */
import { addDays } from './logRules.ts'

/** Weekdays numbered like getDay(): 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export const WEEKEND: Weekday[] = [0, 6]

export function weekday(date: string): Weekday {
  return new Date(`${date}T00:00:00Z`).getUTCDay() as Weekday
}

export function isWeekendOnly(daysOff: Weekday[]): boolean {
  return daysOff.length === 2 && daysOff.includes(0) && daysOff.includes(6)
}

/** True for a day off that wasn't logged: the calendar shows it as rest, not a gap. */
export function isRestDay(date: string, items: number, daysOff: Weekday[]): boolean {
  return items === 0 && daysOff.includes(weekday(date))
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

/** "Weekend" for Saturday and Sunday, otherwise the days, Monday first, like "Fri" or "Fri, Sun". */
export function daysOffName(daysOff: Weekday[]): string {
  if (isWeekendOnly(daysOff)) return 'Weekend'
  return [...daysOff].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => SHORT[d]).join(', ')
}

export const WEEKDAY_SHORT = SHORT

/** Monday first, the order the calendar and the day picker use. */
export const MONDAY_FIRST: Weekday[] = [1, 2, 3, 4, 5, 6, 0]
