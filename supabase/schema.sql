create table if not exists public.homework_assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  unit_id text,
  lesson_id text,
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  created_at timestamptz not null default now(),
  constraint schedule_events_valid_time
    check (ends_at is null or ends_at >= starts_at)
);

create table if not exists public.course_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  url text not null check (url ~* '^https?://'),
  unit_id text,
  lesson_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.curriculum_units (
  id text primary key,
  name text not null,
  count integer not null check (count >= 0),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now()
);

create index if not exists homework_assignments_due_date_idx
  on public.homework_assignments (due_date);

create index if not exists schedule_events_starts_at_idx
  on public.schedule_events (starts_at);

alter table public.homework_assignments enable row level security;
alter table public.schedule_events enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.homework_assignments, public.schedule_events,
  public.course_materials, public.curriculum_units
  to anon, authenticated;
grant insert, update, delete on public.homework_assignments, public.schedule_events,
  public.course_materials, public.curriculum_units
  to authenticated;

drop policy if exists "Homework is readable by everyone"
  on public.homework_assignments;
create policy "Homework is readable by everyone"
  on public.homework_assignments
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage homework"
  on public.homework_assignments;
create policy "Admins can manage homework"
  on public.homework_assignments
  for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Schedule is readable by everyone"
  on public.schedule_events;
create policy "Schedule is readable by everyone"
  on public.schedule_events
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage schedule"
  on public.schedule_events;
create policy "Admins can manage schedule"
  on public.schedule_events
  for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Materials are readable by everyone"
  on public.course_materials;
create policy "Materials are readable by everyone"
  on public.course_materials
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage materials"
  on public.course_materials;
create policy "Admins can manage materials"
  on public.course_materials
  for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Curriculum is readable by everyone"
  on public.curriculum_units;
create policy "Curriculum is readable by everyone"
  on public.curriculum_units
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage curriculum"
  on public.curriculum_units;
create policy "Admins can manage curriculum"
  on public.curriculum_units
  for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
