# Epilog database

One Supabase project (`pucmikfkjjxfdoznhqli`, Mumbai) holds both environments,
each in its own schema:

| Environment | Schema | Used by |
|---|---|---|
| prod | `public` | https://epilog.flyziyara.com |
| dev | `dev` | https://dev-epilog.flyziyara.com and `npm run dev` |

Sign-in (Supabase Auth) is shared, so one Google account has the same user ID
on both, but its data is separate. Both schemas are listed under **Data API →
Exposed schemas**.

## Files

- `schema/NNN_*.sql`: each database change, written once with a `__SCHEMA__`
  placeholder. Never edit a file that has already been applied: add a new one.
- `tests/NNN_*_check.sql`: checks for that change. They run inside one block
  that always ends with an exception, so nothing is saved. Success ends with
  `ALL N CHECKS PASSED`.
- `scripts/db-sql.mjs <prod|dev> <file>` prints a file with the schema filled in.

## Making a change

1. Add `schema/NNN_name.sql` (and usually `tests/NNN_name_check.sql`).
2. Apply it to **dev** as migration `dev_NNN_name`, then run its checks on dev.
3. Build and check the app on dev.
4. **At release time**, apply the same file to **prod** as `prod_NNN_name` and run
   its checks there, before deploying the prod app that needs it.

## Applied

| Change | dev | prod |
|---|---|---|
| `001_init` | 2026-12-02, 16 checks passed | 2026-12-02 (v0.1.0), 16 checks passed |
| `002_mcp` | 2026-12-02, 22 checks passed | 2026-12-03 (v0.2.0), 22 checks passed |
| `003_days_off` | 2026-12-06, 7 checks passed | 2026-12-07 (v0.3.0), 7 checks passed |
| `004_delete` | 2026-12-11, 7 checks passed | 2026-12-15 (v0.4.0), 7 checks passed |
