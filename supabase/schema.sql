-- ABware Leaderboard (Ashim M N) — Production Supabase Schema + PIN-Protected RPCs
-- Run this entire script once in your Supabase SQL Editor.
-- Default Instructor PIN: 1337 (change it immediately in PIN & Backup!)

create extension if not exists pgcrypto;

-- 1. Tables
create table if not exists public.app_settings (
  id text primary key default 'default',
  brand_name text not null default 'ABware',
  brand_subtitle text not null default 'Ashim M N',
  logo_data_url text,
  pin_hash text not null default encode(digest('1337', 'sha256'), 'hex'),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id)
values ('default')
on conflict (id) do nothing;

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text not null,
  time_slot text not null,
  sector_name text not null,
  description text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  name text not null,
  points integer not null default 0,
  attendance_days integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  name text not null,
  points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.point_events (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  target_type text not null check (target_type in ('student', 'team')),
  target_id uuid not null,
  target_name text not null,
  delta integer not null,
  reason text default 'Daily challenge',
  created_at timestamptz not null default now()
);

create index if not exists idx_students_batch_points on public.students (batch_id, points desc);
create index if not exists idx_teams_batch_points on public.teams (batch_id, points desc);
create index if not exists idx_point_events_batch_created on public.point_events (batch_id, created_at desc);

-- 2. Enable Row Level Security (Public read, PIN-enforced writes via RPCs)
alter table public.app_settings enable row level security;
alter table public.batches enable row level security;
alter table public.students enable row level security;
alter table public.teams enable row level security;
alter table public.point_events enable row level security;

-- Public read policies (students never see pin_hash because we expose a safe view or restrict columns)
drop policy if exists "Public read batches" on public.batches;
create policy "Public read batches" on public.batches for select using (true);

drop policy if exists "Public read students" on public.students;
create policy "Public read students" on public.students for select using (true);

drop policy if exists "Public read teams" on public.teams;
create policy "Public read teams" on public.teams for select using (true);

drop policy if exists "Public read point_events" on public.point_events;
create policy "Public read point_events" on public.point_events for select using (true);

-- Note: app_settings has NO public select policy so pin_hash is never readable via anon REST.
-- Instead, public clients read branding via get_public_settings() RPC.

-- 3. Realtime publication
do $$
begin
  alter publication supabase_realtime add table public.batches;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.students;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.teams;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.point_events;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.app_settings;
exception when duplicate_object then null;
end $$;

-- 4. Helper + PIN-Verified RPCs
create or replace function public.assert_instructor_pin(p_pin text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash from public.app_settings where id = 'default';
  if v_hash is null then
    raise exception 'Settings not initialized';
  end if;
  if encode(digest(coalesce(p_pin, ''), 'sha256'), 'hex') <> v_hash then
    raise exception 'Invalid Instructor PIN';
  end if;
end;
$$;

create or replace function public.get_public_settings()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', id,
    'brandName', brand_name,
    'brandSubtitle', brand_subtitle,
    'logoDataUrl', logo_data_url
  )
  from public.app_settings
  where id = 'default'
  limit 1;
$$;

create or replace function public.verify_instructor_pin(p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  return true;
exception when others then
  return false;
end;
$$;

create or replace function public.admin_update_settings(
  p_pin text,
  p_brand_name text,
  p_brand_subtitle text,
  p_logo_data_url text,
  p_new_pin text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  update public.app_settings
  set
    brand_name = coalesce(nullif(trim(p_brand_name), ''), brand_name),
    brand_subtitle = coalesce(trim(p_brand_subtitle), brand_subtitle),
    logo_data_url = p_logo_data_url,
    pin_hash = case
      when p_new_pin is not null and length(trim(p_new_pin)) >= 4
      then encode(digest(trim(p_new_pin), 'sha256'), 'hex')
      else pin_hash
    end,
    updated_at = now()
  where id = 'default';

  return public.get_public_settings();
end;
$$;

create or replace function public.admin_upsert_batch(
  p_pin text,
  p_id uuid default null,
  p_batch_code text default '',
  p_time_slot text default '',
  p_sector_name text default '',
  p_description text default ''
)
returns public.batches
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.batches;
begin
  perform public.assert_instructor_pin(p_pin);
  if p_id is null then
    insert into public.batches (batch_code, time_slot, sector_name, description)
    values (trim(p_batch_code), trim(p_time_slot), trim(p_sector_name), coalesce(trim(p_description), ''))
    returning * into v_row;
  else
    update public.batches
    set
      batch_code = trim(p_batch_code),
      time_slot = trim(p_time_slot),
      sector_name = trim(p_sector_name),
      description = coalesce(trim(p_description), '')
    where id = p_id
    returning * into v_row;
  end if;
  return v_row;
end;
$$;

create or replace function public.admin_delete_batch(p_pin text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  delete from public.batches where id = p_id;
end;
$$;

create or replace function public.admin_bulk_add_students(
  p_pin text,
  p_batch_id uuid,
  p_names text[],
  p_initial_points integer default 0
)
returns setof public.students
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  return query
  insert into public.students (batch_id, name, points)
  select p_batch_id, trim(n), coalesce(p_initial_points, 0)
  from unnest(p_names) as n
  where length(trim(n)) > 0
  returning *;
end;
$$;

create or replace function public.admin_bulk_add_teams(
  p_pin text,
  p_batch_id uuid,
  p_names text[],
  p_initial_points integer default 0
)
returns setof public.teams
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  return query
  insert into public.teams (batch_id, name, points)
  select p_batch_id, trim(n), coalesce(p_initial_points, 0)
  from unnest(p_names) as n
  where length(trim(n)) > 0
  returning *;
end;
$$;

create or replace function public.admin_delete_member(
  p_pin text,
  p_target_type text,
  p_target_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_instructor_pin(p_pin);
  if p_target_type = 'student' then
    delete from public.students where id = p_target_id;
  elsif p_target_type = 'team' then
    delete from public.teams where id = p_target_id;
  end if;
end;
$$;

create or replace function public.admin_adjust_points(
  p_pin text,
  p_batch_id uuid,
  p_target_type text,
  p_target_id uuid,
  p_delta integer,
  p_reason text default 'Daily challenge'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_points integer;
  v_name text;
begin
  perform public.assert_instructor_pin(p_pin);

  if p_target_type = 'student' then
    update public.students
    set
      points = greatest(0, points + p_delta),
      attendance_days = case when p_delta > 0 then attendance_days + 1 else attendance_days end,
      updated_at = now()
    where id = p_target_id and batch_id = p_batch_id
    returning points, name into v_new_points, v_name;
  elsif p_target_type = 'team' then
    update public.teams
    set
      points = greatest(0, points + p_delta),
      updated_at = now()
    where id = p_target_id and batch_id = p_batch_id
    returning points, name into v_new_points, v_name;
  else
    raise exception 'Invalid target type';
  end if;

  if v_name is not null then
    insert into public.point_events (batch_id, target_type, target_id, target_name, delta, reason)
    values (p_batch_id, p_target_type, p_target_id, v_name, p_delta, coalesce(p_reason, 'Daily challenge'));
  end if;

  return coalesce(v_new_points, 0);
end;
$$;
