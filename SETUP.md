# 🚀 Mentor – Stegvis Oppsettguide

Følg disse stegene nøye for å få Mentor-appen opp og kjøre.

---

## ✅ Forutsetninger

- Node.js 18+ installert
- Supabase-konto (gratis tier fungerer fint)
- (Valgfritt) n8n-instans for e-postvarsler
- (Valgfritt) SMTP-server for e-postutsending

---

## 📦 Steg 1: Verifiser Prosjektstruktur

Prosjektet skal ha følgende struktur:

```
/Users/truls/Dev/mentor/
├── mentor-app/              # Next.js app
│   ├── src/
│   │   ├── app/
│   │   └── lib/
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.local           # Må fylles ut!
├── supabase/
│   └── migrations/          # 4 SQL-filer
├── n8n/
│   └── workflows/
└── email/
    └── templates/
```

Hvis noe mangler, kjør oppsettet på nytt.

---

## 🗄️ Steg 2: Sett Opp Supabase Database

### 2.1 Opprett Supabase-prosjekt

1. Gå til https://supabase.com
2. Klikk "New Project"
3. Velg organisasjon, gi prosjektet et navn (f.eks. "Mentor")
4. Velg region (nærmest deg for lavere latency)
5. Vent til prosjektet er klart

### 2.2 Hent Credentials

Fra Supabase Dashboard:

1. Gå til **Settings → API**
2. Kopier:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ Hemmelig!)

### 2.3 Kjør Database Migrations

Gå til **SQL Editor** i Supabase Dashboard, og kjør disse filene i rekkefølge:

#### 1) `supabase/migrations/000_base_schema.sql`

Kopiér hele innholdet fra filen og kjør i SQL Editor. Dette oppretter:
- Tabeller: `profiles`, `courses`, `modules`, `resources`, `study_tasks`, `study_plan`, `explanations`, `flashcards`, `flash_reviews`, `mentor_messages`
- Indekser og Row Level Security policies

#### 2) `supabase/migrations/001_views_rpc.sql`

Oppretter:
- View: `v_today_plan`
- RPC functions: `get_daily_plan`, `get_my_daily_plan`
- View: `v_week_summary`

#### 3) `supabase/migrations/002_plan_by_course.sql`

Oppretter:
- RPC functions: `get_daily_plan_by_course`, `get_my_daily_plan_by_course`

#### 4) `supabase/migrations/004_progress_flashcards.sql`

Oppretter:
- RLS policies for `flashcards`/`flash_reviews`
- RPC: `get_week_summary`, `get_my_week_summary`
- RPC: `get_week_summary_by_course`, `get_my_week_summary_by_course`
- RPC: `get_next_flashcard`, `get_my_next_flashcard`
- RPC: `review_flashcard`, `review_my_flashcard`

#### 5) `supabase/migrations/003_seed_example.sql` (VALGFRITT)

Legger til eksempeldata:
- Ett emne: IOS3100 (IoT/OT sikkerhet)
- Én modul: "Uke 1 – OT vs IT"
- Én oppgave: "Les NIST 800-82 kap.1-2"

### 2.4 Opprett Test-bruker

Kjør følgende SQL i SQL Editor (erstatt `<DIN_EMAIL>` og `<UUID>`):

```sql
-- Generer en UUID for brukeren
select gen_random_uuid();
-- Kopier UUID fra resultatet

-- Opprett profil
insert into public.profiles (id, email, name, role)
values ('<UUID>', '<DIN_EMAIL>', 'Student Navn', 'student')
on conflict (id) do nothing;
```

**VIKTIG:** Lagre denne UUID-en! Du trenger den i `.env.local` som `NEXT_PUBLIC_STUDENT_USER_ID`.

### 2.5 Opprett Test Study Plan (hvis du kjørte seed)

```sql
insert into public.study_plan (user_id, task_id, due_at, status)
select '<UUID>', st.id, now(), 'todo'
from public.study_tasks st
limit 1;
```

---

## 🖥️ Steg 3: Konfigurer Next.js App

### 3.1 Åpne `.env.local`

Fil: `/Users/truls/Dev/mentor/mentor-app/.env.local`

Fyll inn:

```env
NEXT_PUBLIC_APP_NAME=Mentor
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Fra Supabase (Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://xxxyyyzzzz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# UUID fra Steg 2.4 (for testing uten innlogging)
NEXT_PUBLIC_STUDENT_USER_ID=123e4567-e89b-12d3-a456-426614174000

# (Valgfritt)
N8N_BASE_URL=
OPENAI_API_KEY=sk-... # Kreves for /mentor
```

### 3.2 Installer Avhengigheter (hvis ikke allerede gjort)

```bash
cd /Users/truls/Dev/mentor/mentor-app
npm install
```

### 3.3 Start Utviklingsserveren

```bash
npm run dev
```

Appen kjører nå på: **http://localhost:3000**

---

## 🧪 Steg 4: Test Appen

### 4.1 Åpne i Nettleser

