"use client";
/**
 * Side: /ios3100/start
 * - Kaller Supabase RPC seed_ios3100_my_plan() for innlogget bruker
 * - Ved suksess: sender til /today?course=IOS3100
 * NB: RPC er SECURITY DEFINER og krever kun at brukeren er logget inn med anon key.
 */
import { useState } from "react";

export default function StartIOS3100() {
  const [status, setStatus] = useState<"idle"|"working"|"ok"|"err">("idle");
  const [msg, setMsg] = useState<string>("");

  async function seed() {
    try {
      setStatus("working"); setMsg("");
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const body = { p_start: new Date().toISOString().slice(0,10) };
      const res = await fetch(`${base}/rest/rpc/seed_ios3100_my_plan`, {
        method: "POST",
        headers: { "apikey": key, "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(`RPC feilet: ${res.status}`);
      setStatus("ok");
      window.location.href = "/today?course=IOS3100";
    } catch (e:any) {
      setStatus("err"); setMsg(e?.message || String(e));
    }
  }

  return (
    <div style={{ background:"#fff", borderRadius:12, padding:24, boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
      <h2>Start IOS3100-plan</h2>
      <p>Trykk på knappen for å generere en 21-dagers studieplan (2 oppgaver pr. dag) basert på pensum.</p>
      <button onClick={seed} disabled={status==="working"} style={{ padding:"10px 14px", borderRadius:10, background:"#0f5ef7", color:"#fff", border:"none" }}>
        {status==="working" ? "Lager plan…" : "Lag min plan nå"}
      </button>
      {status==="err" && <p style={{ color:"#dc2626" }}>Feil: {msg}</p>}
      {status==="ok" && <p style={{ color:"#16a34a" }}>Plan opprettet. Sender deg videre…</p>}
    </div>
  );
}


