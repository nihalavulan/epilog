import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { daysOffName, isRestDay, streak, WEEKEND, type Weekday } from '../src/features/log/activityRules.ts'

// 2026-12-06 is a Sunday; 12-05 Saturday; 12-04 Friday.
const today = '2026-12-06'

describe('activity', () => {
  it('shows an unlogged weekend as rest, not a gap', () => {
    assert.equal(isRestDay('2026-12-05', 0, WEEKEND), true)
    assert.equal(isRestDay('2026-12-04', 0, WEEKEND), false)
    assert.equal(isRestDay('2026-12-05', 0, []), false)
  })

  it('shows a logged day off as logged', () => {
    assert.equal(isRestDay('2026-12-05', 2, WEEKEND), false)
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

  it('names the days off', () => {
    assert.equal(daysOffName(WEEKEND), 'Weekend')
    assert.equal(daysOffName([0, 5] as Weekday[]), 'Fri, Sun')
  })
})
