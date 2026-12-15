# Changelog

Releases go to prod (https://epilog.flyziyara.com) from `main`, and each one is
tagged `vX.Y.Z`. Database changes listed here were applied to prod (`public`)
before the app was deployed.

## v0.4.1 (2026-12-15)

- **The new look is gone:** the full-screen design from v0.4.0 and its
  **New look** switch in the account menu are removed. The classic log is the
  only look again. No database changes.

## v0.4.0 (2026-12-15)

Delete what doesn't belong, and a new look to try.

- **Delete from the log:** “Delete” on each item (on hover, always on touch)
  and “Delete this entry”, each with an inline confirm. An entry left with no
  items goes too; Chapters stay. Corrections are still for wrong details.
- **Your AI can delete too** (`delete_from_log`): it lists exactly what will
  go and needs a clear yes first.
- **New look, to try:** switch on **New look** in the account menu for a
  full-screen landscape that follows the time of day, a large clock and
  greeting, today's items, your newest Impact and Chapters in progress. The
  whole log opens in a panel on top. The classic log stays the default, and
  the choice is kept in that browser only.
- **Database (`004_delete`):** deletes Entries and items as the signed-in
  user, all together or nothing. 7 checks passed on dev and prod.

## v0.3.0 (2026-12-07)

Days off, and a new account menu.

- **Days off on the log calendar:** Saturday and Sunday (by default) show as
  soft stripes instead of blank gaps, and the legend says “Weekend”. A day off
  you did log shows like any other logged day. Every row of the calendar is
  now named, Mon to Sun.
- **Streak:** work days logged in a row. Days off never break it, logging on
  one still adds to it, and today counts once it's over.
- **One switch, Weekends off,** under the calendar; **Customize** picks other
  days off (for example, Friday only).
- **Account menu:** your Google picture (or initials) in the header opens a
  menu with your name, email and Sign out.
- **Database (`003_days_off`):** each profile keeps its days off. 7 checks
  passed on dev and prod.

## v0.2.1 (2026-12-03)

- **The prod MCP address works:** deploys now add their own Caddy site block
  when it's missing (backup, validate, reload, or put the backup back).
- **Go-live checklist** (`deploy/GO-LIVE.md`) and `CLAUDE.md` with how we work.

## v0.2.0 (2026-12-03)

Connect your AI and see your log.

- **MCP server:** connect Claude or another AI app once, then say “log my day”.
  Tools to save and read your log, and `save_chapter` to group saved items
  later. Every call runs as you, so row level security applies.
- **Allow access page** for AI apps connecting to Epilog.
- **Landing page and new look**, with scroll motion on the landing page only.
- **Your log as a timeline:** months, then weeks you can open and close, then
  days; a calendar of the last 120 days to jump to any day; filter by Chapter.
  `/preview/log` on dev shows it with 120 days of sample data.
- **Automatic deploys:** pushing `dev` deploys dev, pushing `main` deploys prod.
- **Database (`002_mcp`):** the functions the MCP server and the log use, all
  running as the signed-in user. 22 checks passed on dev and prod.

## v0.1.0 (2026-12-02)

The first release: sign-in, accounts and the database, ready for Phase 0.

- **Sign in with Google** using Google's own button. Google shows the site's
  address, not the Supabase project address.
- **Your account:** the first sign-in saves your time zone, so every Entry gets
  the right date. The signed-in page shows it.
- **Database (`001_init`):** Entries, Entry items, Chapters, Impact and
  corrections, with row level security so each person only reaches their own
  data. Original words can't be edited, and the database records whether the
  app or a connected AI saved each record. 16 checks passed on dev and prod.
- **Two environments:** dev (`dev` branch, `dev` schema) and prod (`main`,
  `public` schema) share one Supabase project and sign-in, with separate data.
  Dev shows a **Dev** badge; `npm run dev` shows **Local**.
- **Brand:** the Switch wordmark, icons and colours from the logo kit.
