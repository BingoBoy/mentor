"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Course = { id: string; code: string; name: string };

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("courses").select("id,code,name").order("code");
      if (!error && data) setCourses(data);
      setLoading(false);
    })();
  }, []);

  return (
    <div style={{ background:"#fff", borderRadius:12, padding:24, boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
      <h2>Emner</h2>
      {loading ? <p>Laster…</p> : (
        courses.length === 0 ? <p>Ingen emner ennå.</p> : (
          <ul style={{ paddingLeft: 16 }}>
            {courses.map(c => (
              <li key={c.id} style={{ margin:"8px 0" }}>
                <a href={`/courses/${encodeURIComponent(c.code)}`} style={{ textDecoration:"none", color:"#0f5ef7" }}>
                  <strong>{c.code}</strong> – {c.name}
                </a>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

