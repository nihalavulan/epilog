import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Log } from '../src/features/log/logRules.ts'
import {
  activeChapters,
  clockInZone,
  firstName,
  greetingFor,
  latestImpact,
  parseUiChoice,
  partOfDay,
  todaysItems,
} from '../src/features/momentum/uiRules.ts'

const item = (id: string, chapter_id: string | null = null) => ({
  item_id: id,
  what: id,
  why: null,
  who_helped: null,
  outcome: null,
  chapter_id,
  chapter: chapter_id,
})

const log: Log = {
  today: '2026-12-14',
  from: '2026-08-17',
  to: '2026-12-14',
  entries: [
    { entry_id: 'e2', work_date: '2026-12-14', saved_at: '2026-12-14T18:00:00Z', raw_text: '', items: [item('c', 'a')], corrections: [] },
    { entry_id: 'e1', work_date: '2026-12-14', saved_at: '2026-12-14T09:00:00Z', raw_text: '', items: [item('a', 'a'), item('b')], corrections: [] },
    { entry_id: 'e0', work_date: '2026-12-13', saved_at: '2026-12-13T09:00:00Z', raw_text: '', items: [item('z', 'b')], corrections: [] },
  ],
  chapters: [
    { chapter_id: 'a', name: 'Alpha', purpose: null, status: 'active', shipped_on: null, check_in_on: null },
    { chapter_id: 'b', name: 'Beta', purpose: null, status: 'active', shipped_on: null, check_in_on: null },
    { chapter_id: 'c', name: 'Done', purpose: null, status: 'shipped', shipped_on: '2026-12-01', check_in_on: null },
  ],
  impacts: [
    { chapter: 'Done', noted_on: '2026-12-02', summary: 'old', basis: 'noticed', link: null, raw_text: '' },
    { chapter: 'Done', noted_on: '2026-12-10', summary: 'new', basis: 'measured', link: null, raw_text: '' },
  ],
}

describe('ui choice', () => {
  it('keeps the classic log unless the new look was picked', () => {
    assert.equal(parseUiChoice(null), 'classic')
    assert.equal(parseUiChoice('nonsense'), 'classic')
    assert.equal(parseUiChoice('momentum'), 'momentum')
  })
})

describe('the new look', () => {
  it('paints the sky for the time of day', () => {
    assert.equal(partOfDay(6), 'dawn')
    assert.equal(partOfDay(13), 'day')
    assert.equal(partOfDay(19), 'dusk')
    assert.equal(partOfDay(23), 'night')
    assert.equal(partOfDay(2), 'night')
  })

  it('greets for the time of day', () => {
    assert.equal(greetingFor(8), 'Good morning')
    assert.equal(greetingFor(14), 'Good afternoon')
    assert.equal(greetingFor(22), 'Good evening')
    assert.equal(greetingFor(3), 'Good evening')
  })

  it('uses the first name only', () => {
    assert.equal(firstName('Ada Lovelace'), 'Ada')
    assert.equal(firstName('  '), '')
  })

  it('tells the time in the person’s time zone', () => {
    const now = new Date('2026-12-14T12:30:00Z')
    assert.deepEqual(clockInZone(now, 'Asia/Kolkata'), { hour: 18, minute: 0 })
    assert.deepEqual(clockInZone(now, 'UTC'), { hour: 12, minute: 30 })
  })

  it('lists today’s items in saved order', () => {
    assert.deepEqual(todaysItems(log).map((i) => i.item_id), ['a', 'b', 'c'])
  })

  it('picks the newest Impact', () => {
    assert.equal(latestImpact(log.impacts)?.summary, 'new')
    assert.equal(latestImpact([]), null)
  })

  it('lists Chapters in progress, busiest first', () => {
    assert.deepEqual(
      activeChapters(log).map((c) => [c.chapter.name, c.items]),
      [
        ['Alpha', 2],
        ['Beta', 1],
      ],
    )
  })
})
