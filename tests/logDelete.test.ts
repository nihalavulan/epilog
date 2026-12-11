import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { plannedDelete, withoutDeleted, type Log, type LogEntry } from '../src/features/log/logRules.ts'

const item = (id: string) => ({ item_id: id, what: id, why: null, who_helped: null, outcome: null, chapter_id: null, chapter: null })
const entry = (id: string, items: string[]): LogEntry => ({
  entry_id: id,
  work_date: '2026-12-03',
  saved_at: '2026-12-03T10:00:00Z',
  raw_text: 'x',
  items: items.map(item),
  corrections: [],
})
const log = (entries: LogEntry[]): Log => ({ today: '2026-12-11', from: '2026-08-14', to: '2026-12-11', entries, chapters: [], impacts: [] })

describe('deleting from the log', () => {
  const entries = [entry('work', ['kt', 'side']), entry('momentum', ['m1', 'm2'])]

  it('deletes one item and keeps its Entry while other items remain', () => {
    const d = plannedDelete(entries, [], ['side'])
    assert.deepEqual(d.deleted_entries, [])
    assert.deepEqual(d.deleted_items, [{ item_id: 'side' }])
    const after = withoutDeleted(log(entries), d)
    assert.deepEqual(after.entries.map((e) => e.items.map((i) => i.item_id)), [['kt'], ['m1', 'm2']])
  })

  it('deletes a whole Entry with all its items', () => {
    const d = plannedDelete(entries, ['momentum'], [])
    assert.deepEqual(d.deleted_entries, [{ entry_id: 'momentum' }])
    assert.deepEqual(d.deleted_items, [{ item_id: 'm1' }, { item_id: 'm2' }])
    assert.deepEqual(withoutDeleted(log(entries), d).entries.map((e) => e.entry_id), ['work'])
  })

  it('deletes an Entry once its last item goes', () => {
    const d = plannedDelete(entries, [], ['m1', 'm2'])
    assert.deepEqual(d.deleted_entries, [{ entry_id: 'momentum' }])
    assert.deepEqual(withoutDeleted(log(entries), d).entries.map((e) => e.entry_id), ['work'])
  })
})
