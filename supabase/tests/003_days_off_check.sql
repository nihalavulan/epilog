-- Checks the days-off rules from 003_days_off.sql against two made-up users.
-- Run with: node scripts/db-sql.mjs <prod|dev> supabase/tests/003_days_off_check.sql
-- Everything happens inside one block that always ends by raising an exception,
-- so NOTHING is saved. Success ends with "ALL N CHECKS PASSED".
do $check$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  d smallint[]; n int; passed int := 0;
begin
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'epilog-check-a@example.invalid'),
    (b, 'authenticated', 'authenticated', 'epilog-check-b@example.invalid');

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into __SCHEMA__.profiles (time_zone, source) values ('Asia/Kolkata', 'app');
  select days_off into d from __SCHEMA__.profiles where user_id = a;
  if d is distinct from '{0,6}'::smallint[] then raise exception 'FAILED default: new profile has days off %', d; end if;
  passed := passed + 1;

  update __SCHEMA__.profiles set days_off = '{5}' where user_id = a;
  select days_off into d from __SCHEMA__.profiles where user_id = a;
  if d is distinct from '{5}'::smallint[] then raise exception 'FAILED change: days off are %', d; end if;
  passed := passed + 1;

  update __SCHEMA__.profiles set days_off = '{}' where user_id = a;
  passed := passed + 1;

  begin
    update __SCHEMA__.profiles set days_off = '{7}' where user_id = a;
    raise exception 'FAILED range: weekday 7 was accepted';
  exception when check_violation then passed := passed + 1;
  end;

  begin
    update __SCHEMA__.profiles set days_off = '{0,1,2,3,4,5,6}' where user_id = a;
    raise exception 'FAILED all off: a week with no work days was accepted';
  exception when check_violation then passed := passed + 1;
  end;

  begin
    update __SCHEMA__.profiles set days_off = '{0,null}' where user_id = a;
    raise exception 'FAILED null: an empty weekday was accepted';
  exception when check_violation then passed := passed + 1;
  end;

  -- User B can't change A's days off.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  update __SCHEMA__.profiles set days_off = '{1}' where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED privacy: B changed A''s days off'; end if;
  passed := passed + 1;

  raise exception 'ALL % CHECKS PASSED (nothing was saved)', passed;
end;
$check$;
