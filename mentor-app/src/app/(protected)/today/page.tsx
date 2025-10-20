"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Row = {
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

export default function Today() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateStr, setDateStr] = useState<string>(new Date().toISOString().slice(0,10));
  const [course, setCourse] = useState<string | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const c = url.searchParams.get("course");
    setCourse(c);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setError("");
        const { data: { user } } = await supabase.auth.getUser();
        const userId = user?.id || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
        if (!userId) throw new Error("Mangler bruker-ID. Sett NEXT_PUBLIC_STUDENT_USER_ID i .env.local eller logg inn.");

        const fn = course ? 'get_daily_plan_by_course' : 'get_daily_plan';
        const params = course
          ? { p_user: userId, p_day: dateStr, p_course_code: course }
          : { p_user: userId, p_day: dateStr };

        const { data, error } = await supabase.rpc(fn, params);
        if (error) throw error;
        setRows(Array.isArray(data) ? data as Row[] : []);
        setLoading(false);
      } catch (e:any) {
        setError(e?.message || 'Kunne ikke hente data');
        setLoading(false);
      }
    })();
  }, [dateStr, course]);

  async function markDone(id: string) {
    const { error } = await supabase.from("study_plan").update({ status: "done" }).eq("id", id);
    if (error) alert(error.message);
    setRows(r => r.filter(x => x.study_plan_id !== id));
  }

  const header = useMemo(() => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 12 }}>
      <h2 style={{ margin:0 }}>Dagens plan {course ? `– ${course}` : ""}</h2>
      {course ? <a href="/today" style={{ fontSize:12, color:"#0f5ef7", textDecoration:"none" }}>Fjern filter</a> : null}
    </div>
  ), [course]);

  if (loading) return <p>Laster…</p>;

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
      {header}
      {error ? <p style={{ color:'#dc2626' }}>{error}</p> : null}
      <div style={{ display:"flex", gap:12, alignItems:"center", marginBottom: 12 }}>
        <label>Dato: </label>
        <input type="date" value={dateStr} onChange={e => setDateStr(e.target.value)} />
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const v = (fd.get("course") as string)||""; setCourse(v || null); }}>
          <input name="course" placeholder="Emnekode (f.eks. IOS3100)" defaultValue={course || ""} style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
          <button type="submit" style={{ marginLeft:8, padding:"8px 12px", borderRadius:8, background:"#0f5ef7", color:"#fff", border:"none" }}>Sett filter</button>
        </form>
      </div>
      {rows.length === 0 ? <p>Ingen oppgaver for {dateStr}{course ? ` i ${course}` : ""}.</p> : rows.slice(0,5).map(r => (
        <div key={r.study_plan_id} style={{ padding: "12px 0", borderBottom: "1px solid #e5e7eb" }}>
          <div><b>{r.task_title}</b> <span style={{ color:"#64748b" }}>({r.task_type}, {r.est_minutes} min)</span></div>
          <div style={{ fontSize:12, color:"#64748b" }}>Modul: {r.module_title ?? "-"} · Fag: {r.course_code}</div>
          <button onClick={() => markDone(r.study_plan_id)} style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8, background: "#0f5ef7", color: "#fff", border:"none" }}>Markér som fullført</button>
        </div>
      ))}
    </div>
  );
}

