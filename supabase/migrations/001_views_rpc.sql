create or replace view public.v_today_plan as
select
  sp.id as study_plan_id,
  sp.user_id,
  sp.due_at::date as due_date,
  sp.status,
  st.title as task_title,
  st.type as task_type,
  st.est_minutes,
  m.title as module_title,
  c.code as course_code,
  c.name as course_name
from public.study_plan sp
join public.study_tasks st on st.id = sp.task_id
left join public.modules m on m.id = st.module_id
left join public.courses c on c.id = m.course_id;

create or replace function public.get_daily_plan(p_user uuid, p_day date)
returns table (
  study_plan_id uuid,
  due_date date,
  status text,
  task_title text,
  task_type text,
  est_minutes integer,
  module_title text,
  course_code text,
  course_name text
)
language sql
stable
security definer
as $$
  select
    sp.id,
    sp.due_at::date,
    sp.status,
    st.title,
    st.type,
    st.est_minutes,
    m.title,
    c.code,
    c.name
  from public.study_plan sp
  join public.study_tasks st on st.id = sp.task_id
  left join public.modules m on m.id = st.module_id
  left join public.courses c on c.id = m.course_id
  where sp.user_id = p_user
    and sp.due_at::date = coalesce(p_day, now()::date)
  order by sp.due_at asc, st.title asc;
$$;

create or replace function public.get_my_daily_plan(p_day date default now()::date)
returns table (
  study_plan_id uuid,
  due_date date,
  status text,
  task_title text,
  task_type text,
  est_minutes integer,
  module_title text,
  course_code text,
  course_name text
)
language plpgsql
security definer
as $$
begin
  return query
  select * from public.get_daily_plan(auth.uid(), p_day);
end;
$$;

create or replace view public.v_week_summary as
select
  sp.user_id,
  date_trunc('week', sp.due_at)::date as week_start,
  count(*) filter (where sp.status = 'done') as tasks_done,
  sum(st.est_minutes) filter (where sp.status = 'done') as minutes_done,
  count(*) filter (where sp.status <> 'done') as tasks_open
from public.study_plan sp
join public.study_tasks st on st.id = sp.task_id
group by 1,2;

