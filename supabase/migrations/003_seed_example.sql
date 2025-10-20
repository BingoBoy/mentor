insert into public.courses (code, name)
values ('IOS3100','IoT/OT sikkerhet')
on conflict do nothing;

-- create one module
insert into public.modules (course_id, title, "order", summary_md)
select c.id, 'Uke 1 – OT vs IT', 1, 'Grunnbegreper, arkitektur (Purdue), sikkerhetsmål.'
from public.courses c where c.code='IOS3100'
on conflict do nothing;

-- one study task
insert into public.study_tasks (module_id, title, type, est_minutes)
select m.id, 'Les NIST 800-82 kap.1-2', 'read', 30
from public.modules m join public.courses c on c.id=m.course_id
where c.code='IOS3100' and m.title='Uke 1 – OT vs IT'
on conflict do nothing;

