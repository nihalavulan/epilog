import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addDays, chapterStatus, checkInLine, dateInZone, dayLabel, groupByDay, type LogEntry } from '../src/features/log/logRules.ts'

const entry = (id: string, date: string, saved: string): LogEntry => ({
  entry_id: id,
  work_date: date,
  saved_at: saved,
  raw_text: 'x',
  items: [],
  corrections: [],
})

describe('log', () => {
  it('uses the date in the person\'s own time zone', () => {
    const lateUtc = new Date('2026-12-02T20:00:00Z')
    assert.equal(dateInZone(lateUtc, 'Asia/Kolkata'), '2026-12-03')
    assert.equal(dateInZone(lateUtc, 'Europe/London'), '2026-12-02')
    assert.equal(dateInZone(lateUtc, 'Not/AZone'), '2026-12-02')
  })

  it('moves dates across months and years', () => {
    assert.equal(addDays('2026-12-02', -29), '2026-11-03')
    assert.equal(addDays('2026-01-01', -1), '2025-12-31')
  })

  it('labels days plainly', () => {
    assert.equal(dayLabel('2026-12-02', '2026-12-02'), 'Today')
    assert.equal(dayLabel('2026-12-01', '2026-12-02'), 'Yesterday')
    assert.equal(dayLabel('2026-11-30', '2026-12-02'), 'Mon, 30 Nov')
    assert.equal(dayLabel('2025-11-30', '2026-12-02'), 'Sun, 30 Nov 2025')
  })

  it('groups Entries by day, newest day first', () => {
    const days = groupByDay([
      entry('a', '2026-12-01', '2026-12-01T10:00:00Z'),
      entry('c', '2026-12-02', '2026-12-02T18:00:00Z'),
      entry('b', '2026-12-02', '2026-12-02T09:00:00Z'),
    ])
    assert.deepEqual(days.map((d) => d.date), ['2026-12-02', '2026-12-01'])
    assert.deepEqual(days[0].entries.map((e) => e.entry_id), ['b', 'c'])
  })

  it('describes where a Chapter is', () => {
    const base = { chapter_id: 'x', name: 'Alerts', purpose: null }
    assert.equal(chapterStatus({ ...base, status: 'in_progress', shipped_on: null, check_in_on: null }, '2026-12-02'), 'In progress')
    const shipped = { ...base, status: 'shipped', shipped_on: '2026-12-02', check_in_on: '2026-12-16' }
    assert.equal(chapterStatus(shipped, '2026-12-02'), 'Shipped today')
    assert.equal(checkInLine(shipped, '2026-12-02'), 'Impact check-in on Wed, 16 Dec')
    assert.equal(checkInLine({ ...shipped, check_in_on: null }, '2026-12-02'), null)
  })
})
