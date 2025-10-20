"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Msg = { role: 'system' | 'mentor' | 'student'; content_md: string; created_at?: string };

export default function MentorPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [course, setCourse] = useState("");
  const [taskId, setTaskId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const header = useMemo(() => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 12 }}>
      <h2 style={{ margin:0 }}>AI-mentor</h2>
    </div>
  ), []);

  async function loadHistory() {
    try {
      setError("");
      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
      const params = new URLSearchParams({ userId: String(userId) });
      if (course) params.set('course_code', course);
      if (taskId) params.set('task_id', taskId);
      const res = await fetch('/api/mentor?' + params.toString());
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setMessages(json.messages || []);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e:any) {
      setError(e?.message || 'Kunne ikke laste historikk');
    }
  }

  async function sendMessage() {
    if (!input.trim()) return;
    try {
      setLoading(true);
      setError("");
      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, message: input, course_code: course || null, task_id: taskId || null })
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setInput("");
      await loadHistory();
    } catch (e:any) {
      setError(e?.message || 'Kunne ikke sende melding');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadHistory(); }, []);

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)", display:"flex", flexDirection:"column", height:"calc(100vh - 160px)" }}>
      {header}
      {error ? <p style={{ color:'#dc2626' }}>{error}</p> : null}
      <div style={{ flex:1, overflowY:"auto", padding:12, background:"#f8fafc", borderRadius:8 }}>
        {(messages || []).map((m, i) => (
          <div key={i} style={{ margin:"8px 0", display:"flex", justifyContent: m.role === 'student' ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: 640, padding:12, borderRadius:12, background: m.role === 'student' ? '#0f5ef7' : '#e2e8f0', color: m.role === 'student' ? '#fff' : '#0f172a' }}>
              {m.content_md}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} style={{ marginTop:12, display:"grid", gridTemplateColumns:"1fr 160px 200px 100px", gap:8 }}>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Skriv en melding…" style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
        <input value={course} onChange={e => setCourse(e.target.value)} placeholder="Emnekode (valgfri)" style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
        <input value={taskId} onChange={e => setTaskId(e.target.value)} placeholder="Oppgave-ID (valgfri)" style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
        <button disabled={loading} type="submit" style={{ padding:"8px 12px", borderRadius:8, background:"#0f5ef7", color:"#fff", border:"none" }}>{loading ? 'Sender…' : 'Send'}</button>
      </form>
    </div>
  );
}


