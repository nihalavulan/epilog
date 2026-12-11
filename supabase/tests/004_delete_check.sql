-- Checks delete_from_log from 004_delete.sql against two made-up users.
-- Run with: node scripts/db-sql.mjs <prod|dev> supabase/tests/004_delete_check.sql
-- Everything happens inside one block that always ends by raising an exception,
-- so NOTHING is saved. Success ends with "ALL N CHECKS PASSED".
do $check$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  r jsonb; e1 uuid; e2 uuid; e3 uuid; i1 uuid; i2 uuid; i3 uuid; ch uuid; n int; passed int := 0;
begin
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'epilog-check-a@example.invalid'),
    (b, 'authenticated', 'authenticated', 'epilog-check-b@example.invalid');

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'client_id', 'check-client')::text, true);
  execute 'set local role authenticated';
  insert into __SCHEMA__.profiles (time_zone, source) values ('Asia/Kolkata', 'app');

  r := __SCHEMA__.save_entry('Work and a side project.',
    '[{"what": "Fixed the login bug", "new_chapter": "Login"}, {"what": "Side project thing"}]', null,
    '[{"name": "Login"}]');
  e1 := (r->'saved'->>'entry_id')::uuid;
  i1 := (r->'saved'->'items'->0->>'item_id')::uuid;
  i2 := (r->'saved'->'items'->1->>'item_id')::uuid;
  ch := (r->'new_chapters'->0->>'chapter_id')::uuid;
  r := __SCHEMA__.save_entry('Only side project.', '[{"what": "Side project A"}, {"what": "Side project B"}]');
  e2 := (r->'saved'->>'entry_id')::uuid;
  r := __SCHEMA__.save_entry('Login again.', jsonb_build_array(jsonb_build_object('what', 'Login tests', 'chapter_id', ch)));
  e3 := (r->'saved'->>'entry_id')::uuid;
  i3 := (r->'saved'->'items'->0->>'item_id')::uuid;
  insert into __SCHEMA__.entry_corrections (entry_id, raw_text, source) values (e2, 'Not company work.', 'ai');

  -- Nothing chosen.
  begin
    perform __SCHEMA__.delete_from_log();
    raise exception 'FAILED empty: deleting nothing was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  -- All or nothing: an unknown id deletes nothing.
  begin
    perform __SCHEMA__.delete_from_log(array[e2], array[gen_random_uuid()]);
    raise exception 'FAILED unknown: a missing item was accepted';
  exception when invalid_parameter_value then
    if not exists (select 1 from __SCHEMA__.entries where id = e2) then raise exception 'FAILED all-or-nothing: e2 was deleted'; end if;
    passed := passed + 1;
  end;

  -- One item from an Entry that keeps others.
  r := __SCHEMA__.delete_from_log(p_item_ids => array[i2]);
  if jsonb_array_length(r->'deleted_items') <> 1 or jsonb_array_length(r->'deleted_entries') <> 0
     or not exists (select 1 from __SCHEMA__.entries where id = e1)
     or exists (select 1 from __SCHEMA__.entry_items where id = i2) then
    raise exception 'FAILED one item: %', r;
  end if;
  passed := passed + 1;

  -- A whole Entry, with its items and correction.
  r := __SCHEMA__.delete_from_log(array[e2]);
  if jsonb_array_length(r->'deleted_entries') <> 1 or jsonb_array_length(r->'deleted_items') <> 2
     or exists (select 1 from __SCHEMA__.entry_items where entry_id = e2) then
    raise exception 'FAILED whole Entry: %', r;
  end if;
  execute 'reset role';
  select count(*) into n from __SCHEMA__.entry_corrections where entry_id = e2;
  execute 'set local role authenticated';
  if n <> 0 then raise exception 'FAILED correction: left behind'; end if;
  passed := passed + 1;

  -- The last item of an Entry takes the Entry with it; the Chapter stays.
  r := __SCHEMA__.delete_from_log(p_item_ids => array[i3]);
  if jsonb_array_length(r->'deleted_entries') <> 1 or exists (select 1 from __SCHEMA__.entries where id = e3)
     or not exists (select 1 from __SCHEMA__.chapters where id = ch) then
    raise exception 'FAILED last item: %', r;
  end if;
  passed := passed + 1;

  -- User B can't delete A's work: it is "not found".
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  insert into __SCHEMA__.profiles (time_zone, source) values ('Asia/Kolkata', 'app');
  begin
    perform __SCHEMA__.delete_from_log(array[e1], array[i1]);
    raise exception 'FAILED privacy: B deleted A''s work';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  -- People who aren't signed in can't call it.
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform __SCHEMA__.delete_from_log(array[e1]);
    raise exception 'FAILED anon: called without signing in';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  raise exception 'ALL % CHECKS PASSED (nothing was saved)', passed;
end;
$check$;
