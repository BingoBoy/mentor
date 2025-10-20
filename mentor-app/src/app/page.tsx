"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function Home() {
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  async function signIn() {
    if (!email) return;
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) alert(error.message);
    else alert("Sjekk e-post for magisk innloggingslenke.");
  }
  async function signOut() { await supabase.auth.signOut(); setUser(null); }

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
      <h2>Velkommen 👋</h2>
      {!user ? (
        <>
          <p>Logg inn med e-post (magic link):</p>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="din@epost.no" style={{ padding: 8, borderRadius: 8, border: "1px solid #e5e7eb", flex: 1 }} />
            <button onClick={signIn} style={{ padding: "8px 12px", borderRadius: 8, background: "#0f5ef7", color: "#fff", border: "none" }}>Send lenke</button>
          </div>
          <p style={{ fontSize: 12, color: "#64748b" }}>For tidlig test kan du sette <code>NEXT_PUBLIC_STUDENT_USER_ID</code> i .env.local.</p>
        </>
      ) : (
        <>
          <p>Innlogget som <b>{user.email}</b></p>
          <button onClick={signOut} style={{ padding: "8px 12px", borderRadius: 8 }}>Logg ut</button>
        </>
      )}
    </div>
  );
}

