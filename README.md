# 🎓 Mentor – Multi-Course Study Mentoring

Ett fullstack prosjekt for studiementoring med støtte for flere emner samtidig.

## 📁 Struktur

```
mentor/
├── mentor-app/          # Next.js 15 frontend
│   ├── src/
│   │   ├── lib/         # Supabase klient
│   │   └── app/         # App Router pages
│   └── package.json
├── supabase/
│   └── migrations/      # SQL migrations (schema, views, RPC)
├── n8n/
│   └── workflows/       # Automatiserte e-postvarsler
└── email/
    └── templates/       # HTML e-postmaler
```

## 🚀 Oppsett

### 1. Supabase Database

1. Opprett et nytt Supabase-prosjekt eller bruk eksisterende
2. Kjør migrasjonsfilene i rekkefølge:
   - `supabase/migrations/000_base_schema.sql`
   - `supabase/migrations/001_views_rpc.sql`
   - `supabase/migrations/002_plan_by_course.sql`
   - `supabase/migrations/003_seed_example.sql` (valgfritt - eksempeldata)

3. Opprett en student-profil:
```sql
insert into profiles (id, email, name, role)
values ('<USER_UUID>', 'student@example.com', 'Student Name', 'student')
on conflict (id) do nothing;
```

4. Opprett en study_plan-rad for testing:
```sql
insert into study_plan (user_id, task_id, due_at, status)
select '<USER_UUID>', st.id, now(), 'todo'
from study_tasks st
limit 1;
```

### 2. Next.js App

1. Gå til `mentor-app/` mappen
2. Åpne `.env.local` og fyll inn:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...
NEXT_PUBLIC_STUDENT_USER_ID=<USER_UUID>  # Valgfritt for testing uten login
OPENAI_API_KEY=sk-...  # Kreves for AI-mentor (/mentor)
```

3. Start utviklingsserveren:
```bash
npm run dev
```

4. Åpne i nettleser:
   - http://localhost:3000 – Hjem (innlogging)
   - http://localhost:3000/today – Dagens plan
   - http://localhost:3000/today?course=IOS3100 – Dagens plan filtrert på emne
   - http://localhost:3000/courses – Alle emner
   - http://localhost:3000/courses/IOS3100 – Spesifikt emne
   - http://localhost:3000/howto – How-to stegvis veiledning
   - http://localhost:3000/mentor – AI-mentor

### 3. n8n Workflow (Valgfritt)

1. Importer `n8n/workflows/mentor-email-alerts.json` i n8n
2. Opprett credentials:
   - **HTTP Header Auth** med navn "Supabase Service Role"
     - Header: `apikey`
     - Value: `<SUPABASE_SERVICE_ROLE_KEY>`
   - **SMTP** med navn "SMTP – Mentor"
     - Fyll inn SMTP-detaljer for e-postutsending

3. Sett miljøvariabler i n8n:
   - `SUPABASE_URL`
   - `USER_ID` (UUID for studenten)
   - `FROM_EMAIL`
   - `FROM_NAME`
   - `TO_EMAIL`
   - `APP_BASE_URL` (f.eks. http://localhost:3000)

4. Monter eller kopier `email/templates/daily_kickoff.html` til `/data/email/daily_kickoff.html` på n8n-hosten

5. Lim inn følgende kode i Function-nodene:

**Function – Pick Top 3:**
```javascript
const items = $json;
const rows = Array.isArray(items) ? items : (items.data || []);
rows.sort((a,b) => {
  const da = new Date(a.due_date), db = new Date(b.due_date);
  if (da.getTime() !== db.getTime()) return da - db;
  return (a.est_minutes||999) - (b.est_minutes||999);
});
const top3 = rows.slice(0,3);
const today = new Date();
return {
  json: {
    top3,
    date: today.toLocaleDateString('no-NO', { weekday:'long', day:'2-digit', month:'short' }),
    iso_date: today.toISOString().slice(0,10),
    name: 'Student',
    app_base_url: $env.APP_BASE_URL
  }
};
```

**Function – Render HTML:**
```javascript
const tplBinary = $binary.data.data;
let html = Buffer.from(tplBinary, 'base64').toString('utf8');
const ctx = $json;

