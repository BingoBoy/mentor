# n8n Function Node Snippets

Etter at du har importert `mentor-email-alerts.json`, lim inn følgende kode i de respektive Function-nodene:

## Function – Pick Top 3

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

## Function – Render HTML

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

## Function – Compute Week Start

```javascript
const now = new Date();
const day = now.getDay(); // 0=Sun..6=Sat
const diffToMonday = (day === 0 ? -6 : 1) - day;
const monday = new Date(now);
monday.setDate(now.getDate() + diffToMonday);
const weekStart = monday.toISOString().slice(0,10);
return { json: { weekStart } };
```

## Miljøvariabler som må settes i n8n

- `SUPABASE_URL` – Din Supabase URL
- `USER_ID` – UUID for studenten
- `FROM_EMAIL` – Avsender e-post
- `FROM_NAME` – Avsender navn
- `TO_EMAIL` – Mottaker e-post
- `APP_BASE_URL` – URL til Next.js appen (f.eks. http://localhost:3000)

## Credentials

1. **HTTP Header Auth** (navn: "Supabase Service Role")
   - Header: `apikey`
   - Value: `<SUPABASE_SERVICE_ROLE_KEY>`

2. **SMTP** (navn: "SMTP – Mentor")
   - Host, Port, User, Password etter din SMTP-leverandør

