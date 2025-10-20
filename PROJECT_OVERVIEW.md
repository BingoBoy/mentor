# 📋 Mentor – Prosjektoversikt

## 🎯 Formål

Mentor er en fullstack webapp for studiementoring som støtter **flere parallelle emner**. Den hjelper studenter med å:
- Planlegge daglige studieøkter
- Organisere oppgaver per emne/modul
- Holde oversikt over flere fag samtidig
- Få daglige og ukentlige e-postvarsler (via n8n)
- (Fremtidig) Bruke flashcards og AI-mentor

---

## 🏗️ Arkitektur

```
┌─────────────────────────────────────────┐
│  Next.js 15 Frontend (App Router)      │
│  - TypeScript, React 19                 │
│  - Inline styles (no Tailwind)         │
│  - Client-side Supabase auth            │
└───────────────┬─────────────────────────┘
                │
                │ HTTP/REST API
                ▼
┌─────────────────────────────────────────┐
│  Supabase Backend                       │
│  - PostgreSQL database                  │
│  - Row Level Security (RLS)             │
│  - Auth (Magic Link)                    │
│  - RPC functions                        │
└───────────────┬─────────────────────────┘
                │
                │ (optional)
                ▼
┌─────────────────────────────────────────┐
│  n8n Automation                         │
│  - Daily email kickoff                  │
│  - Weekly review email                  │
└─────────────────────────────────────────┘
```

---

## 📁 Filstruktur

```
mentor/
├── mentor-app/                      # Next.js 15 frontend
│   ├── src/
│   │   ├── lib/
│   │   │   └── supabaseClient.ts    # Supabase client singleton
│   │   └── app/                     # App Router pages
│   │       ├── layout.tsx           # Root layout (nav, header)
│   │       ├── page.tsx             # Home (login)
│   │       ├── (protected)/
│   │       │   └── today/
│   │       │       └── page.tsx     # Dagens plan (alle emner)
│   │       └── courses/
│   │           ├── page.tsx         # Liste over emner
│   │           └── [code]/
│   │               └── page.tsx     # Emne-detaljer (moduler, oppgaver)
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── .env.example                 # Mal for miljøvariabler
│   └── .env.local                   # Lokale secrets (ikke commitet)
│
├── supabase/
│   └── migrations/                  # SQL migrations (kjøres i rekkefølge)
│       ├── 000_base_schema.sql      # Tabeller, indekser, RLS
│       ├── 001_views_rpc.sql        # Views og RPC functions
│       ├── 002_plan_by_course.sql   # Multi-course RPC functions
│       └── 003_seed_example.sql     # (Valgfritt) Eksempeldata
│
├── n8n/
│   ├── workflows/
│   │   └── mentor-email-alerts.json # Workflow for daglige/ukentlige e-poster
│   └── FUNCTION_SNIPPETS.md         # Kode for Function-noder
│
├── email/
│   └── templates/
│       └── daily_kickoff.html       # HTML-mal for daglig e-post
│
├── README.md                        # Hovedoversikt
├── SETUP.md                         # Stegvis oppsettguide
├── PROJECT_OVERVIEW.md              # Denne filen
└── .cursorrules                     # Cursor-regler for prosjektet
```

---

## 🗄️ Database Schema

### Hovedtabeller

| Tabell | Beskrivelse | Nøkkelfelter |
|--------|-------------|--------------|
| `courses` | Emner (f.eks. IOS3100) | `id`, `code`, `name` |
| `modules` | Moduler i et emne | `id`, `course_id`, `title`, `order`, `summary_md` |
| `study_tasks` | Oppgaver (les, lab, quiz, etc.) | `id`, `module_id`, `title`, `type`, `est_minutes` |
| `study_plan` | Studentens personlige plan | `id`, `user_id`, `task_id`, `due_at`, `status` |
| `resources` | Lenker til dokumenter, videoer | `id`, `module_id`, `title`, `url`, `type`, `difficulty` |
| `flashcards` | Flashcards for repetisjon | `id`, `module_id`, `front_md`, `back_md`, `tag` |
| `flash_reviews` | Spaced repetition data | `id`, `user_id`, `card_id`, `rating`, `next_due_at` |
| `explanations` | AI-genererte forklaringer | `id`, `module_id`, `prompt`, `answer_md` |
| `mentor_messages` | Chat med AI-mentor | `id`, `user_id`, `role`, `content_md`, `task_id` |
| `profiles` | Brukerprofiler | `id`, `email`, `name`, `role` |

### Views

- `v_today_plan` – Dagens oppgaver med join av course/module info
- `v_week_summary` – Ukentlig statistikk (oppgaver fullført, tid brukt)

### RPC Functions

