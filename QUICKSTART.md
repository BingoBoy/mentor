# ⚡ Mentor – Quickstart

## 🚀 3 Steg til Kjøring

### 1️⃣ Sett opp Supabase (5 min)

```bash
# 1. Opprett prosjekt på https://supabase.com
# 2. Gå til SQL Editor, kjør disse i rekkefølge:
#    - supabase/migrations/000_base_schema.sql
#    - supabase/migrations/001_views_rpc.sql
#    - supabase/migrations/002_plan_by_course.sql
#    - supabase/migrations/003_seed_example.sql (valgfritt)
```

### 2️⃣ Konfigurer App (2 min)

```bash
# Åpne mentor-app/.env.local og fyll inn:
NEXT_PUBLIC_SUPABASE_URL=https://xxxyyyzzzz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
NEXT_PUBLIC_STUDENT_USER_ID=<UUID fra profiles>  # Valgfritt for test
```

### 3️⃣ Start App (1 min)

```bash
cd /Users/truls/Dev/mentor/mentor-app
npm run dev
```

**Åpne:** http://localhost:3000 🎉

---

## 📍 Viktige URLs

| URL | Funksjon |
|-----|----------|
| http://localhost:3000 | Hjem (innlogging) |
| http://localhost:3000/today | Dagens plan |
| http://localhost:3000/today?course=IOS3100 | Plan for IOS3100 |
| http://localhost:3000/courses | Alle emner |
| http://localhost:3000/courses/IOS3100 | IOS3100 detaljer |

---

## 🛠️ Test-data (SQL)

```sql
-- 1. Lag en bruker (erstatt <UUID> og <EMAIL>)
select gen_random_uuid(); -- Kopier resultat

insert into profiles (id, email, name, role)
values ('<UUID>', '<EMAIL>', 'Student', 'student');

-- 2. Lag en oppgave i plan (hvis du kjørte 003_seed_example.sql)
insert into study_plan (user_id, task_id, due_at, status)
select '<UUID>', st.id, now(), 'todo'
from study_tasks st
limit 1;
```

---

## 📚 Mer Info

- **Fullstendig guide:** `SETUP.md`
- **Dokumentasjon:** `README.md`
- **Arkitektur:** `PROJECT_OVERVIEW.md`
- **Leveranse:** `DELIVERY.md`

---

**Lykke til! 🎓**

