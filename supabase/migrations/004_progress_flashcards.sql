-- 004_progress_flashcards.sql
-- Nye RPC-funksjoner for progresjon og flashcards + manglende RLS-policies
-- Kommentarer på norsk i tråd med prosjektregler

-- =========================
-- RLS policies (flashcards/flash_reviews)
-- =========================

drop policy if exists "read_all_flashcards" on public.flashcards;
create policy "read_all_flashcards" on public.flashcards
for select using (true);

drop policy if exists "flash_reviews_select_own" on public.flash_reviews;
create policy "flash_reviews_select_own" on public.flash_reviews
for select using (auth.uid() = user_id);

drop policy if exists "flash_reviews_insert_own" on public.flash_reviews;
create policy "flash_reviews_insert_own" on public.flash_reviews
for insert with check (auth.uid() = user_id);

drop policy if exists "flash_reviews_update_own" on public.flash_reviews;
create policy "flash_reviews_update_own" on public.flash_reviews
for update using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create index if not exists idx_flash_reviews_user_card on public.flash_reviews (user_id, card_id);

-- =========================
-- Progresjon (ukevis sammendrag)
-- =========================

create or replace function public.get_week_summary(
  p_user uuid,
  p_week_start date,
  p_course_code text default null
)
returns table (
  week_start date,
  tasks_done int,
  minutes_done int,
  tasks_open int
)
language sql
stable
security definer
as $$
  select
    date_trunc('week', sp.due_at)::date as week_start,
    count(*) filter (
      where sp.status = 'done'
        and (p_course_code is null or c.code = p_course_code)
    ) as tasks_done,
    coalesce(sum(st.est_minutes) filter (
      where sp.status = 'done'
        and (p_course_code is null or c.code = p_course_code)
    ), 0) as minutes_done,
    count(*) filter (
      where sp.status <> 'done'
        and (p_course_code is null or c.code = p_course_code)
    ) as tasks_open
  from public.study_plan sp
  join public.study_tasks st on st.id = sp.task_id
  left join public.modules m on m.id = st.module_id
  left join public.courses c on c.id = m.course_id
  where sp.user_id = p_user
    and date_trunc('week', sp.due_at)::date = date_trunc('week', coalesce(p_week_start, now()) )::date
  group by 1;
$$;

create or replace function public.get_my_week_summary(
  p_week_start date default date_trunc('week', now())::date,
  p_course_code text default null
)
returns table (
  week_start date,
  tasks_done int,
  minutes_done int,
  tasks_open int
)
language plpgsql
security definer
as $$
begin
  return query
  select * from public.get_week_summary(auth.uid(), p_week_start, p_course_code);
end;
$$;

create or replace function public.get_week_summary_by_course(
  p_user uuid,
  p_week_start date,
  p_course_code text default null
)
returns table (
  course_code text,
  course_name text,
  tasks_done int,
  minutes_done int,
  tasks_open int
)
language sql
stable
security definer
as $$
  select
    c.code as course_code,
    c.name as course_name,
    count(*) filter (
      where sp.status = 'done'
        and (p_course_code is null or c.code = p_course_code)
    ) as tasks_done,
    coalesce(sum(st.est_minutes) filter (
      where sp.status = 'done'
        and (p_course_code is null or c.code = p_course_code)
    ), 0) as minutes_done,
    count(*) filter (
      where sp.status <> 'done'
        and (p_course_code is null or c.code = p_course_code)
    ) as tasks_open
  from public.study_plan sp
  join public.study_tasks st on st.id = sp.task_id
  left join public.modules m on m.id = st.module_id
  left join public.courses c on c.id = m.course_id
  where sp.user_id = p_user
    and date_trunc('week', sp.due_at)::date = date_trunc('week', coalesce(p_week_start, now()))::date
    and c.code is not null
  group by 1,2
  order by c.code asc;
$$;

create or replace function public.get_my_week_summary_by_course(
  p_week_start date default date_trunc('week', now())::date,
  p_course_code text default null
)
returns table (
  course_code text,
  course_name text,
  tasks_done int,
  minutes_done int,
  tasks_open int
)
language plpgsql
security definer
as $$
begin
  return query
  select * from public.get_week_summary_by_course(auth.uid(), p_week_start, p_course_code);
end;
$$;

-- =========================
-- Flashcards (neste kort + registrere review)
-- =========================

create or replace function public.get_next_flashcard(
  p_user uuid,
  p_course_code text default null
)
returns table (
  card_id uuid,
  front_md text,
  back_md text,
  tag text,
  module_title text,
  course_code text,
  course_name text,
  next_due_at timestamptz
)
language sql
stable
security definer
as $$
  with last_reviews as (
    select card_id, max(next_due_at) as next_due_at
    from public.flash_reviews
    where user_id = p_user
    group by card_id
  )
  select
    f.id as card_id,
    f.front_md,
    f.back_md,
    f.tag,
    m.title as module_title,
    c.code as course_code,
    c.name as course_name,
    lr.next_due_at
  from public.flashcards f
  left join public.modules m on m.id = f.module_id
  left join public.courses c on c.id = m.course_id
  left join last_reviews lr on lr.card_id = f.id
  where (p_course_code is null or c.code = p_course_code)
    and coalesce(lr.next_due_at, now()) <= now()
  order by coalesce(lr.next_due_at, '1970-01-01'::timestamptz) asc
  limit 1;
$$;

create or replace function public.get_my_next_flashcard(
  p_course_code text default null
)
returns table (
  card_id uuid,
  front_md text,
  back_md text,
  tag text,
  module_title text,
  course_code text,
  course_name text,
  next_due_at timestamptz
)
language plpgsql
security definer
as $$
begin
  return query
  select * from public.get_next_flashcard(auth.uid(), p_course_code);
end;
$$;

create or replace function public.review_flashcard(
  p_user uuid,
  p_card_id uuid,
  p_rating int
)
returns table (
  id uuid,
  user_id uuid,
  card_id uuid,
  rating int,
  next_due_at timestamptz
)
language plpgsql
security definer
as $$
declare
  next_interval interval;
  r record;
begin
  if p_rating <= 2 then
    next_interval := interval '1 day';
  elsif p_rating = 3 then
    next_interval := interval '3 days';
  elsif p_rating = 4 then
    next_interval := interval '7 days';
  else
    next_interval := interval '14 days';
  end if;

  insert into public.flash_reviews (user_id, card_id, rating, next_due_at)
  values (p_user, p_card_id, p_rating, now() + next_interval)
  returning id, user_id, card_id, rating, next_due_at into r;

  return query select r.id, r.user_id, r.card_id, r.rating, r.next_due_at;
end;
$$;

create or replace function public.review_my_flashcard(
  p_card_id uuid,
  p_rating int
)
returns table (
  id uuid,
  user_id uuid,
  card_id uuid,
  rating int,
  next_due_at timestamptz
)
language plpgsql
security definer
as $$
begin
  return query
  select * from public.review_flashcard(auth.uid(), p_card_id, p_rating);
end;
$$;


