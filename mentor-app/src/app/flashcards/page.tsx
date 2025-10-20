"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Card = {
  card_id: string;
  front_md: string;
  back_md: string;
  tag: string | null;
  module_title: string | null;
  course_code: string | null;
  course_name: string | null;
  next_due_at: string | null;
};

export default function FlashcardsPage() {
  const [course, setCourse] = useState<string>("");
  const [card, setCard] = useState<Card | null>(null);
  const [showBack, setShowBack] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const header = useMemo(() => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 12 }}>
      <h2 style={{ margin:0 }}>Flashcards</h2>
      {!!card?.course_code && <span style={{ fontSize:12, color:"#64748b" }}>{card.course_code} – {card.course_name}</span>}
    </div>
  ), [card]);

  async function fetchNext() {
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
      const { data, error } = await supabase.rpc('get_next_flashcard', {
        p_user: userId,
        p_course_code: course || null
      });
      if (error) throw error;
      setCard(Array.isArray(data) && data[0] ? data[0] as Card : null);
      setShowBack(false);
    } catch (e: any) {
      setError(e?.message || 'Kunne ikke hente neste kort');
    } finally {
      setLoading(false);
    }
  }

  async function sendRating(rating: number) {
    if (!card) return;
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
      const { error } = await supabase.rpc('review_flashcard', {
        p_user: userId,
        p_card_id: card.card_id,
        p_rating: rating
      });
      if (error) throw error;
      await fetchNext();
    } catch (e: any) {
      setError(e?.message || 'Kunne ikke lagre vurdering');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchNext(); }, []);

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
      {header}
      <div style={{ display:"flex", gap:12, alignItems:"center", marginBottom: 12 }}>
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const v = (fd.get("course") as string)||""; setCourse(v); fetchNext(); }}>
          <input name="course" placeholder="Filtrer emnekode (valgfritt)" defaultValue={course} style={{ padding:8, borderRadius:8, border:"1px solid #e5e7eb" }} />
          <button type="submit" style={{ marginLeft:8, padding:"8px 12px", borderRadius:8, background:"#0f5ef7", color:"#fff", border:"none" }}>Sett filter</button>
        </form>
        <button onClick={fetchNext} style={{ padding:"8px 12px", borderRadius:8, background:"#e2e8f0", border:"none" }}>Neste kort</button>
      </div>

      {loading ? <p>Laster…</p> : (
        !card ? <p>Ingen kort er forfall nå. Prøv igjen senere.</p> : (
          <div>
            {error ? <p style={{ color:'#dc2626' }}>{error}</p> : null}
            <div style={{ background:"#f6f9fc", borderRadius:12, padding:24, marginBottom:12 }}>
              {!showBack ? (
                <div>
                  <div style={{ fontSize:12, color:"#64748b", marginBottom:8 }}>Forside</div>
                  <div>{card.front_md}</div>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize:12, color:"#64748b", marginBottom:8 }}>Bakside</div>
                  <div>{card.back_md}</div>
                </div>
              )}
            </div>
            <div style={{ display:"flex", gap:8, marginBottom:12 }}>
              <button onClick={() => setShowBack(!showBack)} style={{ padding:"8px 12px", borderRadius:8, background:"#0f5ef7", color:"#fff", border:"none" }}>{showBack ? "Skjul svar" : "Vis svar"}</button>
            </div>
            <div>
              <div style={{ fontSize:12, color:"#64748b", marginBottom:6 }}>Hvor godt kunne du dette?</div>
              <div style={{ display:"flex", gap:8 }}>
                {[1,2,3,4,5].map(v => (
                  <button key={v} onClick={() => sendRating(v)} style={{ padding:"8px 10px", borderRadius:8, background:"#e5e7eb", border:"none" }}>{v}</button>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}


