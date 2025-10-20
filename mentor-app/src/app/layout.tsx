import type { Metadata } from "next";

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || "Mentor",
  description: "Mentor-app for studier – flere emner"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="no">
      <body style={{ fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif", background: "#f6f9fc", color: "#0f172a" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", padding: 24 }}>
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h1 style={{ fontSize: 20, margin: 0 }}>{process.env.NEXT_PUBLIC_APP_NAME || "Mentor"}</h1>
            <nav style={{ display: "flex", gap: 12 }}>
              <a href="/" style={{ textDecoration: "none" }}>Hjem</a>
              <a href="/today" style={{ textDecoration: "none" }}>I dag</a>
              <a href="/courses" style={{ textDecoration: "none" }}>Emner</a>
              <a href="/flashcards" style={{ textDecoration: "none" }}>Flashcards</a>
              <a href="/progress" style={{ textDecoration: "none" }}>Progresjon</a>
              <a href="/checklist" style={{ textDecoration: "none" }}>Sjekk oppsett</a>
              <a href="/mentor" style={{ textDecoration: "none" }}>Mentor</a>
              <a href="/howto" style={{ textDecoration: "none" }}>How-to</a>
            </nav>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}

