import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readConfig } from '../src/config.ts'
import { serverInstructions } from '../src/instructions.ts'
import { explainDbError } from '../src/tools.ts'
import { deleteFromLogSchema, readRecapSchema, saveChapterSchema, saveCheckInSchema, saveCorrectionSchema, saveEntrySchema } from '../src/validation.ts'

const id = '7f1c2a9e-4b3d-4c5e-9f6a-1b2c3d4e5f60'

test('a plain Entry is accepted and trimmed', () => {
  const r = saveEntrySchema.parse({ raw_text: ' Fixed login. ', items: [{ what: ' Fixed login ', why: '  ' }] })
  assert.equal(r.raw_text, 'Fixed login.')
  assert.equal(r.items[0].what, 'Fixed login')
  assert.equal(r.items[0].why, undefined)
})

test('an Entry needs words and 1 to 30 items', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: '  ', items: [{ what: 'x' }] }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [] }).success, false)
  const many = Array.from({ length: 31 }, () => ({ what: 'x' }))
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: many }).success, false)
})

test('unknown fields are refused, so the AI cannot add a project or company', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], project: 'Momentum' }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x', company: 'Skydda' }] }).success, false)
})

test('limits match the database', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x'.repeat(20001), items: [{ what: 'x' }] }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x'.repeat(1001) }] }).success, false)
})

test('dates must be real YYYY-MM-DD dates', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], work_date: '2026-02-30' }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], work_date: '2/12/2026' }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], work_date: '2026-12-01' }).success, true)
})

test('Chapter ids must be ids, and an item uses one Chapter', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x', chapter_id: 'Alerts' }] }).success, false)
  const both = { raw_text: 'x', items: [{ what: 'x', chapter_id: id, new_chapter: 'Alerts' }], new_chapters: [{ name: 'Alerts' }] }
  assert.equal(saveEntrySchema.safeParse(both).success, false)
})

test('a new Chapter must be declared, once', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x', new_chapter: 'Alerts' }] }).success, false)
  const ok = { raw_text: 'x', items: [{ what: 'x', new_chapter: 'alerts' }], new_chapters: [{ name: 'Alerts' }], shipped: [{ new_chapter: 'ALERTS' }] }
  assert.equal(saveEntrySchema.safeParse(ok).success, true)
  const twice = { raw_text: 'x', items: [{ what: 'x' }], new_chapters: [{ name: 'Alerts' }, { name: 'alerts' }] }
  assert.equal(saveEntrySchema.safeParse(twice).success, false)
})

test('a shipped Chapter names exactly one Chapter', () => {
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], shipped: [{}] }).success, false)
  assert.equal(saveEntrySchema.safeParse({ raw_text: 'x', items: [{ what: 'x' }], shipped: [{ chapter_id: id }] }).success, true)
})

test('an impact answer needs words, a summary and a basis', () => {
  assert.equal(saveCheckInSchema.safeParse({ chapter_id: id, answer: 'impact', raw_text: 'Faster' }).success, false)
  const ok = { chapter_id: id, answer: 'impact', raw_text: 'No difference yet', summary: 'No difference', basis: 'noticed' }
  assert.equal(saveCheckInSchema.safeParse(ok).success, true)
  assert.equal(saveCheckInSchema.safeParse({ ...ok, link: 'http://example.com' }).success, false)
  assert.equal(saveCheckInSchema.safeParse({ ...ok, basis: 'guessed' }).success, false)
})

test('later needs a date; skipped takes nothing else', () => {
  assert.equal(saveCheckInSchema.safeParse({ chapter_id: id, answer: 'later' }).success, false)
  assert.equal(saveCheckInSchema.safeParse({ chapter_id: id, answer: 'later', next_check_in_on: '2026-12-20' }).success, true)
  assert.equal(saveCheckInSchema.safeParse({ chapter_id: id, answer: 'skipped' }).success, true)
  assert.equal(saveCheckInSchema.safeParse({ chapter_id: id, answer: 'skipped', summary: 'Great' }).success, false)
})

