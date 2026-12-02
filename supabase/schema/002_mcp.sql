-- Epilog: functions for the Epilog MCP server (and, later, the app).
-- Apply with: node scripts/db-sql.mjs <prod|dev> supabase/schema/002_mcp.sql
--
-- They all run as the signed-in user (security invoker), so the row level
-- security from 001_init still decides what each call can see and change.
-- Nothing here uses admin access. Each save happens completely or not at all.
-- The user's date always comes from their profile's time zone, never from the AI.


-- ------------------------------------------------------------ Helpers

-- Today's date in the signed-in user's time zone.
create function __SCHEMA__.user_today() returns date
language plpgsql stable security invoker set search_path = '' as $$
declare tz text;
begin
  select p.time_zone into tz from __SCHEMA__.profiles p where p.user_id = auth.uid();
  if tz is null then
    raise exception 'No Epilog profile yet. Open Epilog in a browser and sign in once, then try again.'
      using errcode = 'P0002';
  end if;
  return (now() at time zone tz)::date;
end;
$$;

-- One Entry with its items (and their Chapters) and corrections.
create function __SCHEMA__.entry_detail(e __SCHEMA__.entries) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'entry_id', e.id,
    'work_date', e.work_date,
    'saved_at', e.created_at,
    'raw_text', e.raw_text,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
          'item_id', i.id, 'what', i.what, 'why', i.why, 'who_helped', i.who_helped,
          'outcome', i.outcome, 'chapter_id', c.id, 'chapter', c.name)
        order by i.position, i.created_at)
      from __SCHEMA__.entry_items i
      left join __SCHEMA__.chapters c on c.id = i.chapter_id
      where i.entry_id = e.id), '[]'::jsonb),
    'corrections', coalesce((
      select jsonb_agg(jsonb_build_object('raw_text', k.raw_text, 'saved_at', k.created_at) order by k.created_at)
      from __SCHEMA__.entry_corrections k
      where k.entry_id = e.id), '[]'::jsonb)
  );
$$;


-- ------------------------------------------------------------ Read my day

-- Everything the AI needs before logging: the user's date, what's already
-- logged today, the Chapters to reuse, recent items with no Chapter (to spot
-- related work building up) and at most one due Impact check-in.
create function __SCHEMA__.read_day() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  today date := __SCHEMA__.user_today();
  due jsonb;
begin
  -- At most one check-in a day: none if one was already asked today.
  if not exists (select 1 from __SCHEMA__.chapters c where c.check_in_asked_on = today) then
    select jsonb_build_object('chapter_id', c.id, 'chapter', c.name, 'purpose', c.purpose,
        'shipped_on', c.shipped_on, 'check_in_on', c.next_check_in_on)
      into due
      from __SCHEMA__.chapters c
      where c.next_check_in_on <= today
      order by c.next_check_in_on, c.name
      limit 1;
  end if;

  return jsonb_build_object(
    'today', today,
    'time_zone', (select p.time_zone from __SCHEMA__.profiles p where p.user_id = auth.uid()),
    'entries_today', coalesce((
      select jsonb_agg(__SCHEMA__.entry_detail(e) order by e.created_at)
      from __SCHEMA__.entries e where e.work_date = today), '[]'::jsonb),
    'chapters', coalesce((
      select jsonb_agg(jsonb_build_object(
          'chapter_id', c.id, 'name', c.name, 'purpose', c.purpose, 'status', c.status,
          'shipped_on', c.shipped_on, 'check_in_on', c.next_check_in_on,
          'items', (select count(*) from __SCHEMA__.entry_items i where i.chapter_id = c.id),
          'last_worked_on', (select max(e.work_date) from __SCHEMA__.entry_items i
                             join __SCHEMA__.entries e on e.id = i.entry_id where i.chapter_id = c.id))
        order by c.updated_at desc)
      from __SCHEMA__.chapters c
      where c.status = 'in_progress' or c.shipped_on >= today - 90 or c.next_check_in_on is not null), '[]'::jsonb),
    'recent_items_without_chapter', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', i.id, 'work_date', e.work_date, 'what', i.what)
        order by e.work_date desc, i.position)
      from __SCHEMA__.entry_items i
      join __SCHEMA__.entries e on e.id = i.entry_id
      where i.chapter_id is null and e.work_date >= today - 21), '[]'::jsonb),
    'check_in_due', due
  );
end;
$$;


-- ------------------------------------------------------------ Save an Entry

