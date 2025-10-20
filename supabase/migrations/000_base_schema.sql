create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  name text,
  role text check (role in ('student','mentor')) default 'student',
  created_at timestamptz default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  "order" int default 0,
  summary_md text
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  module_id uuid references public.modules(id) on delete cascade,
  title text not null,
  url text not null,
  type text check (type in ('doc','video','spec','article','tool')) default 'doc',
  difficulty int check (difficulty between 1 and 5) default 2
);

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  module_id uuid references public.modules(id) on delete set null,
  title text not null,
  type text check (type in ('read','lab','quiz','write','review')) default 'read',
  est_minutes int default 25
);

create table if not exists public.study_plan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  task_id uuid references public.study_tasks(id) on delete cascade,
  due_at timestamptz not null default now(),
  status text check (status in ('todo','doing','done')) default 'todo',
  created_at timestamptz default now()
);

create table if not exists public.explanations (
  id uuid primary key default gen_random_uuid(),
  module_id uuid references public.modules(id) on delete set null,
  prompt text,
  answer_md text,
  created_by uuid,
  created_at timestamptz default now()
);

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  module_id uuid references public.modules(id) on delete set null,
  front_md text not null,
  back_md text not null,
  tag text
);

create table if not exists public.flash_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  card_id uuid references public.flashcards(id) on delete cascade,
  rating int check (rating between 1 and 5),
  next_due_at timestamptz
);

create table if not exists public.mentor_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role text check (role in ('system','mentor','student')) default 'mentor',
  content_md text not null,
  task_id uuid references public.study_tasks(id) on delete set null,
  created_at timestamptz default now()
);

create index if not exists idx_plan_user_due on public.study_plan (user_id, due_at);
create index if not exists idx_plan_status on public.study_plan (status);

alter table public.profiles enable row level security;
alter table public.study_plan enable row level security;
alter table public.explanations enable row level security;
alter table public.flash_reviews enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.resources enable row level security;
alter table public.study_tasks enable row level security;
alter table public.flashcards enable row level security;
alter table public.mentor_messages enable row level security;

drop policy if exists "profiles_self" on public.profiles;
drop policy if exists "profiles_select_self" on public.profiles;
drop policy if exists "profiles_update_self" on public.profiles;

create policy "profiles_select_self" on public.profiles
for select using (auth.uid() = id);

create policy "profiles_update_self" on public.profiles
for update using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "plan_select_own" on public.study_plan;
create policy "plan_select_own" on public.study_plan
for select using (auth.uid() = user_id);

drop policy if exists "plan_modify_own" on public.study_plan;
drop policy if exists "plan_insert_own" on public.study_plan;
drop policy if exists "plan_update_own" on public.study_plan;
drop policy if exists "plan_delete_own" on public.study_plan;

create policy "plan_insert_own" on public.study_plan
for insert with check (auth.uid() = user_id);

create policy "plan_update_own" on public.study_plan
for update using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "plan_delete_own" on public.study_plan
for delete using (auth.uid() = user_id);

drop policy if exists "read_all_courses" on public.courses;
create policy "read_all_courses" on public.courses for select using (true);

drop policy if exists "read_all_modules" on public.modules;
create policy "read_all_modules" on public.modules for select using (true);

drop policy if exists "read_all_resources" on public.resources;
create policy "read_all_resources" on public.resources for select using (true);

drop policy if exists "read_all_tasks" on public.study_tasks;
create policy "read_all_tasks" on public.study_tasks for select using (true);

drop policy if exists "messages_own" on public.mentor_messages;
drop policy if exists "messages_select_own" on public.mentor_messages;
drop policy if exists "messages_insert_own" on public.mentor_messages;

create policy "messages_select_own" on public.mentor_messages
for select using (auth.uid() = user_id);

create policy "messages_insert_own" on public.mentor_messages
for insert with check (auth.uid() = user_id);