test('grouping items names exactly one Chapter', () => {
  assert.equal(saveChapterSchema.safeParse({ item_ids: [id], name: 'Momentum' }).success, true)
  assert.equal(saveChapterSchema.safeParse({ item_ids: [id], chapter_id: id }).success, true)
  assert.equal(saveChapterSchema.safeParse({ item_ids: [id] }).success, false)
  assert.equal(saveChapterSchema.safeParse({ item_ids: [id], chapter_id: id, name: 'Momentum' }).success, false)
  assert.equal(saveChapterSchema.safeParse({ item_ids: [], name: 'Momentum' }).success, false)
  assert.equal(saveChapterSchema.safeParse({ item_ids: [id], chapter_id: id, purpose: 'x' }).success, false)
})

test('corrections and recaps are checked', () => {
  assert.equal(saveCorrectionSchema.safeParse({ entry_id: id, raw_text: ' ' }).success, false)
  assert.equal(saveCorrectionSchema.safeParse({ entry_id: id, raw_text: 'It was Tuesday' }).success, true)
  assert.equal(readRecapSchema.safeParse({ from: '2026-12-02', to: '2026-12-01' }).success, false)
  assert.equal(readRecapSchema.safeParse({ from: '2026-11-25', to: '2026-12-01' }).success, true)
})

test('database errors are explained without internal details', () => {
  assert.match(explainDbError({ code: '22023', message: 'The work date is after today' }), /after today/)
  assert.match(explainDbError({ code: 'XX000', message: 'secret internal detail' }), /could not complete/)
  assert.doesNotMatch(explainDbError({ code: 'XX000', message: 'secret internal detail' }), /secret/)
})

test('dev tells the AI it is only for testing; prod does not', () => {
  assert.match(serverInstructions('dev'), /THIS IS EPILOG DEV/)
  assert.doesNotMatch(serverInstructions('prod'), /DEV/)
  assert.match(serverInstructions('prod'), /at most 2 follow-up/)
  assert.match(serverInstructions('prod'), /Never invent results/)
})

test('config picks the schema from the environment and refuses secret keys', () => {
  const base = { PORT: '4100', PUBLIC_URL: 'https://x.example.com/mcp', SUPABASE_URL: 'https://p.supabase.co/', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }
  assert.equal(readConfig({ ...base, EPILOG_ENV: 'prod' }).schema, 'public')
  assert.equal(readConfig({ ...base, EPILOG_ENV: 'dev' }).schema, 'dev')
  assert.equal(readConfig({ ...base, EPILOG_ENV: 'dev' }).supabaseUrl, 'https://p.supabase.co')
  assert.throws(() => readConfig({ ...base, EPILOG_ENV: 'staging' }))
  assert.throws(() => readConfig({ ...base, EPILOG_ENV: 'dev', SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }))
  assert.throws(() => readConfig({ ...base, EPILOG_ENV: 'dev', PUBLIC_URL: 'http://x.example.com/mcp' }))
})

test('a delete needs at least one Entry or item, and only Epilog ids', () => {
  assert.equal(deleteFromLogSchema.safeParse({}).success, false)
  assert.equal(deleteFromLogSchema.safeParse({ entry_ids: [], item_ids: [] }).success, false)
  assert.equal(deleteFromLogSchema.safeParse({ item_ids: ['not-an-id'] }).success, false)
  assert.equal(deleteFromLogSchema.safeParse({ entry_ids: [id], extra: true }).success, false)
  assert.equal(deleteFromLogSchema.safeParse({ entry_ids: [id] }).success, true)
  assert.equal(deleteFromLogSchema.safeParse({ item_ids: [id] }).success, true)
})

test('the instructions ask for a clear yes before deleting', () => {
  assert.match(serverInstructions('prod'), /delete_from_log/)
  assert.match(serverInstructions('prod'), /clear yes/)
})