| Function | Beskrivelse | Parametre |
|----------|-------------|-----------|
| `get_daily_plan(p_user, p_day)` | Hent dagens oppgaver for en bruker | UUID, DATE |
| `get_daily_plan_by_course(p_user, p_day, p_course_code)` | Hent dagens oppgaver for ett emne | UUID, DATE, TEXT |
| `get_my_daily_plan(p_day)` | Dagens oppgaver for innlogget bruker | DATE (default i dag) |
| `get_my_daily_plan_by_course(p_day, p_course_code)` | Dagens oppgaver for innlogget bruker, ett emne | DATE, TEXT |

---

## 🚀 Frontend Routes

| Route | Beskrivelse | Query Params |
|-------|-------------|--------------|
| `/` | Hjem (innlogging med Magic Link) | – |
| `/today` | Dagens plan (alle emner) | `?course=CODE` (filter på emne) |
| `/courses` | Liste over alle emner | – |
| `/courses/[code]` | Detaljer for ett emne | – |
| `/flashcards` | Flashcard-system | – |
| `/progress` | Progresjon og statistikk | – |
| `/mentor` | AI-mentor chat | – |
| `/howto` | How-to stegvis veiledning | – |

### Multi-Course Filtering

Appen støtter **kurs-filtrering** via query parameter:
- `/today` – Alle emner
- `/today?course=IOS3100` – Kun IOS3100
- `/courses/IOS3100` – Detaljer for IOS3100

---

## 🔐 Autentisering

- **Metode:** Supabase Auth med Magic Link (OTP via e-post)
- **Fallback:** Sett `NEXT_PUBLIC_STUDENT_USER_ID` i `.env.local` for utvikling uten innlogging
- **Server:** API-ruten `/api/mentor` bruker `SUPABASE_SERVICE_ROLE_KEY` og `OPENAI_API_KEY`
- **RLS:** Alle brukerspesifikke tabeller har Row Level Security

---

## 📧 n8n Automation

### Daglig Kickoff (Daily Kickoff)

- **Trigger:** Cron kl. 07:30 (man-fre), 09:00 (lør-søn)
- **Flow:**
  1. Hent dagens 3 viktigste oppgaver via RPC
  2. Sorter etter due_date og est_minutes
  3. Les HTML-mal
  4. Render mal med data
  5. Send e-post via SMTP

### Ukeoppsummering (Weekly Review)

- **Trigger:** Cron hver søndag kl. 18:00
- **Flow:**
  1. Beregn ukens startdato (mandag)
  2. Hent data fra `v_week_summary`
  3. Send HTML-e-post med statistikk

---

## 🛠️ Teknologier

| Komponent | Teknologi | Versjon |
|-----------|-----------|---------|
| Frontend | Next.js | 15.5.0 |
| UI Library | React | 19.0.0 |
| Language | TypeScript | 5.x |
| Backend | Supabase | Latest |
| Database | PostgreSQL | (via Supabase) |
| Auth | Supabase Auth | Latest |
| Automation | n8n | Latest |
| Package Manager | npm | Latest |

---

## 🎨 Design & UX

- **Style:** Minimal, inline styles (ingen Tailwind)
- **Fargepalett:**
  - Background: `#f6f9fc` (lys grå-blå)
  - Cards: `#fff` (hvit)
  - Primary: `#0f5ef7` (blå)
  - Text: `#0f172a` (mørk)
  - Meta: `#64748b` (grå)
- **Typography:** System fonts (system-ui, -apple-system, Segoe UI, Roboto)
- **Layout:** Maksimal bredde 960px, sentrert

---

## 📝 Utviklingsflyt

1. **Database-endringer:** Opprett ny migration i `supabase/migrations/`
2. **Frontend-endringer:** Legg til/endre komponenter i `src/app/`
3. **Test lokalt:** `npm run dev` i `mentor-app/`
4. **Verifiser RLS:** Test med ekte UUID i `.env.local`
5. **Deploy:** (Fremtidig) Vercel + Supabase production

---

## 🔮 Fremtidige Funksjoner

- [ ] AI-mentor chat (OpenAI API)
- [ ] Kalendervisning
- [ ] Push notifications
- [ ] Mobil app (React Native)
- [ ] Eksport til PDF
- [ ] Integrasjon med Canvas LMS

---

## 📚 Ressurser

- **Next.js Docs:** https://nextjs.org/docs
- **Supabase Docs:** https://supabase.com/docs
- **n8n Docs:** https://docs.n8n.io
- **PostgreSQL Docs:** https://www.postgresql.org/docs

---

## 👤 Forfatter

**Truls Dahl** (Tirna)  
Privat prosjekt for studiementoring

