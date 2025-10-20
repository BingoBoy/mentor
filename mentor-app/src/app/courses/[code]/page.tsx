"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type ModuleRow = { id: string; title: string; order: number; summary_md: string | null };
type PlanRow = {
  study_plan_id: string;
  due_date: string;
  status: string;
  task_title: string;
  task_type: string;
  est_minutes: number;
  module_title: string | null;
  course_code: string | null;
  course_name: string | null;
};

export default function CoursePage({ params }: { params: { code: string } }) {
  const code = decodeURIComponent(params.code || "");
  const [mods, setMods] = useState<ModuleRow[]>([]);
  const [today, setToday] = useState<PlanRow[]>([]);
  const [dateStr, setDateStr] = useState<string>(new Date().toISOString().slice(0,10));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const header = useMemo(() => (
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ margin: 0 }}>{code} – oversikt</h2>
      <div style={{ display:"flex", gap:12, fontSize: 13, color:"#475569" }}>
        <a href={`/today?course=${encodeURIComponent(code)}`} style={{ textDecoration:"none", color:"#0f5ef7" }}>
          Se dagens plan for {code}
        </a>
        {/* NYTT: Hurtigknapp for IOS3100 seed */}
        {code === "IOS3100" && (
          <a href="/ios3100/start" style={{ textDecoration:"none", color:"#0f5ef7" }}>
            Start plan for IOS3100
          </a>
        )}
      </div>
    </div>
  ), [code]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("modules")
        .select("id,title,order,summary_md, courses!inner(code)")
        .eq("courses.code", code)
        .order("order", { ascending: true });
      if (!error && data) {
        // @ts-ignore due to joined alias
        setMods(data.map((m:any) => ({ id: m.id, title: m.title, order: m.order, summary_md: m.summary_md })));
      }
    })();
  }, [code]);

  useEffect(() => {
    (async () => {
      try {
        setError("");
        const user = (await supabase.auth.getUser()).data.user;
        const userId = user?.id || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
        if (!userId) throw new Error("Mangler bruker-ID. Sett NEXT_PUBLIC_STUDENT_USER_ID i .env.local eller logg inn.");

        const { data, error } = await supabase.rpc('get_daily_plan_by_course', {
          p_user: userId,
          p_day: dateStr,
          p_course_code: code
        });
        if (error) throw error;
        if (Array.isArray(data)) setToday(data as PlanRow[]);
        setLoading(false);
      } catch(e:any) {
        setError(e?.message || 'Kunne ikke hente data');
        setLoading(false);
      }
    })();
  }, [code, dateStr]);

  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:16 }}>
      <div style={{ background:"#fff", borderRadius:12, padding:24, boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
        {header}
        <div style={{ marginBottom:12 }}>
          <label>Dato: </label>
          <input type="date" value={dateStr} onChange={e => setDateStr(e.target.value)} />
        </div>
        {loading ? <p>Laster…</p> : (
          today.length === 0 ? <p>Ingen oppgaver for {code} {dateStr}.</p> : (
            today.slice(0,5).map(r => (
              <div key={r.study_plan_id} style={{ padding:"12px 0", borderBottom:"1px solid #e5e7eb" }}>
                <div><b>{r.task_title}</b> <span style={{ color:"#64748b" }}>({r.task_type}, {r.est_minutes} min)</span></div>
                <div style={{ fontSize:12, color:"#64748b" }}>Modul: {r.module_title ?? "-"} · Fag: {r.course_code}</div>
              </div>
            ))
          )
        )}
      </div>

      <div style={{ background:"#fff", borderRadius:12, padding:24, boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
        <h3>Moduler i {code}</h3>
        {error ? <p style={{ color:'#dc2626' }}>{error}</p> : null}
        {mods.length === 0 ? <p>Ingen moduler registrert.</p> : (
          <ul>
            {mods.map(m => (
              <li key={m.id} style={{ margin:"10px 0" }}>
                <b>{m.title}</b>
                {m.summary_md ? <div style={{ fontSize:12, color:"#475569" }}>{m.summary_md}</div> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

