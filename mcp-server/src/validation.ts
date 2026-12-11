/**
 * Every tool input is checked here before it reaches the database, which
 * checks it again. The AI's output is only a suggestion: anything outside
 * these rules is refused with a message the AI can act on.
 * Limits match the table constraints in supabase/schema/001_init.sql.
 */
import { z } from 'zod'

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1, 'must not be empty')
    .max(max, `must be at most ${max} characters`)

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `must be at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined))

const uuid = z.uuid('must be an id returned by Epilog')

/** A calendar date, YYYY-MM-DD, that really exists (no 2026-02-30). */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date written as YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'must be a real date')

const chapterName = text(120)

const itemSchema = z
  .object({
    what: text(1000).describe('One thing the user did, in plain words.'),
    why: optionalText(1000).describe('Why it mattered, only if the user said so.'),
    who_helped: optionalText(500).describe('Who helped or was helped, only if the user said so.'),
    outcome: optionalText(1000).describe('A result the user actually stated. Never guess one.'),
    chapter_id: uuid.optional().describe('An existing Chapter from read_my_day.'),
    new_chapter: chapterName.optional().describe('The name of a Chapter in new_chapters.'),
  })
  .strict()
  .refine((item) => !(item.chapter_id && item.new_chapter), {
    message: 'an item can have chapter_id or new_chapter, not both',
  })

const newChapterSchema = z
  .object({
    name: chapterName.describe('Short name for the feature, project or thread of work.'),
    purpose: optionalText(500).describe('What it is for, in the user\'s words.'),
    earlier_item_ids: z
      .array(uuid)
      .max(50)
      .optional()
      .describe('Related earlier items with no Chapter (recent_items_without_chapter) to move into it.'),
  })
  .strict()

const shippedSchema = z
  .object({
    chapter_id: uuid.optional(),
    new_chapter: chapterName.optional(),
    check_in_on: isoDate
      .optional()
      .describe('When to ask about its Impact. Leave out to use two weeks after the work date.'),
  })
  .strict()
  .refine((s) => Boolean(s.chapter_id) !== Boolean(s.new_chapter), {
    message: 'a shipped Chapter needs exactly one of chapter_id or new_chapter',
  })

export const saveEntryShape = {
  raw_text: text(20000).describe(
    "The user's own words about their day, exactly as they wrote them, including answers to follow-ups. Never rewrite or add to them.",
  ),
  items: z.array(itemSchema).min(1).max(30).describe('The separate things the user did, found in raw_text.'),
  work_date: isoDate
    .optional()
    .describe("Leave out for today. Only set when the user said the work was on another day (up to 30 days ago)."),
  new_chapters: z
    .array(newChapterSchema)
    .max(5)
    .optional()
    .describe('New Chapters the user agreed to in this chat. Leave out otherwise.'),
  shipped: z
    .array(shippedSchema)
    .max(10)
    .optional()
    .describe('Chapters the user said shipped (went live) today or on work_date.'),
}

export const saveEntrySchema = z.object(saveEntryShape).strict().superRefine((input, ctx) => {
  const declared = new Set((input.new_chapters ?? []).map((c) => c.name.toLowerCase()))
  if (declared.size !== (input.new_chapters ?? []).length) {
    ctx.addIssue({ code: 'custom', path: ['new_chapters'], message: 'new Chapter names must be different' })
  }
  input.items.forEach((item, i) => {
    if (item.new_chapter && !declared.has(item.new_chapter.toLowerCase())) {
      ctx.addIssue({ code: 'custom', path: ['items', i, 'new_chapter'], message: 'must name one of new_chapters' })
    }
  })
  ;(input.shipped ?? []).forEach((s, i) => {
    if (s.new_chapter && !declared.has(s.new_chapter.toLowerCase())) {
      ctx.addIssue({ code: 'custom', path: ['shipped', i, 'new_chapter'], message: 'must name one of new_chapters' })
    }
  })
})

export type SaveEntryInput = z.infer<typeof saveEntrySchema>

export const saveCorrectionShape = {
  entry_id: uuid.describe('The Entry being corrected, from read_my_day, save_entry or read_recap.'),
  raw_text: text(5000).describe("The user's correction in their own words. The original Entry is never changed."),
}
export const saveCorrectionSchema = z.object(saveCorrectionShape).strict()

export const deleteFromLogShape = {
  entry_ids: z
    .array(uuid)
    .max(50)
    .optional()
    .describe('Whole Entries to delete, with their items, corrections and the user\'s words (from read_my_day or read_recap).'),
  item_ids: z
    .array(uuid)
    .max(100)
    .optional()
    .describe('Single items to delete. An Entry left with no items is deleted too.'),
}
export const deleteFromLogSchema = z
  .object(deleteFromLogShape)
  .strict()
  .refine((d) => (d.entry_ids?.length ?? 0) + (d.item_ids?.length ?? 0) > 0, {
    message: 'choose at least one entry_id or item_id',
  })

export const saveChapterShape = {
  item_ids: z
    .array(uuid)
    .min(1)
    .max(50)
    .describe('Already-saved items with no Chapter (from recent_items_without_chapter, entries_today or save_entry) to put in the Chapter.'),
  chapter_id: uuid.optional().describe('An existing Chapter from read_my_day. Leave out when creating a new one.'),
  name: chapterName.optional().describe('Name of a new Chapter the user agreed to. Leave out when using chapter_id.'),
  purpose: optionalText(500).describe("For a new Chapter: what it is for, in the user's words."),
}

export const saveChapterSchema = z
  .object(saveChapterShape)
  .strict()
  .refine((input) => Boolean(input.chapter_id) !== Boolean(input.name), {
    message: 'give exactly one of chapter_id or name',
    path: ['chapter_id'],
  })
  .refine((input) => !(input.chapter_id && input.purpose), {
    message: 'purpose only belongs to a new Chapter',
    path: ['purpose'],
  })

export const saveCheckInShape = {
  chapter_id: uuid.describe('The shipped Chapter from check_in_due (or one the user named).'),
  answer: z
    .enum(['impact', 'later', 'skipped'])
    .describe("impact: the user described a result. later: too early to tell. skipped: the user didn't want to answer."),
  raw_text: optionalText(20000).describe("For impact: the user's own words about the result."),
  summary: optionalText(1000).describe('For impact: a one-line summary of only what the user said.'),
  basis: z
    .enum(['noticed', 'feedback', 'measured'])
    .optional()
    .describe('For impact: how the user knows. noticed = their own observation, feedback = someone told them, measured = a number or metric.'),
  link: z
    .string()
    .trim()
    .max(2000)
    .regex(/^https:\/\/\S+$/, 'must be an https link')
    .optional()
    .describe('For impact: a link the user gave (https only).'),
  next_check_in_on: isoDate
    .optional()
    .describe('Required for later. For impact, only if the user wants to check again.'),
}

export const saveCheckInSchema = z.object(saveCheckInShape).strict().superRefine((input, ctx) => {
  if (input.answer === 'impact') {
    for (const key of ['raw_text', 'summary', 'basis'] as const) {
      if (!input[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'is required for an impact answer' })
    }
  } else {
    for (const key of ['raw_text', 'summary', 'basis', 'link'] as const) {
      if (input[key]) ctx.addIssue({ code: 'custom', path: [key], message: `only belongs to an impact answer` })
    }
  }
  if (input.answer === 'later' && !input.next_check_in_on) {
    ctx.addIssue({ code: 'custom', path: ['next_check_in_on'], message: 'is required for a later answer' })
  }
  if (input.answer === 'skipped' && input.next_check_in_on) {
    ctx.addIssue({ code: 'custom', path: ['next_check_in_on'], message: 'use answer later to move the check-in' })
  }
})

export const readDaySchema = z.object({}).strict()

export const readRecapShape = {
  from: isoDate.describe('First day to include (YYYY-MM-DD).'),
  to: isoDate.describe('Last day to include (YYYY-MM-DD). At most one year after from.'),
}
export const readRecapSchema = z
  .object(readRecapShape)
  .strict()
  .refine((input) => input.from <= input.to, { message: 'from must be on or before to', path: ['from'] })

/** A short, readable list of what was wrong, for the AI to fix and try again. */
export function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.length ? issue.path.join('.') : 'input'} ${issue.message}`)
    .join('; ')
}