html = html.replace('{{name}}', ctx.name)
           .replace('{{date}}', ctx.date)
           .replace('{{iso_date}}', ctx.iso_date)
           .replace('{{app_base_url}}', ctx.app_base_url);

const eachRegex = /{{#each top3}}([\\s\\S]*?){{\\/each}}/m;
const m = html.match(eachRegex);
if (m) {
  const rowTpl = m[1];
  const rendered = (ctx.top3 || []).map(r =>
    rowTpl
      .replace(/{{task_title}}/g, r.task_title || '')
      .replace(/{{task_type}}/g, r.task_type || '')
      .replace(/{{est_minutes}}/g, String(r.est_minutes || ''))
      .replace(/{{module_title}}/g, r.module_title || '')
      .replace(/{{course_code}}/g, r.course_code || '')
  ).join('\\n');
  html = html.replace(eachRegex, rendered);
}
return { json: { rendered: html } };
```

**Function – Compute Week Start:**
```javascript
const now = new Date();
const day = now.getDay(); // 0=Sun..6=Sat
const diffToMonday = (day === 0 ? -6 : 1) - day;
const monday = new Date(now);
monday.setDate(now.getDate() + diffToMonday);
const weekStart = monday.toISOString().slice(0,10);
return { json: { weekStart } };
```

6. Aktiver workflowen

## 📊 Funksjoner

### Multi-Course Support
- **Dagens plan** – Se alle oppgaver for i dag, eller filtrer på emne
- **Emneoversikt** – Liste over alle emner du tar
- **Emne-detaljer** – Moduler og dagens oppgaver for ett spesifikt emne

### Database Schema
- `courses` – Emner (kode, navn)
- `modules` – Moduler i et emne
- `study_tasks` – Oppgaver knyttet til moduler
- `study_plan` – Studentens personlige plan (hvilke oppgaver, når, status)
- `resources` – Lenker til dokumenter, videoer osv.
- `flashcards` + `flash_reviews` – Flashcard system med spaced repetition
- `explanations` – AI-genererte forklaringer
- `mentor_messages` – Chat med AI-mentor

### RPC Functions
- `get_daily_plan(p_user, p_day)` – Hent dagens oppgaver
- `get_daily_plan_by_course(p_user, p_day, p_course_code)` – Hent dagens oppgaver for ett emne
- `get_my_daily_plan(p_day)` – Dagens oppgaver for innlogget bruker
- `get_my_daily_plan_by_course(p_day, p_course_code)` – Dagens oppgaver for innlogget bruker, ett emne

### n8n Automatisering
### AI-mentor
- `/mentor` – chat med AI-mentor (OpenAI), lagrer samtaler i `mentor_messages`
- API: `POST /api/mentor` og `GET /api/mentor` (server-side OpenAI-kall)
- **Daglig kickoff** – E-post kl. 07:30 (hverdager) / 09:00 (helg) med dagens 3 viktigste oppgaver
- **Ukeoppsummering** – E-post hver søndag kl. 18:00 med ukens statistikk

## 🛠️ Teknologier

- **Frontend:** Next.js 15 (App Router, TypeScript, React 19)
- **Backend:** Supabase (PostgreSQL, Auth, RLS)
- **Automatisering:** n8n
- **Styling:** Inline styles (minimal, rask)

## 📝 Neste steg

- [ ] Implementer `/flashcards` og `/progress` sider
- [ ] Legg til AI-mentor chat
- [ ] Spaced repetition algoritme for flashcards
- [ ] Dashboard med statistikk per emne
- [ ] Kalendervisning
- [ ] Notifikasjoner (push/web)

## 📄 Lisens

Privat prosjekt for Truls Dahl / Tirna

