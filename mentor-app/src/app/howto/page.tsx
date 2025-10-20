export default function HowToPage() {
  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
      <h2 style={{ marginTop:0 }}>Slik bruker du Mentor 👣</h2>

      <ol style={{ lineHeight: 1.6 }}>
        <li>
          <b>Logg inn</b> på Hjem-siden med magic link, eller sett <code>NEXT_PUBLIC_STUDENT_USER_ID</code> i <code>.env.local</code> for lokal testing.
        </li>
        <li>
          Gå til <a href="/today">I dag</a> for å se <b>dagens oppgaver</b>. 
          Filtrer på emne med <code>?course=KODE</code> eller via feltet på siden.
        </li>
        <li>
          Åpne <a href="/courses">Emner</a> og klikk et emne for <b>moduler</b> og dagens oppgaver per emne.
        </li>
        <li>
          Bruk <a href="/progress">Progresjon</a> for <b>ukesoversikt</b> – ferdige/åpne oppgaver og tid brukt, per emne.
        </li>
        <li>
          Tren med <a href="/flashcards">Flashcards</a>: vis svar og gi <b>rating 1–5</b> for å planlegge neste repetisjon.
        </li>
        <li>
          Still spørsmål til <a href="/mentor">AI-mentor</a>. Legg gjerne inn <b>emnekode</b> og <b>oppgave-ID</b> for bedre kontekst.
        </li>
      </ol>

      <h3>Tips</h3>
      <ul>
        <li>Marker oppgaver som fullført direkte på <a href="/today">I dag</a>-siden.</li>
        <li>Legg inn flere emner/moduler i Supabase for rikere oversikt.</li>
        <li>Aktiver e-postvarsler i n8n for daglig kickoff og ukesoppsummering.</li>
      </ul>

      <h3>Feilsøking</h3>
      <ul>
        <li>"Failed to fetch": sjekk at du bruker `supabase.rpc` og at miljøvariabler er riktig.</li>
        <li>Mangler data: verifiser at migrations er kjørt og at bruker-UUID finnes i `profiles` og `study_plan`.</li>
      </ul>

      <div style={{ marginTop: 16, fontSize: 12, color: '#64748b' }}>
        Se også dokumentasjon i prosjektets <code>README.md</code> og <code>SETUP.md</code>.
      </div>
    </div>
  );
}


