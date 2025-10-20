"use client";
/**
 * Sjekklista validerer at:
 *  1) NEXT_PUBLIC_SUPABASE_URL er satt (og gyldig http/https-URL)
 *  2) NEXT_PUBLIC_SUPABASE_ANON_KEY er satt (ser ut som en JWT)
 *  3) REST-endepunktet svarer (GET /rest/v1/courses?select=code&limit=1)
 *
 * NB:
 * - Vi bruker kun public ANON key her. Service Role KEY skal ALDRI i frontend.
 * - RLS-beskyttede tabeller kan gi 200/empty eller 401/403 uten login; det er ok.
 */

import { useEffect, useMemo, useState } from "react";

type Check = {
  id: string;
  label: string;
  status: "pending" | "ok" | "warn" | "error";
  detail?: string;
};

export default function ChecklistPage() {
  const [checks, setChecks] = useState<Check[]>([
    { id: "env_url",   label: "NEXT_PUBLIC_SUPABASE_URL satt", status: "pending" },
    { id: "env_key",   label: "NEXT_PUBLIC_SUPABASE_ANON_KEY satt", status: "pending" },
    { id: "rest_ping", label: "PostgREST tilgjengelig (GET /rest/v1/courses)", status: "pending" },
  ]);

  const url  = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const prettyUrl = useMemo(() => url || "(mangler)", [url]);

  useEffect(() => {
    // 1) URL-sjekk
    setChecks(prev => prev.map(c => {
      if (c.id !== "env_url") return c;
      if (!url) return { ...c, status: "error", detail: "Variabelen er tom" };
      try {
        const u = new URL(url);
        if (!/^https?:$/.test(u.protocol)) {
          return { ...c, status: "error", detail: `Protokoll må være http(s), fikk: ${u.protocol}` };
        }
        return { ...c, status: "ok", detail: prettyUrl };
      } catch (e: any) {
        return { ...c, status: "error", detail: `Ugyldig URL: ${e?.message || e}` };
      }
    }));

    // 2) Key-sjekk (enkel heuristikk)
    setChecks(prev => prev.map(c => {
      if (c.id !== "env_key") return c;
      if (!key) return { ...c, status: "error", detail: "Variabelen er tom" };
      if (key.length < 20) return { ...c, status: "warn", detail: "Nøkkelen ser uvanlig kort ut – dobbeltsjekk at dette er ANON key" };
      if (!key.includes(".")) return { ...c, status: "warn", detail: "Nøkkelen mangler punktum ('.') – er dette riktig ANON key?" };
      return { ...c, status: "ok", detail: "Ser grei ut" };
    }));

    // 3) REST ping (public tabell 'courses')
    const ping = async () => {
      if (!url || !key) {
        setChecks(prev => prev.map(c => c.id === "rest_ping" ? { ...c, status: "warn", detail: "Hopper over (mangler URL eller key)" } : c));
        return;
      }
      try {
        const res = await fetch(`${url}/rest/v1/courses?select=code&limit=1`, {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
        });
        if (!res.ok) {
          setChecks(prev => prev.map(c => c.id === "rest_ping" ? { ...c, status: "error", detail: `HTTP ${res.status} – sjekk RLS/policy og at tabellen finnes` } : c));
          return;
        }
        const data = await res.json().catch(() => null);
        const info = Array.isArray(data) ? (data.length ? `OK (fikk ${data.length} rad(er))` : "OK (ingen rader – men endepunktet svarer)") : "OK (ukjent respons)";
        setChecks(prev => prev.map(c => c.id === "rest_ping" ? { ...c, status: "ok", detail: info } : c));
      } catch (e: any) {
        setChecks(prev => prev.map(c => c.id === "rest_ping" ? { ...c, status: "error", detail: `Feil ved fetch: ${e?.message || e}` } : c));
      }
    };
    void ping();
  }, [url, key, prettyUrl]);

  return (
    <div style={{ background:"#fff", borderRadius:12, padding:24, boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
      <h2>Sjekk oppsett – Supabase</h2>
      <p>Validerer miljøvariabler og at PostgREST svarer. Denne siden bruker kun <code>NEXT_PUBLIC_*</code>-verdier (trygt i frontend).</p>

      <div style={{ marginTop:16 }}>
        {checks.map(c => (
          <div key={c.id} style={{ display:"flex", alignItems:"flex-start", gap:12, padding:"10px 0", borderBottom:"1px solid #e5e7eb" }}>
            <Status status={c.status} />
            <div>
              <div style={{ fontWeight:600 }}>{c.label}</div>
              {c.detail && <div style={{ fontSize:13, color:"#475569" }}>{c.detail}</div>}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop:16, padding:12, background:"#f8fafc", borderRadius:10, fontSize:13, color:"#334155" }}>
        <div style={{ fontWeight:600, marginBottom:6 }}>Tips ved feil:</div>
        <ul style={{ margin:0, paddingLeft:18 }}>
          <li>Prod: Finn URL/keys i <i>Supabase → Settings → API</i>. Bruk <b>anon</b> som public key.</li>
          <li>Dev (CLI): Kjør <code>supabase start</code> og se <code>supabase/.env</code> for <code>SUPABASE_ANON_KEY</code>. URL er vanligvis <code>http://localhost:54321</code>.</li>
          <li>403/401: Sjekk at <code>apikey</code> og <code>Authorization: Bearer &lt;ANON&gt;</code> sendes, og at RLS-policy tillater SELECT på valgt tabell.</li>
        </ul>
      </div>

      <div style={{ marginTop:16, fontSize:12, color:"#64748b" }}>
        URL i bruk: <code>{prettyUrl}</code>
      </div>
    </div>
  );
}

function Status({ status }: { status: Check["status"] }) {
  const color = status === "ok" ? "#16a34a" : status === "warn" ? "#ca8a04" : status === "error" ? "#dc2626" : "#94a3b8";
  const label = status === "ok" ? "OK" : status === "warn" ? "ADVARSEL" : status === "error" ? "FEIL" : "…";
  return (
    <div style={{ display:"inline-flex", alignItems:"center", gap:8 }}>
      <span style={{ width:10, height:10, borderRadius:999, background:color, display:"inline-block" }} />
      <span style={{ fontSize:12, color }}>{label}</span>
    </div>
  );
}

