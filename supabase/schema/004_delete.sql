-- Epilog: deleting what doesn't belong in the log (for example, personal work
-- saved by mistake). Corrections are for details that are wrong; this is for
-- things that should not be there at all.
-- Apply with: node scripts/db-sql.mjs <prod|dev> supabase/schema/004_delete.sql
--
-- Runs as the signed-in user (security invoker), so row level security from
-- 001_init still limits it to their own rows. Deleting can't be undone.

-- Deletes whole Entries (with their items and corrections) and single items,
-- all together or nothing. An Entry left with no items is deleted too, since
-- every Entry needs at least one item. Chapters are kept, even if empty.
--   p_entry_ids: Entries to delete completely
--   p_item_ids:  single items to delete
create function __SCHEMA__.delete_from_log(
  p_entry_ids uuid[] default '{}',
  p_item_ids uuid[] default '{}'
) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  entry_ids uuid[] := array(select distinct unnest(coalesce(p_entry_ids, '{}'::uuid[])));
  item_ids uuid[] := array(select distinct unnest(coalesce(p_item_ids, '{}'::uuid[])));
  touched uuid[];
  found int;
  gone_items jsonb;
  gone_entries jsonb;
begin
  perform __SCHEMA__.user_today();  -- needs a profile, like every other call
  if cardinality(entry_ids) + cardinality(item_ids) = 0 then
    raise exception 'Choose at least one Entry or item to delete.' using errcode = '22023';
  end if;
  if cardinality(entry_ids) > 50 or cardinality(item_ids) > 100 then
    raise exception 'Delete at most 50 Entries and 100 items at a time.' using errcode = '22023';
  end if;

  select count(*) into found from __SCHEMA__.entries e where e.id = any(entry_ids);
  if found <> cardinality(entry_ids) then
    raise exception 'Some Entries were not found. Nothing was deleted.' using errcode = '22023';
  end if;
  select count(*) into found from __SCHEMA__.entry_items i where i.id = any(item_ids);
  if found <> cardinality(item_ids) then
    raise exception 'Some items were not found. Nothing was deleted.' using errcode = '22023';
  end if;

  -- Entries whose last items are going: they go too.
  touched := array(select distinct i.entry_id from __SCHEMA__.entry_items i where i.id = any(item_ids));
  entry_ids := entry_ids || array(
    select t from unnest(touched) t
    where t <> all(entry_ids)
      and not exists (select 1 from __SCHEMA__.entry_items i
                      where i.entry_id = t and i.id <> all(item_ids)));

  -- Say what is deleted, before it goes.
  select coalesce(jsonb_agg(jsonb_build_object('item_id', i.id, 'work_date', e.work_date, 'what', i.what)
           order by e.work_date, e.created_at, i.position), '[]'::jsonb)
    into gone_items
    from __SCHEMA__.entry_items i join __SCHEMA__.entries e on e.id = i.entry_id
    where i.id = any(item_ids) or i.entry_id = any(entry_ids);
  select coalesce(jsonb_agg(jsonb_build_object('entry_id', e.id, 'work_date', e.work_date)
           order by e.work_date, e.created_at), '[]'::jsonb)
    into gone_entries
    from __SCHEMA__.entries e where e.id = any(entry_ids);

  delete from __SCHEMA__.entry_items i where i.id = any(item_ids);
  delete from __SCHEMA__.entries e where e.id = any(entry_ids);  -- items and corrections go with it

  return jsonb_build_object('deleted_entries', gone_entries, 'deleted_items', gone_items);
end;
$$;

revoke execute on function __SCHEMA__.delete_from_log(uuid[], uuid[]) from public, anon;
grant execute on function __SCHEMA__.delete_from_log(uuid[], uuid[]) to authenticated;