-- Saves the user's words and the items found in them, all together or nothing.
--   p_items:        [{what, why?, who_helped?, outcome?, chapter_id? | new_chapter?}]
--   p_new_chapters: [{name, purpose?, earlier_item_ids?}]  only ones the user agreed to;
--                   earlier_item_ids moves related earlier items (with no Chapter) into it
--   p_shipped:      [{chapter_id? | new_chapter?, check_in_on?}]  Chapters the user said shipped
-- An item's new_chapter must name one of p_new_chapters.
create function __SCHEMA__.save_entry(
  p_raw_text text,
  p_items jsonb,
  p_work_date date default null,
  p_new_chapters jsonb default '[]'::jsonb,
  p_shipped jsonb default '[]'::jsonb
) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  today date := __SCHEMA__.user_today();
  day date := coalesce(p_work_date, today);
  entry_row __SCHEMA__.entries;
  made jsonb := '{}'::jsonb;  -- lower(name) -> new Chapter id
  nc jsonb; it jsonb; sh jsonb;
  ch_id uuid; earlier uuid[]; moved int; pos int := 0;
  check_in date; shipped_names jsonb := '[]'::jsonb;
begin
  if day > today then
    raise exception 'The work date % is after today (%) in your time zone.', day, today using errcode = '22023';
  end if;
  if day < today - 30 then
    raise exception 'The work date % is more than 30 days ago.', day using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'An Entry needs between 1 and 30 items.' using errcode = '22023';
  end if;

  -- New Chapters, only the ones the user agreed to.
  for nc in select * from jsonb_array_elements(coalesce(p_new_chapters, '[]'::jsonb)) loop
    if exists (select 1 from __SCHEMA__.chapters c where lower(btrim(c.name)) = lower(btrim(nc->>'name'))) then
      raise exception 'A Chapter named "%" already exists. Use its chapter_id instead.', btrim(nc->>'name')
        using errcode = '23505';
    end if;
    insert into __SCHEMA__.chapters (name, purpose, source)
      values (btrim(nc->>'name'), nullif(btrim(nc->>'purpose'), ''), 'ai')
      returning id into ch_id;
    made := made || jsonb_build_object(lower(btrim(nc->>'name')), ch_id);

    earlier := array(select jsonb_array_elements_text(coalesce(nc->'earlier_item_ids', '[]'::jsonb))::uuid);
    if cardinality(earlier) > 0 then
      update __SCHEMA__.entry_items i set chapter_id = ch_id
        where i.id = any(earlier) and i.chapter_id is null;
      get diagnostics moved = row_count;
      if moved <> cardinality(array(select distinct unnest(earlier))) then
        raise exception 'Some earlier items for "%" were not found or already have a Chapter.', btrim(nc->>'name')
          using errcode = '22023';
      end if;
    end if;
  end loop;

  insert into __SCHEMA__.entries (work_date, raw_text, source)
    values (day, p_raw_text, 'ai') returning * into entry_row;

  for it in select * from jsonb_array_elements(p_items) loop
    ch_id := null;
    if it ? 'new_chapter' and nullif(btrim(it->>'new_chapter'), '') is not null then
      ch_id := (made ->> lower(btrim(it->>'new_chapter')))::uuid;
      if ch_id is null then
        raise exception 'Item "%" names a new Chapter "%" that is not in new_chapters.', it->>'what', it->>'new_chapter'
          using errcode = '22023';
      end if;
    elsif nullif(it->>'chapter_id', '') is not null then
      ch_id := (it->>'chapter_id')::uuid;
      if not exists (select 1 from __SCHEMA__.chapters c where c.id = ch_id) then
        raise exception 'Chapter % was not found.', ch_id using errcode = '22023';
      end if;
    end if;

    insert into __SCHEMA__.entry_items (entry_id, chapter_id, position, what, why, who_helped, outcome, source)
      values (entry_row.id, ch_id, pos, btrim(it->>'what'), nullif(btrim(it->>'why'), ''),
              nullif(btrim(it->>'who_helped'), ''), nullif(btrim(it->>'outcome'), ''), 'ai');
    pos := pos + 1;
  end loop;

  -- Chapters the user said shipped: the first check-in defaults to two weeks later.
  for sh in select * from jsonb_array_elements(coalesce(p_shipped, '[]'::jsonb)) loop
    if nullif(btrim(sh->>'new_chapter'), '') is not null then
      ch_id := (made ->> lower(btrim(sh->>'new_chapter')))::uuid;
    else
      ch_id := nullif(sh->>'chapter_id', '')::uuid;
    end if;
    if ch_id is null or not exists (select 1 from __SCHEMA__.chapters c where c.id = ch_id) then
      raise exception 'A shipped Chapter was not found.' using errcode = '22023';
    end if;
    check_in := coalesce(nullif(sh->>'check_in_on', '')::date, day + 14);
    if check_in <= today then
      raise exception 'The check-in date % must be after today (%).', check_in, today using errcode = '22023';
    end if;
    update __SCHEMA__.chapters c
      set status = 'shipped', shipped_on = day, next_check_in_on = check_in
      where c.id = ch_id;
    shipped_names := shipped_names || jsonb_build_object('chapter_id', ch_id,
      'chapter', (select c.name from __SCHEMA__.chapters c where c.id = ch_id), 'check_in_on', check_in);
  end loop;

  return jsonb_build_object(
    'saved', __SCHEMA__.entry_detail(entry_row),
    'new_chapters', coalesce((select jsonb_agg(jsonb_build_object('chapter_id', c.id, 'name', c.name,
        'items', (select count(*) from __SCHEMA__.entry_items i where i.chapter_id = c.id)))
      from __SCHEMA__.chapters c
      where c.id in (select (v)::uuid from jsonb_each_text(made) as m(k, v))), '[]'::jsonb),
    'shipped', shipped_names
  );
