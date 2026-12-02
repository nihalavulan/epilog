-- Checks the privacy and data rules from 001_init.sql against two made-up users.
-- Run with: node scripts/db-sql.mjs <prod|dev> supabase/tests/001_init_check.sql
-- Everything happens inside one block that always ends by raising an exception,
-- so NOTHING is saved: the made-up users and rows are rolled back either way.
-- Success ends with "ALL N CHECKS PASSED"; a failure names the check that broke.
do $check$
declare
  a uuid := gen_random_uuid();  -- made-up user A
  b uuid := gen_random_uuid();  -- made-up user B
  ch uuid; ch2 uuid; en uuid; en_ai uuid;
  n int; s text; passed int := 0;

  procedure_note text;
begin
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'epilog-check-a@example.invalid'),
    (b, 'authenticated', 'authenticated', 'epilog-check-b@example.invalid');

  -- ------------------------------------------------ User A, signed in to the app
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into __SCHEMA__.profiles (time_zone, source) values ('Asia/Kolkata', 'ai');
  select source into s from __SCHEMA__.profiles where user_id = a;
  if s <> 'app' then raise exception 'FAILED source: app sign-in saved source %', s; end if;
  passed := passed + 1;

  begin
    update __SCHEMA__.profiles set time_zone = 'Mars/Base' where user_id = a;
    raise exception 'FAILED time zone: an unknown time zone was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  insert into __SCHEMA__.chapters (name, source) values ('Alert deduplication', 'ai') returning id into ch;
  insert into __SCHEMA__.entries (work_date, raw_text, source) values (current_date, 'Shipped dedup.', 'ai') returning id into en;
  insert into __SCHEMA__.entry_items (entry_id, chapter_id, what, source) values (en, ch, 'Shipped alert deduplication', 'app');
  insert into __SCHEMA__.entry_items (entry_id, what, source) values (en, 'Helped Sam with setup', 'app');
  select count(*) into n from __SCHEMA__.entry_items where entry_id = en;
  if n <> 2 then raise exception 'FAILED items: expected 2 items, found %', n; end if;
  passed := passed + 1;

  begin
    update __SCHEMA__.entries set raw_text = 'Rewritten' where id = en;
    raise exception 'FAILED raw words: original words were changed';
  exception when raise_exception then
    if sqlerrm like 'FAILED%' then raise; end if;
    passed := passed + 1;
  end;

  update __SCHEMA__.entries set work_date = current_date - 1 where id = en;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAILED edit: the owner could not change the work date'; end if;
  passed := passed + 1;

  insert into __SCHEMA__.entry_corrections (entry_id, raw_text, source) values (en, 'It was for support, not analysts.', 'app');
  begin
    update __SCHEMA__.entry_corrections set raw_text = 'x' where entry_id = en;
    raise exception 'FAILED corrections: a correction was edited';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  begin
    insert into __SCHEMA__.chapters (name, source) values ('  alert DEDUPLICATION ', 'app');
    raise exception 'FAILED chapter names: a duplicate name was accepted';
  exception when unique_violation then passed := passed + 1;
  end;

  begin
    update __SCHEMA__.chapters set next_check_in_on = current_date where id = ch;
    raise exception 'FAILED check-ins: a check-in was set before shipping';
  exception when check_violation then passed := passed + 1;
  end;

  update __SCHEMA__.chapters set status = 'shipped', shipped_on = current_date,
    next_check_in_on = current_date + 14 where id = ch;
  insert into __SCHEMA__.impacts (chapter_id, noted_on, raw_text, summary, basis)
    values (ch, current_date, 'Duplicates dropped a lot.', 'Fewer duplicate alerts', 'noticed');
  begin
    delete from __SCHEMA__.chapters where id = ch;
    raise exception 'FAILED impact: a Chapter with Impact was deleted';
  exception when foreign_key_violation then passed := passed + 1;
  end;

  begin
    insert into __SCHEMA__.impacts (chapter_id, noted_on, raw_text, summary, basis, link, source)
      values (ch, current_date, 'x', 'x', 'measured', 'http://not-https.example', 'app');
    raise exception 'FAILED links: a non-https link was accepted';
  exception when check_violation then passed := passed + 1;
  end;

  -- ------------------------------------------------ User A's AI, connected through OAuth
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'client_id', 'test-ai-client')::text, true);
  insert into __SCHEMA__.entries (work_date, raw_text, source) values (current_date, 'Logged by AI.', 'app') returning id into en_ai;
  select source into s from __SCHEMA__.entries where id = en_ai;
  if s <> 'ai' then raise exception 'FAILED source: AI save recorded source %', s; end if;
  passed := passed + 1;

  -- ------------------------------------------------ User B
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);

  select (select count(*) from __SCHEMA__.profiles) + (select count(*) from __SCHEMA__.chapters)
       + (select count(*) from __SCHEMA__.entries) + (select count(*) from __SCHEMA__.entry_items)
       + (select count(*) from __SCHEMA__.entry_corrections) + (select count(*) from __SCHEMA__.impacts)
    into n;
  if n <> 0 then raise exception 'FAILED privacy: user B can see % of user A''s rows', n; end if;
  passed := passed + 1;

  update __SCHEMA__.entries set work_date = current_date where id = en;
  get diagnostics n = row_count;
  delete from __SCHEMA__.chapters where id = ch;
  get diagnostics procedure_note = row_count;
  if n <> 0 or procedure_note <> '0' then raise exception 'FAILED privacy: user B changed user A''s rows'; end if;
  passed := passed + 1;

  begin
    insert into __SCHEMA__.entries (user_id, work_date, raw_text, source) values (a, current_date, 'Pretending to be A', 'app');
    raise exception 'FAILED privacy: user B saved a row as user A';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  insert into __SCHEMA__.chapters (name, source) values ('B''s chapter', 'app') returning id into ch2;
  begin
    insert into __SCHEMA__.entry_items (entry_id, what, source) values (en, 'Linking to A''s entry', 'app');
    raise exception 'FAILED links: user B attached an item to user A''s Entry';
  exception when foreign_key_violation then passed := passed + 1;
  end;

  -- ------------------------------------------------ Someone who isn't signed in
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform 1 from __SCHEMA__.entries limit 1;
    raise exception 'FAILED anon: a signed-out visitor could read Entries';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  execute 'reset role';
  raise exception 'ALL % CHECKS PASSED (nothing was saved)', passed;
end
$check$;