- **Hjem:** http://localhost:3000
  - Hvis `NEXT_PUBLIC_STUDENT_USER_ID` er satt, vil appen fungere uten innlogging
  - Ellers kan du logge inn med Magic Link (krever at e-post er konfigurert i Supabase)

- **Dagens Plan:** http://localhost:3000/today
  - Skal vise oppgaver for i dag (hvis du har opprettet noen i `study_plan`)
  - Prøv å endre dato med datovalgeren

- **Dagens Plan (filtrert):** http://localhost:3000/today?course=IOS3100
  - Viser kun oppgaver for emnet IOS3100

- **Emner:** http://localhost:3000/courses
  - Liste over alle emner i databasen

- **Emnedetaljer:** http://localhost:3000/courses/IOS3100
  - Oversikt over moduler og dagens oppgaver for IOS3100

### 4.2 Test "Markér som fullført"

På `/today`-siden:
1. Klikk "Markér som fullført" på en oppgave
2. Oppgaven skal forsvinne fra listen
3. I Supabase → Table Editor → `study_plan`: Status skal være "done"

---

## 📧 Steg 5: Sett Opp n8n (Valgfritt)

### 5.1 Forutsetninger

- n8n installert (self-hosted eller n8n Cloud)
- SMTP-server for e-postutsending (Gmail, SendGrid, etc.)

### 5.2 Importer Workflow

1. Åpne n8n
2. Gå til **Workflows** → **Import from File**
3. Velg `/Users/truls/Dev/mentor/n8n/workflows/mentor-email-alerts.json`
4. Klikk **Import**

### 5.3 Opprett Credentials

#### Credential 1: HTTP Header Auth (Supabase Service Role)

1. Gå til **Credentials** → **Add Credential**
2. Velg **HTTP Header Auth**
3. Navn: `Supabase Service Role`
4. Header Name: `apikey`
5. Header Value: `<SUPABASE_SERVICE_ROLE_KEY>`
6. Lagre

#### Credential 2: SMTP

1. Gå til **Credentials** → **Add Credential**
2. Velg **SMTP**
3. Navn: `SMTP – Mentor`
4. Fyll inn:
   - Host: `smtp.gmail.com` (eller din SMTP-server)
   - Port: `587` (TLS) eller `465` (SSL)
   - User: Din e-postadresse
   - Password: App-passord (for Gmail: https://myaccount.google.com/apppasswords)
5. Lagre

### 5.4 Sett Miljøvariabler

I n8n Settings → Environment Variables (eller i `.env` på server):

```env
SUPABASE_URL=https://xxxyyyzzzz.supabase.co
USER_ID=123e4567-e89b-12d3-a456-426614174000
FROM_EMAIL=mentor@example.com
FROM_NAME=Mentor
TO_EMAIL=student@example.com
APP_BASE_URL=http://localhost:3000
```

### 5.5 Monter Email Template

Kopier `email/templates/daily_kickoff.html` til n8n-serveren:

```bash
# På n8n-serveren (eller i Docker volume)
mkdir -p /data/email
cp /Users/truls/Dev/mentor/email/templates/daily_kickoff.html /data/email/
```

### 5.6 Lim Inn Function Code

Åpne workflowen i n8n, og lim inn kode i Function-nodene (se `n8n/FUNCTION_SNIPPETS.md`):

1. **Function – Pick Top 3**
2. **Function – Render HTML**
3. **Function – Compute Week Start**

### 5.7 Aktiver Workflow

1. Klikk **Active** i øverste høyre hjørne
2. Test ved å klikke **Execute Workflow** på en node

**Cron-schedule:**
- Daglig: 07:30 (man-fre), 09:00 (lør-søn)
- Ukentlig: Søndager kl. 18:00

---

## 🎉 Ferdig!

Du har nå:
- ✅ En fungerende Next.js app på http://localhost:3000
- ✅ Supabase database med schema, views og RPC functions
- ✅ (Valgfritt) n8n workflow for daglige/ukentlige e-postvarsler

---

## 🐛 Feilsøking

### Appen viser "Invalid Supabase URL"

➡️ Sjekk at `.env.local` har riktige verdier fra Supabase Settings → API

### "Error fetching data" på /today

➡️ Kontroller at:
1. SQL migrations er kjørt (spesielt 001 og 002)
2. `NEXT_PUBLIC_STUDENT_USER_ID` er en gyldig UUID i `profiles`-tabellen
3. Det finnes minst én rad i `study_plan` for denne brukeren

### n8n: "Could not find file"

➡️ Sjekk at `email/templates/daily_kickoff.html` er montert til `/data/email/daily_kickoff.html` på n8n-serveren

### n8n: Function-noder er tomme

➡️ Dette er normalt etter import. Lim inn koden fra `n8n/FUNCTION_SNIPPETS.md` manuelt.

---

## 📚 Neste Steg

- Legg til flere emner og moduler i Supabase
- Implementer `/flashcards` og `/progress` sider
- Integrer AI-mentor (OpenAI API)
- Bygg ut kalenderfunksjonalitet

For mer info, se `README.md`.

