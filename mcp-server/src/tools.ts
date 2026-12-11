/**
 * The Epilog tools. Each call runs with the signed-in user's own token, so the
 * database's row level security decides what it can reach. Inputs are checked
 * here first (validation.ts) and again by the database functions in
 * supabase/schema/002_mcp.sql, which also do each save all together or not at all.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { z } from 'zod'
import type { McpConfig } from './config.ts'
import { serverInstructions } from './instructions.ts'
import {
  deleteFromLogSchema,
  deleteFromLogShape,
  describeIssues,
  readDaySchema,
  readRecapSchema,
  readRecapShape,
  saveChapterSchema,
  saveChapterShape,
  saveCheckInSchema,
  saveCheckInShape,
  saveCorrectionSchema,
  saveCorrectionShape,
  saveEntrySchema,
  saveEntryShape,
} from './validation.ts'

export interface ToolLog {
  (tool: string, outcome: 'ok' | 'invalid' | 'refused'): void
}

interface DbError {
  code?: string
  message: string
}

function ok(data: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
}

function fail(message: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: message }] }
}

/** Database errors in words the AI can act on, without internal details. */
export function explainDbError(error: DbError): string {
  switch (error.code) {
    case 'P0002': // no profile yet
    case '22023': // a rule in the database functions
    case '23505': // duplicate Chapter name
      return error.message
    case '23503':
      return 'That record was not found in your Epilog.'
    case '23514':
    case '22P02':
    case '22007':
    case '22008':
      return `Epilog refused a value: ${error.message}`
    case '42501':
    case 'PGRST301':
      return 'Epilog refused access. Reconnect Epilog in your AI app and try again.'
    default:
      return 'Epilog could not complete this. Nothing was saved or deleted by this call. Try again in a moment.'
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the schema (public or dev) is chosen at run time
export function createEpilogServer(config: McpConfig, db: SupabaseClient<any, any, any>, log: ToolLog): McpServer {
  const server = new McpServer(
    { name: config.env === 'dev' ? 'epilog-dev' : 'epilog', title: config.env === 'dev' ? 'Epilog (dev)' : 'Epilog', version: '0.2.0' },
    { instructions: serverInstructions(config.env) },
  )

  /** Validates with the full schema, runs the call, and turns failures into readable errors. */
  async function run<S extends z.ZodType>(
    tool: string,
    schema: S,
    args: unknown,
    call: (input: z.infer<S>) => PromiseLike<{ data: unknown; error: DbError | null }>,
  ): Promise<CallToolResult> {
    const parsed = schema.safeParse(args)
    if (!parsed.success) {
      log(tool, 'invalid')
      return fail(`Nothing was saved. Fix these and try again: ${describeIssues(parsed.error)}`)
    }
    try {
      const { data, error } = await call(parsed.data)
      if (error) {
        log(tool, 'refused')
        if (!['P0002', '22023', '23505', '23503', '23514', '42501'].includes(error.code ?? '')) {
          console.warn(`${tool}: database error ${error.code ?? 'unknown'}`)
        }
        return fail(explainDbError(error))
      }
      log(tool, 'ok')
      return ok(data)
    } catch (thrown) {
      log(tool, 'refused')
      console.warn(`${tool}: request failed`, thrown instanceof Error ? thrown.message : thrown)
      return fail(explainDbError({ message: 'unreachable' }))
    }
  }

  server.registerTool(
    'read_my_day',
    {
      title: 'Read my day',
      description:
        'Call first whenever the user wants to log their work day ("log my day"). Returns today\'s date in the user\'s time zone, Entries already logged today, Chapters to reuse, recent items with no Chapter, and at most one due Impact check-in.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () => run('read_my_day', readDaySchema, {}, () => db.rpc('read_day')),
  )

  server.registerTool(
    'save_entry',
    {
      title: 'Save an Entry',
      description:
        "Saves the user's words about their work day and the items found in them, all together or nothing. Call after read_my_day and at most 2 follow-up questions; then show the user a short summary of what was saved.",
      inputSchema: saveEntryShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      run('save_entry', saveEntrySchema, args, (input) =>
        db.rpc('save_entry', {
          p_raw_text: input.raw_text,
          p_items: input.items,
          p_work_date: input.work_date ?? null,
          p_new_chapters: input.new_chapters ?? [],
          p_shipped: input.shipped ?? [],
        }),
      ),
  )

  server.registerTool(
    'save_chapter',
    {
      title: 'Group items into a Chapter',
      description:
        'Puts already-saved items that have no Chapter into a Chapter, without saving a new Entry: an existing one (chapter_id) or a new one the user agreed to (name). All or nothing. Use it when the user agrees to a Chapter after their day was saved.',
      inputSchema: saveChapterShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      run('save_chapter', saveChapterSchema, args, (input) =>
        db.rpc('save_chapter', {
          p_item_ids: input.item_ids,
          p_chapter_id: input.chapter_id ?? null,
          p_name: input.name ?? null,
          p_purpose: input.purpose ?? null,
        }),
      ),
  )

  server.registerTool(
    'save_correction',
    {
      title: 'Save a correction',
      description:
        "Saves the user's correction to an Entry, in their own words. The original Entry never changes; the correction is kept next to it.",
      inputSchema: saveCorrectionShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      run('save_correction', saveCorrectionSchema, args, (input) =>
        db
          .from('entry_corrections')
          .insert({ entry_id: input.entry_id, raw_text: input.raw_text, source: 'ai' })
          .select('entry_id, raw_text, created_at')
          .single(),
      ),
  )

  server.registerTool(
    'delete_from_log',
    {
      title: 'Delete from the log',
      description:
        "Deletes whole Entries or single items that don't belong in the log (for example, personal work saved by mistake), all together or nothing. An Entry left with no items goes too. It can't be undone: only call it when the user asked to delete, after showing them exactly what will go and getting a clear yes. Then report what the tool says it deleted.",
      inputSchema: deleteFromLogShape,
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      run('delete_from_log', deleteFromLogSchema, args, (input) =>
        db.rpc('delete_from_log', { p_entry_ids: input.entry_ids ?? [], p_item_ids: input.item_ids ?? [] }),
      ),
  )

  server.registerTool(
    'save_check_in',
    {
      title: 'Save a check-in',
      description:
        "Saves the answer to the day's Impact check-in for a shipped Chapter: impact (a result in the user's words), later (too early to tell, with the next date) or skipped. Only ask one check-in a day, and never invent a result.",
      inputSchema: saveCheckInShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) =>
      run('save_check_in', saveCheckInSchema, args, (input) =>
        db.rpc('save_check_in', {
          p_chapter_id: input.chapter_id,
          p_answer: input.answer,
          p_raw_text: input.raw_text ?? null,
          p_summary: input.summary ?? null,
          p_basis: input.basis ?? null,
          p_link: input.link ?? null,
          p_next_check_in_on: input.next_check_in_on ?? null,
        }),
      ),
  )

  server.registerTool(
    'read_recap',
    {
      title: 'Read a recap',
      description:
        'Returns everything logged between two dates (up to a year): Entries with their items and corrections, the Chapters involved, and Impact. Use it for weekly or monthly recaps, standups and reviews, and only report what it returns.',
      inputSchema: readRecapShape,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) =>
      run('read_recap', readRecapSchema, args, (input) =>
        db.rpc('read_recap', { p_from: input.from, p_to: input.to }),
      ),
  )

  return server
}
