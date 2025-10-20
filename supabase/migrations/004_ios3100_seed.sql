--------------------------------
-- 004_ios3100_seed.sql
-- Formål: Legg inn IOS3100 (kurs, moduler, ressurser, oppgaver, flashcards)
-- + Trygg seed-RPC som lager en 21-dagers plan for innlogget bruker.

-- 1) Kurs
insert into public.courses (code, name)
values ('IOS3100', 'IoT/OT sikkerhet')
on conflict (code) do nothing;

with c as (select id from public.courses where code='IOS3100')

-- 2) Moduler (rekkefølge ~ 6 uker)
insert into public.modules (course_id, title, "order", summary_md)
select c.id, m.title, m."order", m.summary_md
from c, (values
  (1, 'Fundamenter – OT vs IT, arkitektur (Purdue)', 'Forskjeller mellom OT/IT, safety/availability, Purdue-modell.'),
  (2, 'IoT-baselines og rammeverk', 'OWASP IoT, ENISA baseline og supply chain.'),
  (3, 'Protokoller I – MQTT & CoAP', 'Grunnleggende, sikkerhet (TLS/DTLS/OSCORE), lab-oppsett.'),
  (4, 'Protokoller II – OPC UA & Modbus', 'OPC UA security & sertifikater, Modbus risikovurdering.'),
  (5, 'Trusler & deteksjon (MITRE ATT&CK for ICS)', 'TTP-kartlegging, loggkilder, deteksjonshypoteser.'),
  (6, 'Case-studier & eksamensforberedelse', 'Ukraina 2015, Stuxnet, TRITON; lessons learned.')
) as m("order","title","summary_md")
on conflict (course_id, title) do nothing;

-- 3) Ressurser (primærkilder / standarder)
with
  c as (select id from public.courses where code='IOS3100'),
  mods as (
    select m.id, m."order" from public.modules m join c on c.id=m.course_id
  )
insert into public.resources (module_id, title, url, type, difficulty)
select m.id, r.title, r.url, r.type, r.difficulty
from mods m
join (
  -- Modul 1
  select 1 as "order", 'NIST SP 800-82 Rev.3 – OT Security (PDF)'::text title, 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-82r3.pdf'::text url, 'doc'::text type, 3::int difficulty
  union all select 1, 'ISA/IEC 62443 – oversikt (ISA)', 'https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards','doc',3
  -- Modul 2
  union all select 2, 'OWASP IoT Project (Top 10, ISVS)', 'https://owasp.org/www-project-internet-of-things/','doc',2
  union all select 2, 'ENISA – Baseline Security for IoT (PDF)', 'https://www.enisa.europa.eu/sites/default/files/publications/WP2017%20O-1-1-2%201%20Baseline%20Security%20Recommendations%20for%20IoT%20in%20the%20context%20of%20CII_FINAL.pdf','doc',3
  -- Modul 3
  union all select 3, 'MQTT v5.0 – OASIS spesifikasjon', 'https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html','spec',4
  union all select 3, 'CoAP – RFC 7252', 'https://datatracker.ietf.org/doc/html/rfc7252','spec',4
  -- Modul 4
  union all select 4, 'OPC UA – Security architecture (Part 2)', 'https://reference.opcfoundation.org/Core/Part2/v104/docs/4.5','doc',4
  union all select 4, 'Modbus Application Protocol', 'https://www.afs.enea.it/project/protosphera/Proto-Sphera_Full_Documents/mpdocs/docs_EEI/Modbus_Application_Protocol_V1_1b3.pdf','spec',3
  -- Modul 5
  union all select 5, 'MITRE ATT&CK for ICS – matrise', 'https://attack.mitre.org/matrices/ics/','doc',2
  -- Modul 6
  union all select 6, 'E-ISAC/SANS – Ukraina 2015 analyse (PDF)', 'https://nsarchive.gwu.edu/sites/default/files/documents/3891751/SANS-and-Electricity-Information-Sharing-and.pdf','doc',3
  union all select 6, 'CISA – Stuxnet ICS Advisory', 'https://www.cisa.gov/news-events/ics-advisories/icsa-10-272-01','doc',3
) r on r."order" = m."order"
on conflict (module_id, url) do nothing;

-- 4) Studieoppgaver (per modul)
with
  c as (select id from public.courses where code='IOS3100'),
  mods as (select m.id, m."order" from public.modules m join c on c.id=m.course_id)
