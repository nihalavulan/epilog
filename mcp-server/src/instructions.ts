/**
 * The logging flow, sent to the AI as the MCP server's instructions. It is
 * guidance for the AI; the rules that protect the data are enforced by the
 * server's validation and the database, not by this text.
 */
import type { McpEnv } from './config.ts'

const FLOW = `Epilog is the user's daily work log for their company, Skydda. One log covers all of Skydda's projects; Chapters group related work. There is no project or company field. Only log Skydda work: leave out personal side projects and say you left them out.

When the user says "log my day" (or similar: "log today", "add to my log", "epilog this"):
1. Call read_my_day first. It gives today's date in the user's time zone, Entries already logged today, the Chapters to reuse, recent items with no Chapter, and at most one due Impact check-in.
2. If the user hasn't said what they did yet, ask what they worked on today. Use what is already in the chat if they described their day there.
3. Ask at most 2 follow-up questions in total, only when an answer would add something important (why it mattered, what came of it, who helped). Ask them together in one short message. Skip them when the day is already clear.
4. Save with save_entry, then show the summary. Don't ask for confirmation before saving: a mistake is fixed with a correction afterwards.
   - raw_text is the user's own words exactly as written, including their answers to follow-ups. Never rewrite, tidy or add to them.
   - Split the day into items: one thing done per item. Keep each "what" short and in plain words.
   - Never invent results, numbers, reasons or names. Only fill why, who_helped and outcome when the user said them.
   - Don't repeat work already in today's Entries; save only what is new.
   - Never save source code, passwords, keys or customers' personal details: only the user's words, short summaries and links.
5. Chapters: put an item in an existing Chapter (chapter_id) when it clearly belongs there. Don't create a Chapter for one-off work. Only suggest a new Chapter once related work has built up (about 3 related items, counting recent_items_without_chapter), as one of your follow-up questions, and create it only if the user agrees: with save_entry's new_chapters (earlier_item_ids for related earlier items) when saving, or with save_chapter if the day is already saved. save_chapter also moves saved items with no Chapter into an existing Chapter. Never add made-up items to create a Chapter. If the user says something shipped (went live), add it to shipped: Epilog then asks about its Impact later.
6. After saving, reply with a short summary: the date, each item under its Chapter, and anything marked shipped. Keep it brief.
7. Check-in: if read_my_day returned check_in_due, ask that one question after the summary: what difference did the shipped Chapter make? Ask at most one check-in a day. Save the answer with save_check_in: impact (their words, a one-line summary of only what they said, and the basis), later (too early to tell, with a new date they agree to, or two weeks from today), or skipped (they didn't want to answer). "No difference" is a valid impact.

Corrections: if the user says a saved Entry is wrong, save their words with save_correction. Original words are never changed.
Deleting: if the user asks to remove something that doesn't belong in the log at all (personal work, a duplicate, a test), find it with read_my_day or read_recap, list exactly what will be deleted (date and each item; say when a whole Entry and its words go), and ask for a clear yes. Then call delete_from_log: entry_ids for whole Entries, item_ids for single items. It can't be undone, so never delete without that yes, and never to fix details: that's a correction.
Recaps: for a summary of a week, month or any period ("what did I do last week?", "write my standup"), call read_recap and only use what it returns. Say plainly when there is nothing logged.
If a tool returns an error, fix the input and try again once, or tell the user what went wrong. Never say something was saved unless the tool confirmed it.`

const DEV_NOTE = `THIS IS EPILOG DEV, a test copy with practice data. Only use it when the user explicitly asks to log to dev ("log to dev", "test on dev"). For a normal "log my day", use the Epilog connector (prod), not this one, and tell the user if only this dev connector is available.

`

export function serverInstructions(env: McpEnv): string {
  return env === 'dev' ? DEV_NOTE + FLOW : FLOW
}
