#!/usr/bin/env node
// Prints a database file for one environment, with __SCHEMA__ filled in.
//   node scripts/db-sql.mjs dev  supabase/schema/001_init.sql   -> uses the `dev` schema
//   node scripts/db-sql.mjs prod supabase/schema/001_init.sql   -> uses the `public` schema
// Dev and prod share one Supabase project but keep their data in separate schemas.
import { readFileSync } from 'node:fs'

const SCHEMAS = { prod: 'public', dev: 'dev' }
const [env, file] = process.argv.slice(2)

if (!(env in SCHEMAS) || !file) {
  console.error('Usage: node scripts/db-sql.mjs <prod|dev> <file.sql>')
  process.exit(1)
}

const sql = readFileSync(file, 'utf8')
if (!sql.includes('__SCHEMA__')) {
  console.error(`${file} has no __SCHEMA__ placeholder, so it can't be targeted at one environment.`)
  process.exit(1)
}
process.stdout.write(sql.replaceAll('__SCHEMA__', SCHEMAS[env]))
