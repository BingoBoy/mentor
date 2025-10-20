create or replace function public.get_daily_plan_by_course(
  p_user uuid,
  p_day date,
  p_course_code text
)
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
    and (p_course_code is null or c.code = p_course_code)
  order by sp.due_at asc, st.title asc;
$$;

create or replace function public.get_my_daily_plan_by_course(
  p_day date default now()::date,
  p_course_code text default null
)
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
  select * from public.get_daily_plan_by_course(auth.uid(), p_day, p_course_code);
end;
$$;