end;
$$;


-- ------------------------------------------------------------ Check-ins

-- Records the answer to an Impact check-in for one shipped Chapter:
--   'impact'  - a result (raw words, summary, basis, optional https link);
--               optionally another check-in date
--   'later'   - too early to tell: a later check-in date
--   'skipped' - the user didn't want to answer today
-- Every answer marks the check-in as asked today, so there's at most one a day.
create function __SCHEMA__.save_check_in(
  p_chapter_id uuid,
  p_answer text,
  p_raw_text text default null,
  p_summary text default null,
  p_basis text default null,
  p_link text default null,
  p_next_check_in_on date default null
) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  today date := __SCHEMA__.user_today();
  ch __SCHEMA__.chapters;
  impact_id uuid;
begin
  select * into ch from __SCHEMA__.chapters c where c.id = p_chapter_id;
  if ch.id is null then
    raise exception 'Chapter % was not found.', p_chapter_id using errcode = '22023';
  end if;
  if ch.shipped_on is null then
    raise exception 'Chapter "%" has not shipped, so it has no Impact check-in.', ch.name using errcode = '22023';
  end if;
  if p_answer not in ('impact', 'later', 'skipped') then
    raise exception 'The answer must be impact, later or skipped.' using errcode = '22023';
  end if;
  if p_next_check_in_on is not null and p_next_check_in_on <= today then
    raise exception 'The next check-in date % must be after today (%).', p_next_check_in_on, today using errcode = '22023';
  end if;

  if p_answer = 'impact' then
    if nullif(btrim(p_raw_text), '') is null or nullif(btrim(p_summary), '') is null or p_basis is null then
      raise exception 'An Impact needs the user''s words, a summary and a basis (noticed, feedback or measured).'
        using errcode = '22023';
    end if;
    insert into __SCHEMA__.impacts (chapter_id, noted_on, raw_text, summary, basis, link, source)
      values (ch.id, today, p_raw_text, btrim(p_summary), p_basis, nullif(btrim(p_link), ''), 'ai')
      returning id into impact_id;
    update __SCHEMA__.chapters c set next_check_in_on = p_next_check_in_on, check_in_asked_on = today
      where c.id = ch.id;
  elsif p_answer = 'later' then
    if p_next_check_in_on is null then
      raise exception 'A later check-in needs the next check-in date.' using errcode = '22023';
    end if;
    update __SCHEMA__.chapters c set next_check_in_on = p_next_check_in_on, check_in_asked_on = today
      where c.id = ch.id;
  else
    update __SCHEMA__.chapters c set check_in_asked_on = today where c.id = ch.id;
  end if;

  return jsonb_build_object(
    'chapter_id', ch.id, 'chapter', ch.name, 'answer', p_answer, 'impact_id', impact_id,
    'next_check_in_on', (select c.next_check_in_on from __SCHEMA__.chapters c where c.id = ch.id)
  );
end;
$$;


-- ------------------------------------------------------------ Recap

