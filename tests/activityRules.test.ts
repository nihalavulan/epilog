import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { activityGrid, dayKind, daysOffName, streak, WEEKEND, type Weekday } from '../src/features/log/activityRules.ts'

// 2026-12-06 is a Sunday; 12-05 Saturday; 12-04 Friday.
const today = '2026-12-06'

describe('activity', () => {
  it('shows an unlogged weekend as a day off, not a gap', () => {
    assert.equal(dayKind('2026-12-05', today, new Set(), WEEKEND), 'off')
    assert.equal(dayKind('2026-12-04', today, new Set(), WEEKEND), 'missed')
    assert.equal(dayKind('2026-12-05', today, new Set(), []), 'missed')
  })

  it('counts a logged day off as logged', () => {
    assert.equal(dayKind('2026-12-05', today, new Set(['2026-12-05']), WEEKEND), 'logged')
  })

  it('keeps the streak going over days off', () => {
    const logged = new Set(['2026-12-02', '2026-12-03', '2026-12-04'])
    assert.equal(streak(today, logged, WEEKEND), 3)
    assert.equal(streak(today, logged, []), 0)
  })

  it("doesn't end the streak because today isn't logged yet", () => {
    assert.equal(streak('2026-12-04', new Set(['2026-12-03', '2026-12-02']), WEEKEND), 2)
  })

  it('adds a logged day off to the streak', () => {
    assert.equal(streak(today, new Set(['2026-12-04', '2026-12-05']), WEEKEND), 2)
  })

  it('stops at a missed work day', () => {
    assert.equal(streak(today, new Set(['2026-12-04', '2026-12-02']), WEEKEND), 1)
  })

  it('lays out whole weeks from Monday, ending with this week', () => {
    const grid = activityGrid(today, new Set(), WEEKEND, 2)
    assert.equal(grid.length, 2)
    assert.equal(grid[0][0].date, '2026-11-23')
    assert.equal(grid[1][6].date, today)
  })

  it('names the days off', () => {
    assert.equal(daysOffName(WEEKEND), 'Weekend')
    assert.equal(daysOffName([0, 5] as Weekday[]), 'Fri, Sun')
  })
})
