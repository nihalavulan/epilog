-- Epilog: initial schema. DRAFT FOR REVIEW: not yet run on any database.
--
-- Every row belongs to one Epilog user. Row level security (RLS) keeps each
-- person's data private, in the app and through any AI they connect.
-- Never store source code: only the user's words, short summaries and links.


-- ---------------------------------------------------------------- Tables

-- One per user. The time zone decides which day an Entry belongs to.
-- The app creates this row after the user's first sign-in.
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  time_zone text not null check (char_length(time_zone) between 1 and 64),
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A feature, project or thread of work.
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> '' and char_length(name) <= 120),
  purpose text check (btrim(purpose) <> '' and char_length(purpose) <= 500),
  status text not null default 'in_progress' check (status in ('in_progress', 'shipped', 'stopped')),
  shipped_on date,                -- kept if work starts again after shipping
  next_check_in_on date,          -- one upcoming Impact check-in per Chapter, for now
  check_in_asked_on date,         -- last asked, even if skipped (limits check-ins to one a day)
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),           -- lets other tables check that the owner matches
  constraint chapters_shipped_has_date check (status <> 'shipped' or shipped_on is not null),
  constraint chapters_check_in_after_shipping check (
    next_check_in_on is null or (shipped_on is not null and next_check_in_on >= shipped_on)
  )
);

-- One chat log. There can be several with the same work date.
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  work_date date not null,        -- the user's local date, which may differ from created_at
  raw_text text not null check (btrim(raw_text) <> '' and char_length(raw_text) <= 20000),
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- One thing the user did. An Entry can have several; a Chapter is optional.
create table public.entry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_id uuid not null,
  chapter_id uuid,
  position smallint not null default 0 check (position >= 0),
  what text not null check (btrim(what) <> '' and char_length(what) <= 1000),
  why text check (btrim(why) <> '' and char_length(why) <= 1000),
  who_helped text check (btrim(who_helped) <> '' and char_length(who_helped) <= 500),
  outcome text check (btrim(outcome) <> '' and char_length(outcome) <= 1000),
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (entry_id, user_id) references public.entries (id, user_id) on delete cascade,
  foreign key (chapter_id, user_id) references public.chapters (id, user_id) on delete set null (chapter_id)
);

-- A correction in the user's own words. The original Entry text never changes.
create table public.entry_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_id uuid not null,
  raw_text text not null check (btrim(raw_text) <> '' and char_length(raw_text) <= 5000),
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (entry_id, user_id) references public.entries (id, user_id) on delete cascade
);

-- A result found after shipping. "No difference" is a valid result.
-- "Too early to tell" is not saved here; it only moves next_check_in_on.
create table public.impacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id uuid not null,
  noted_on date not null,
  raw_text text not null check (btrim(raw_text) <> '' and char_length(raw_text) <= 20000),
  summary text not null check (btrim(summary) <> '' and char_length(summary) <= 1000),
  basis text not null check (basis in ('noticed', 'feedback', 'measured')),
  link text check (link ~ '^https://[^[:space:]]+$' and char_length(link) <= 2000),
  source text not null check (source in ('app', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A Chapter with Impact can't be deleted until its Impact is moved or deleted.
  foreign key (chapter_id, user_id) references public.chapters (id, user_id)
);


-- --------------------------------------------------------------- Indexes

-- Helps reuse Chapters: one user can't have the same name twice, ignoring case.
create unique index chapters_user_name_idx on public.chapters (user_id, lower(btrim(name)));
create index chapters_check_in_idx on public.chapters (user_id, next_check_in_on) where next_check_in_on is not null;
create index entries_user_date_idx on public.entries (user_id, work_date desc, created_at desc);
create index entry_items_user_idx on public.entry_items (user_id);
create index entry_items_entry_idx on public.entry_items (entry_id, user_id);
create index entry_items_chapter_idx on public.entry_items (chapter_id, user_id);
create index entry_corrections_user_idx on public.entry_corrections (user_id);
create index entry_corrections_entry_idx on public.entry_corrections (entry_id, user_id);
create index impacts_user_date_idx on public.impacts (user_id, noted_on desc);
create index impacts_chapter_idx on public.impacts (chapter_id, user_id);


-- -------------------------------------------------------------- Triggers

-- Sets who created the row, and stops its identity from changing later.
-- AI apps connected through OAuth have a client_id in their token; the Epilog
-- app does not. So a signed-in app or AI can't choose its own source.
-- Phase 0 uses an admin connection with no user token: it must send source = 'ai'.
create function public.protect_record() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.source = case when (auth.jwt() ->> 'client_id') is null then 'app' else 'ai' end;
      new.created_at = now();
    end if;
  else
    if new.user_id is distinct from old.user_id then
      raise exception 'The owner of a record cannot be changed';
    end if;
    new.source = old.source;
    new.created_at = old.created_at;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

-- Keeps the user's original words exactly as they were saved.
create function public.keep_raw_text() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.raw_text is distinct from old.raw_text then
    raise exception 'Original words cannot be changed. Save a correction, or delete the record.';
  end if;
  return new;
end;
$$;

-- Rejects time zones Postgres doesn't recognise (for example, 'Asia/Nowhere').
create function public.check_time_zone() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform now() at time zone new.time_zone;
  return new;
end;
$$;

create trigger profiles_protect before insert or update on public.profiles
  for each row execute function public.protect_record();
create trigger chapters_protect before insert or update on public.chapters
  for each row execute function public.protect_record();
create trigger entries_protect before insert or update on public.entries
  for each row execute function public.protect_record();
create trigger entry_items_protect before insert or update on public.entry_items
  for each row execute function public.protect_record();
create trigger entry_corrections_protect before insert or update on public.entry_corrections
  for each row execute function public.protect_record();
create trigger impacts_protect before insert or update on public.impacts
  for each row execute function public.protect_record();

create trigger entries_keep_raw_text before update on public.entries
  for each row execute function public.keep_raw_text();
create trigger entry_corrections_keep_raw_text before update on public.entry_corrections
  for each row execute function public.keep_raw_text();
create trigger impacts_keep_raw_text before update on public.impacts
  for each row execute function public.keep_raw_text();

create trigger profiles_check_time_zone before insert or update on public.profiles
  for each row execute function public.check_time_zone();


-- ---------------------------------------------------------------- Access

alter table public.profiles enable row level security;
alter table public.chapters enable row level security;
alter table public.entries enable row level security;
alter table public.entry_items enable row level security;
alter table public.entry_corrections enable row level security;
alter table public.impacts enable row level security;

-- A signed-in user, or an AI they approved, can only reach that user's rows.
create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own chapters" on public.chapters for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own entries" on public.entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own entry items" on public.entry_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own entry corrections" on public.entry_corrections for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own impacts" on public.impacts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Set access explicitly instead of relying on Supabase's defaults.
-- Nothing is available to people who aren't signed in.
revoke all on public.profiles, public.chapters, public.entries, public.entry_items,
  public.entry_corrections, public.impacts from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.chapters, public.entries,
  public.entry_items, public.impacts to authenticated;
-- Corrections can be added but not edited. They're deleted with their Entry.
grant select, insert on public.entry_corrections to authenticated;

-- These functions only run as triggers, so nobody needs to call them directly.
revoke execute on function public.protect_record(), public.keep_raw_text(),
  public.check_time_zone() from public, anon, authenticated;
