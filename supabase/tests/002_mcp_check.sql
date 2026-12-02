-- Checks the MCP functions from 002_mcp.sql against two made-up users, signed
-- in the way a connected AI is (an OAuth token with a client_id).
-- Run with: node scripts/db-sql.mjs <prod|dev> supabase/tests/002_mcp_check.sql
-- Everything happens inside one block that always ends by raising an exception,
-- so NOTHING is saved. Success ends with "ALL N CHECKS PASSED".
do $check$
declare
  a uuid := gen_random_uuid();  -- made-up user A
  b uuid := gen_random_uuid();  -- made-up user B
  today date; r jsonb; ch uuid; ch2 uuid; item uuid; items uuid[]; n int; s text; passed int := 0;
begin
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'epilog-check-a@example.invalid'),
    (b, 'authenticated', 'authenticated', 'epilog-check-b@example.invalid');

  -- ------------------------------------------------ User A, through a connected AI
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'client_id', 'check-client')::text, true);
  execute 'set local role authenticated';

  begin
    perform __SCHEMA__.read_day();
    raise exception 'FAILED profile: read_day worked without a profile';
  exception when no_data_found then passed := passed + 1;
  end;

  insert into __SCHEMA__.profiles (time_zone, source) values ('Asia/Kolkata', 'app');
  today := (now() at time zone 'Asia/Kolkata')::date;
  r := __SCHEMA__.read_day();
  if (r->>'today')::date <> today or jsonb_array_length(r->'entries_today') <> 0 or r->'check_in_due' <> 'null'::jsonb then
    raise exception 'FAILED read_day: unexpected first day %', r;
  end if;
  passed := passed + 1;

  r := __SCHEMA__.save_entry('Fixed the login bug and reviewed alerts.',
    '[{"what": "Fixed the login bug", "outcome": "Users can sign in again"}, {"what": "Reviewed alert noise"}]');
  item := (r->'saved'->'items'->1->>'item_id')::uuid;
  select source into s from __SCHEMA__.entries where id = (r->'saved'->>'entry_id')::uuid;
  if jsonb_array_length(r->'saved'->'items') <> 2 or (r->'saved'->>'work_date')::date <> today or s <> 'ai' then
    raise exception 'FAILED save_entry: %, source %', r, s;
  end if;
  passed := passed + 1;

  r := __SCHEMA__.save_entry('More alert work.',
    '[{"what": "Grouped duplicate alerts", "new_chapter": "Alert noise"}]', null,
    jsonb_build_array(jsonb_build_object('name', 'Alert noise', 'purpose', 'Fewer pointless alerts',
      'earlier_item_ids', jsonb_build_array(item))));
  ch := (r->'new_chapters'->0->>'chapter_id')::uuid;
  if (r->'new_chapters'->0->>'items')::int <> 2 then
    raise exception 'FAILED new Chapter: earlier item not moved in %', r;
  end if;
  passed := passed + 1;

  select count(*) into n from __SCHEMA__.entries;
  begin
    perform __SCHEMA__.save_entry('Half saved?',
      jsonb_build_array(jsonb_build_object('what', 'Good item'), jsonb_build_object('what', 'Bad', 'chapter_id', gen_random_uuid())));
    raise exception 'FAILED all-or-nothing: an unknown Chapter was accepted';
  exception when invalid_parameter_value then
    if (select count(*) from __SCHEMA__.entries) <> n then raise exception 'FAILED all-or-nothing: part was saved'; end if;
    passed := passed + 1;
  end;

  begin
    perform __SCHEMA__.save_entry('Tomorrow', '[{"what": "x"}]', today + 1);
    raise exception 'FAILED dates: a future work date was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  begin
    perform __SCHEMA__.save_entry('Empty', '[]');
    raise exception 'FAILED items: an Entry with no items was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  begin
    perform __SCHEMA__.save_entry('Dup', '[{"what": "x", "new_chapter": " ALERT noise "}]', null,
      '[{"name": " ALERT noise "}]');
    raise exception 'FAILED Chapter reuse: a duplicate new Chapter was accepted';
  exception when unique_violation then passed := passed + 1;
  end;

  r := __SCHEMA__.save_entry('Shipped alert grouping.',
    jsonb_build_array(jsonb_build_object('what', 'Shipped alert grouping', 'chapter_id', ch)), null, '[]',
    jsonb_build_array(jsonb_build_object('chapter_id', ch)));
  select status, next_check_in_on into s, today from __SCHEMA__.chapters where id = ch;
  if s <> 'shipped' or today <> (now() at time zone 'Asia/Kolkata')::date + 14 then
    raise exception 'FAILED shipping: status %, check-in %', s, today;
  end if;
  today := (now() at time zone 'Asia/Kolkata')::date;
  if __SCHEMA__.read_day()->'check_in_due' <> 'null'::jsonb then
    raise exception 'FAILED check-ins: a check-in was due before its date';
  end if;
  passed := passed + 1;

  -- Make two Chapters due today: only one is offered, and none after answering one.
  insert into __SCHEMA__.chapters (name, status, shipped_on, next_check_in_on, source)
    values ('Faster exports', 'shipped', today - 20, today - 1, 'app') returning id into ch2;
  update __SCHEMA__.chapters set next_check_in_on = today where id = ch;
  r := __SCHEMA__.read_day();
  if r->'check_in_due'->>'chapter_id' <> ch2::text then
    raise exception 'FAILED check-ins: expected the oldest due check-in, got %', r->'check_in_due';
  end if;
  passed := passed + 1;

  begin
    perform __SCHEMA__.save_check_in(ch2, 'impact', 'Exports are quicker.');
    raise exception 'FAILED Impact: an Impact without a summary was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  r := __SCHEMA__.save_check_in(ch2, 'later', p_next_check_in_on => today + 7);
  if (r->>'next_check_in_on')::date <> today + 7 or __SCHEMA__.read_day()->'check_in_due' <> 'null'::jsonb then
    raise exception 'FAILED one a day: another check-in was offered after %', r;
  end if;
  passed := passed + 1;

  r := __SCHEMA__.save_check_in(ch, 'impact', 'Support said duplicates are gone.', 'Duplicate alerts stopped',
    'feedback', 'https://example.com/thread');
  select count(*) into n from __SCHEMA__.impacts where chapter_id = ch;
  if n <> 1 or r->'next_check_in_on' <> 'null'::jsonb then
    raise exception 'FAILED Impact: % impacts, result %', n, r;
  end if;
  passed := passed + 1;

  r := __SCHEMA__.read_recap(today - 7, today);
  if jsonb_array_length(r->'entries') <> 3 or jsonb_array_length(r->'impacts') <> 1 then
    raise exception 'FAILED recap: %', r;
  end if;
  passed := passed + 1;

  begin
    perform __SCHEMA__.read_recap(today - 400, today);
    raise exception 'FAILED recap: more than a year was accepted';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  -- Group already-saved items into a new Chapter, without a new Entry.
  r := __SCHEMA__.save_entry('Momentum sign-in, home page and PWA.',
    '[{"what": "Built sign-in"}, {"what": "Designed the home page"}, {"what": "Finished the PWA"}]');
  items := array(select (x->>'item_id')::uuid from jsonb_array_elements(r->'saved'->'items') x);
  r := __SCHEMA__.save_chapter(items, p_name => 'Momentum app', p_purpose => 'The Momentum app');
  if (r->>'created')::boolean is not true or (r->>'items_moved')::int <> 3 then
    raise exception 'FAILED save_chapter: %', r;
  end if;
  passed := passed + 1;

  begin
    perform __SCHEMA__.save_chapter(items[1:1], p_name => 'Ghost');
    raise exception 'FAILED save_chapter: an item already in a Chapter was moved';
  exception when invalid_parameter_value then
    if exists (select 1 from __SCHEMA__.chapters where name = 'Ghost') then
      raise exception 'FAILED save_chapter: a new Chapter was left behind';
    end if;
    passed := passed + 1;
  end;
  select id into item from __SCHEMA__.entry_items where what = 'Fixed the login bug' and chapter_id is null;

  -- ------------------------------------------------ User B can't see or use A's data
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'client_id', 'check-client')::text, true);
  insert into __SCHEMA__.profiles (time_zone, source) values ('Europe/London', 'app');
  r := __SCHEMA__.read_day();
  if jsonb_array_length(r->'chapters') <> 0 or jsonb_array_length(r->'entries_today') <> 0 then
    raise exception 'FAILED privacy: user B saw %', r;
  end if;
  passed := passed + 1;

  begin
    perform __SCHEMA__.save_entry('Sneaky', jsonb_build_array(jsonb_build_object('what', 'x', 'chapter_id', ch)));
    raise exception 'FAILED privacy: user B used A''s Chapter';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  begin
    perform __SCHEMA__.save_chapter(array[item], p_name => 'Stolen');
    raise exception 'FAILED privacy: user B moved A''s item';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  begin
    perform __SCHEMA__.save_check_in(ch, 'skipped');
    raise exception 'FAILED privacy: user B answered A''s check-in';
  exception when invalid_parameter_value then passed := passed + 1;
  end;

  -- ------------------------------------------------ Not signed in
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin
    perform __SCHEMA__.read_day();
    raise exception 'FAILED anon: read_day ran without signing in';
  exception when insufficient_privilege then passed := passed + 1;
  end;

  raise exception 'ALL % CHECKS PASSED (nothing was saved)', passed;
end;
$check$;
