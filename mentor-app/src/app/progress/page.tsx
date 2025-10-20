"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type WeekSummary = {
  week_start: string;
  tasks_done: number;
  minutes_done: number;
  tasks_open: number;
};

type ByCourse = {
  course_code: string | null;
  course_name: string | null;
  tasks_done: number;
  minutes_done: number;
  tasks_open: number;
};

export default function ProgressPage() {
  const [weekStart, setWeekStart] = useState<string>(() => {
    const d = new Date();
    const day = d.getDay();
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);
    return monday.toISOString().slice(0,10);
  });
  const [course, setCourse] = useState<string>("");
  const [summary, setSummary] = useState<WeekSummary | null>(null);
  const [byCourse, setByCourse] = useState<ByCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const header = useMemo(() => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 12 }}>
      <h2 style={{ margin:0 }}>Progresjon</h2>
    </div>
  ), []);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");
        const { data: { user } } = await supabase.auth.getUser();
        const userId = user?.id || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
        if (!userId) {
          setError("Mangler bruker-ID. Sett NEXT_PUBLIC_STUDENT_USER_ID i .env.local eller logg inn.");
          setLoading(false);
          return;
        }

        // Hent totalsammendrag for uken via Supabase RPC-klienten
        const { data: sumData, error: sumErr } = await supabase.rpc('get_week_summary', {
          p_user: userId,
          p_week_start: weekStart,
          p_course_code: course || null
        });
        if (sumErr) throw sumErr;
        setSummary(Array.isArray(sumData) && sumData[0] ? sumData[0] as WeekSummary : null);

        // Hent fordeling per fag via Supabase RPC-klienten
        const { data: byCourseData, error: byCourseErr } = await supabase.rpc('get_week_summary_by_course', {
          p_user: userId,
          p_week_start: weekStart,
          p_course_code: course || null
        });
        if (byCourseErr) throw byCourseErr;
        setByCourse(Array.isArray(byCourseData) ? byCourseData as ByCourse[] : []);

        setLoading(false);
      } catch (e: any) {
        setError(e?.message || 'Kunne ikke hente data');
        setLoading(false);
      }
    })();
  }, [weekStart, course]);

  const minutesToHours = (m: number) => {
    const h = Math.floor(m / 60);
    const r = m % 60;
    return h > 0 ? `${h} t ${r} min` : `${r} min`;
  };

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
      {header}
      <div style={{ display:"flex", gap:12, alignItems:"center", marginBottom: 12 }}>
        <label>Uke start (mandag): </label>
        <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} />
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const v = (fd.get("course") as string)||""; setCourse(v); }}>
          <input name="course" placeholder="Filtrer emnekode (valgfritt)" defaultValue={course} style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
          <button type="submit" style={{ marginLeft:8, padding:"8px 12px", borderRadius:8, background:"#0f5ef7", color:"#fff", border:"none" }}>Sett filter</button>
        </form>
      </div>

      {loading ? <p>Laster…</p> : (
        <>
          {error ? <p style={{ color:'#dc2626' }}>{error}</p> : null}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:12, marginBottom:16 }}>
            <div style={{ background:"#f6f9fc", borderRadius:8, padding:16 }}>
              <div style={{ fontSize:12, color:"#64748b" }}>Ferdige oppgaver</div>
              <div style={{ fontSize:24, fontWeight:700 }}>{summary ? summary.tasks_done : 0}</div>
            </div>
            <div style={{ background:"#f6f9fc", borderRadius:8, padding:16 }}>
              <div style={{ fontSize:12, color:"#64748b" }}>Tid brukt</div>
              <div style={{ fontSize:24, fontWeight:700 }}>{summary ? minutesToHours(summary.minutes_done) : "0 min"}</div>
            </div>
            <div style={{ background:"#f6f9fc", borderRadius:8, padding:16 }}>
              <div style={{ fontSize:12, color:"#64748b" }}>Åpne oppgaver</div>
              <div style={{ fontSize:24, fontWeight:700 }}>{summary ? summary.tasks_open : 0}</div>
            </div>
          </div>

          <h3>Fordeling per fag</h3>
          {byCourse.length === 0 ? <p>Ingen data for valgt uke.</p> : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign:"left", borderBottom:"1px solid #e5e7eb", padding:"8px 0" }}>Emne</th>
                  <th style={{ textAlign:"right", borderBottom:"1px solid #e5e7eb", padding:"8px 0" }}>Ferdige</th>
                  <th style={{ textAlign:"right", borderBottom:"1px solid #e5e7eb", padding:"8px 0" }}>Tid</th>
                  <th style={{ textAlign:"right", borderBottom:"1px solid #e5e7eb", padding:"8px 0" }}>Åpne</th>
                </tr>
              </thead>
              <tbody>
                {byCourse.map((r, i) => (
                  <tr key={i}>
                    <td style={{ padding:"8px 0", borderBottom:"1px solid #f1f5f9" }}>
                      <b>{r.course_code}</b> <span style={{ color:"#64748b" }}>– {r.course_name}</span>
                    </td>
                    <td style={{ padding:"8px 0", textAlign:"right", borderBottom:"1px solid #f1f5f9" }}>{r.tasks_done}</td>
                    <td style={{ padding:"8px 0", textAlign:"right", borderBottom:"1px solid #f1f5f9" }}>{minutesToHours(r.minutes_done)}</td>
                    <td style={{ padding:"8px 0", textAlign:"right", borderBottom:"1px solid #f1f5f9" }}>{r.tasks_open}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}