insert into public.study_tasks (module_id, title, type, est_minutes)
select m.id, t.title, t.type, t.minutes
from mods m
join (
  -- Modul 1
  select 1 "order", 'Les NIST 800-82 kap.1–2' title, 'read'::text type, 40 minutes
  union all select 1, 'Skisser Purdue-modell for valgt anlegg', 'write', 30
  -- Modul 2
  union all select 2, 'Les OWASP IoT Top 10 + ISVS oversikt', 'read', 35
  union all select 2, 'Lag device hardening-sjekkliste', 'write', 30
  -- Modul 3
  union all select 3, 'Sett opp MQTT mini-lab (broker + 2 klienter med TLS)', 'lab', 45
  union all select 3, 'Les CoAP RFC – oversikt', 'read', 30
  -- Modul 4
  union all select 4, 'Test OPC UA client/server med mTLS (self-signed)', 'lab', 60
  union all select 4, 'Modbus: skriv risikovurdering og kompensatoriske kontroller', 'write', 40
  -- Modul 5
  union all select 5, 'Kartlegg TTP-er med ATT&CK for ICS for valgt domene', 'write', 45
  union all select 5, 'Foreslå 5 deteksjonshypoteser + loggkilder', 'write', 35
  -- Modul 6
  union all select 6, 'Les case: Ukraina 2015 (E-ISAC/SANS)', 'read', 35
  union all select 6, 'Les case: Stuxnet (CISA) og skriv 10 punkter "lessons learned"', 'write', 45
) t on t."order" = m."order"
on conflict do nothing;

-- 5) Flashcards (små begreper)
with
  c as (select id from public.courses where code='IOS3100'),
  mods as (select m.id, m."order" from public.modules m join c on c.id=m.course_id)
insert into public.flashcards (module_id, front_md, back_md, tag)
select m.id, f.front_md, f.back_md, f.tag
from mods m
join (values
  (1,'Hva prioriteres i OT fremfor IT?','Safety og tilgjengelighet (availability) ofte foran confidentiality.','ot-vs-it'),
  (1,'Hva er Purdue-modellen?','Segmenteringsmodell med nivåer/soner/konduiter for ICS.','purdue'),
  (2,'Nevn 3 IoT-baseline-tiltak','Secure boot, oppdateringsmekanisme, unike credentials.','baseline'),
  (3,'MQTT QoS-nivåer','0: at most once, 1: at least once, 2: exactly once.','mqtt'),
  (3,'CoAP kjører over?','UDP (DTLS/OSCORE for sikkerhet).','coap'),
  (4,'OPC UA sikkerhetsnøkkel?','Applikasjonssertifikater, mTLS, trust store.','opcua'),
  (4,'Modbus sikkerhetsutfordring?','Ingen innebygd auth/crypto; krever segmentering/kompensasjon.','modbus'),
  (5,'ATT&CK for ICS brukes til?','Kartlegge TTP-er mot ICS for deteksjon/beredskap.','attack-ics'),
  (6,'TRITON/TriSIS mål?','Sikkerhetssystemer (SIS) – kan slå av safety.','triton'),
  (6,'Stuxnet vektor?','Sårbarheter i Windows/Siemens; målrettet mot sentrifuger.','stuxnet')
) as f("order","front_md","back_md","tag")
join mods m2 on m2."order" = f."order"
on conflict do nothing;

-- 6) Seed-RPC: lager 21-dagers plan for innlogget bruker (2 oppgaver/dag)
create or replace function public.seed_ios3100_my_plan(p_start date default now()::date)
returns void
language plpgsql
security definer
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Må være innlogget for å seede plan';
  end if;

  -- Hent alle IOS3100-tasks i en fornuftig rekkefølge
  with ordered as (
    select st.id, m."order", st.est_minutes
    from public.study_tasks st
    join public.modules m on m.id = st.module_id
    join public.courses c on c.id = m.course_id
    where c.code = 'IOS3100'
    order by m."order", case st.type when 'read' then 1 when 'lab' then 2 when 'write' then 3 else 9 end, st.title
  ),
  gs as (
    select id, row_number() over () - 1 as rn from ordered
  )
  insert into public.study_plan (user_id, task_id, due_at, status)
  select
    v_user,
    g.id,
    (p_start + make_interval(days => ((g.rn/2)::int)))::date + time '09:00' as due_at, -- to tasks per day at 09:00
    'todo'
  from gs g
  on conflict do nothing;
end;
$$;
--------------------------------


