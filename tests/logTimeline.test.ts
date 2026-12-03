import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { activityGrid, filterByChapter, groupByDay, groupTimeline, monthLabel, weekRange, weekStart } from '../src/features/log/logRules.ts'
import { makeSampleLog, SAMPLE_DAYS } from '../src/features/log/sampleLog.ts'

describe('log timeline', () => {
  it('starts weeks on Monday', () => {
    assert.equal(weekStart('2026-12-02'), '2026-11-30') // Wednesday
    assert.equal(weekStart('2026-11-30'), '2026-11-30') // Monday
    assert.equal(weekStart('2026-12-06'), '2026-11-30') // Sunday
  })

  it('names weeks and months plainly', () => {
    assert.equal(weekRange('2026-11-23'), '23 – 29 Nov')
    assert.equal(weekRange('2026-11-30'), '30 Nov – 6 Dec')
    assert.equal(monthLabel('2026-12', '2026-12-03'), 'December')
    assert.equal(monthLabel('2025-11', '2026-12-03'), 'November 2025')
  })

  it('gathers 120 sample days into months and weeks, newest first, losing nothing', () => {
    const log = makeSampleLog('2026-12-03')
    const days = groupByDay(log.entries)
    assert.ok(days.every((d) => d.date >= log.from && d.date <= log.today))
    const months = groupTimeline(days, log.chapters)
    const weekDays = months.flatMap((m) => m.weeks.flatMap((w) => w.days.map((d) => d.date)))
    assert.deepEqual(weekDays, days.map((d) => d.date))
    const starts = months.flatMap((m) => m.weeks.map((w) => w.start))
    assert.deepEqual(starts, [...starts].sort().reverse())
    assert.equal(log.from, '2026-08-06')
    assert.equal(SAMPLE_DAYS, 120)
  })

  it('marks the week a Chapter shipped', () => {
    const log = makeSampleLog('2026-12-03')
    const shipped = log.chapters.find((c) => c.shipped_on)!
    const week = groupTimeline(groupByDay(log.entries), log.chapters)
      .flatMap((m) => m.weeks)
      .find((w) => w.start === weekStart(shipped.shipped_on!))
    assert.ok(week?.shipped.includes(shipped.name))
  })

  it('filters to one Chapter, dropping empty days', () => {
    const log = makeSampleLog('2026-12-03')
    const only = filterByChapter(groupByDay(log.entries), 'Billing v2')
    assert.ok(only.length > 0)
    assert.ok(only.every((d) => d.entries.every((e) => e.items.length > 0 && e.items.every((i) => i.chapter === 'Billing v2'))))
  })

  it('lays the calendar out Monday to Sunday, one column a week', () => {
    const grid = activityGrid('2026-11-04', '2026-12-03', [])
    assert.equal(grid[0][0].date, '2026-11-02')
    assert.equal(grid[0][0].inRange, false)
    assert.ok(grid.every((col) => col.length === 7))
    assert.equal(grid.at(-1)![3].date, '2026-12-03')
    assert.equal(grid.at(-1)![4].inRange, false)
  })
})