-- Everything logged between two dates (up to a year), for a recap the user asks for.
create function __SCHEMA__.read_recap(p_from date, p_to date) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare today date := __SCHEMA__.user_today();
begin
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'The recap needs a start date on or before the end date.' using errcode = '22023';
  end if;
  if p_to - p_from > 366 then
    raise exception 'A recap can cover at most one year.' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'today', today, 'from', p_from, 'to', p_to,
    'entries', coalesce((
      select jsonb_agg(__SCHEMA__.entry_detail(e) order by e.work_date, e.created_at)
      from __SCHEMA__.entries e where e.work_date between p_from and p_to), '[]'::jsonb),
    'chapters', coalesce((
      select jsonb_agg(jsonb_build_object('chapter_id', c.id, 'name', c.name, 'purpose', c.purpose,
          'status', c.status, 'shipped_on', c.shipped_on, 'check_in_on', c.next_check_in_on) order by c.name)
      from __SCHEMA__.chapters c
      where c.shipped_on between p_from and p_to
         or exists (select 1 from __SCHEMA__.entry_items i join __SCHEMA__.entries e on e.id = i.entry_id
                    where i.chapter_id = c.id and e.work_date between p_from and p_to)), '[]'::jsonb),
    'impacts', coalesce((
      select jsonb_agg(jsonb_build_object('chapter', c.name, 'noted_on', m.noted_on, 'summary', m.summary,
          'basis', m.basis, 'link', m.link, 'raw_text', m.raw_text) order by m.noted_on)
      from __SCHEMA__.impacts m join __SCHEMA__.chapters c on c.id = m.chapter_id
      where m.noted_on between p_from and p_to), '[]'::jsonb)
  );
end;
$$;


-- ------------------------------------------------------------ Group items into a Chapter

-- Puts already-saved items that have no Chapter into one Chapter, without a
-- new Entry: an existing Chapter (p_chapter_id) or a new one the user agreed
-- to (p_name). All or nothing: if any item is missing or already has a
-- Chapter, nothing changes (and no new Chapter is left behind).
create function __SCHEMA__.save_chapter(
  p_item_ids uuid[],
  p_chapter_id uuid default null,
  p_name text default null,
  p_purpose text default null
) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  ids uuid[] := array(select distinct unnest(coalesce(p_item_ids, '{}'::uuid[])));
  ch_id uuid := p_chapter_id;
  created boolean := false;
  moved int;
begin
  perform __SCHEMA__.user_today();  -- needs a profile, like every other call
  if (p_chapter_id is null) = (nullif(btrim(p_name), '') is null) then
    raise exception 'Give either an existing chapter_id or a new Chapter name, not both.' using errcode = '22023';
  end if;
  if cardinality(ids) not between 1 and 50 then
    raise exception 'Choose between 1 and 50 items to put in the Chapter.' using errcode = '22023';
  end if;

  if ch_id is null then
    if exists (select 1 from __SCHEMA__.chapters c where lower(btrim(c.name)) = lower(btrim(p_name))) then
      raise exception 'A Chapter named "%" already exists. Use its chapter_id instead.', btrim(p_name)
        using errcode = '23505';
    end if;
    insert into __SCHEMA__.chapters (name, purpose, source)
      values (btrim(p_name), nullif(btrim(p_purpose), ''), 'ai')
      returning id into ch_id;
    created := true;
  elsif not exists (select 1 from __SCHEMA__.chapters c where c.id = ch_id) then
    raise exception 'Chapter % was not found.', ch_id using errcode = '22023';
  end if;

  update __SCHEMA__.entry_items i set chapter_id = ch_id
    where i.id = any(ids) and i.chapter_id is null;
  get diagnostics moved = row_count;
  if moved <> cardinality(ids) then
    raise exception 'Some items were not found or already have a Chapter. Nothing was changed.'
      using errcode = '22023';
  end if;

  return jsonb_build_object(
    'chapter_id', ch_id,
    'chapter', (select c.name from __SCHEMA__.chapters c where c.id = ch_id),
    'created', created,
    'items_moved', moved,
    'items', (select jsonb_agg(jsonb_build_object('item_id', i.id, 'what', i.what) order by i.created_at, i.position)
              from __SCHEMA__.entry_items i where i.chapter_id = ch_id)
  );
end;
$$;


-- ---------------------------------------------------------------- Access

-- Only signed-in users (and AIs they approved) can call these; RLS still applies inside.
revoke execute on function __SCHEMA__.user_today(), __SCHEMA__.entry_detail(__SCHEMA__.entries),
  __SCHEMA__.read_day(), __SCHEMA__.save_entry(text, jsonb, date, jsonb, jsonb),
  __SCHEMA__.save_check_in(uuid, text, text, text, text, text, date),
  __SCHEMA__.save_chapter(uuid[], uuid, text, text),
  __SCHEMA__.read_recap(date, date) from public, anon;
grant execute on function __SCHEMA__.user_today(), __SCHEMA__.entry_detail(__SCHEMA__.entries),
  __SCHEMA__.read_day(), __SCHEMA__.save_entry(text, jsonb, date, jsonb, jsonb),
  __SCHEMA__.save_check_in(uuid, text, text, text, text, text, date),
  __SCHEMA__.save_chapter(uuid[], uuid, text, text),
  __SCHEMA__.read_recap(date, date) to authenticated;
