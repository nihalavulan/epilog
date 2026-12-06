-- Epilog: days off. The weekdays a person doesn't usually work, so the
-- activity grid shows them as days off instead of blank gaps, and they never
-- break a streak.
-- Apply with: node scripts/db-sql.mjs <prod|dev> supabase/schema/003_days_off.sql
--
-- Weekdays are numbered like JavaScript's getDay(): 0 = Sunday … 6 = Saturday.
-- Everyone starts with Saturday and Sunday off; at least one day must stay a work day.

alter table __SCHEMA__.profiles
  add column days_off smallint[] not null default '{0,6}'
  constraint profiles_days_off_valid check (
    days_off <@ '{0,1,2,3,4,5,6}'::smallint[]
    and cardinality(days_off) <= 6
    and array_position(days_off, null) is null
  );
