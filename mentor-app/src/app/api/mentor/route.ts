import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Enkle typer for forespørsel/svar
type ChatRequest = {
  userId?: string; // valgfritt; hvis ikke oppgitt forsøker vi å hente fra header X-User-Id
  message: string;
  course_code?: string | null;
  task_id?: string | null;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || req.headers.get("x-user-id") || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
    if (!userId) return new Response(JSON.stringify({ error: "userId required" }), { status: 400 });
    const courseCode = searchParams.get('course_code');
    const taskId = searchParams.get('task_id');

    const { data, error } = await supabaseAdmin
      .from("mentor_messages")
      .select("id, role, content_md, created_at, task_id")
      .eq("user_id", userId)
      .maybeSingle()
      .order("created_at", { ascending: true });
    if (error) throw error;

    return new Response(JSON.stringify({ messages: data || [] }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequest;
    const userId = body.userId || req.headers.get("x-user-id") || process.env.NEXT_PUBLIC_STUDENT_USER_ID;
    if (!userId) return new Response(JSON.stringify({ error: "userId required" }), { status: 400 });
    if (!body.message) return new Response(JSON.stringify({ error: "message required" }), { status: 400 });

    // 1) Lagre studentens melding
    const { error: insErr } = await supabaseAdmin.from("mentor_messages").insert({
      user_id: userId,
      role: 'student',
      content_md: body.message,
      task_id: body.task_id || null
    });
    if (insErr) throw insErr;

    // 2) Hent siste N meldinger som kontekst (enkel variant)
    const { data: history, error: histErr } = await supabaseAdmin
      .from("mentor_messages")
      .select("role, content_md")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(20);
    if (histErr) throw histErr;

    // 3) Kall OpenAI (server-side). Minimal prompt for nå.
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY mangler");

    const sys = {
      role: "system",
      content: `Du er en hjelpsom studie-mentor. Svar kort, konkret og på norsk.
Kontekst (valgfri): emnekode=${body.course_code || '-'}, task_id=${body.task_id || '-'}.`
    };
    const messages = [sys, ...(history || []).map((m: any) => ({ role: m.role === 'student' ? 'user' : 'assistant', content: m.content_md }))];

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.2,
        max_tokens: 400
      })
    });
    if (!resp.ok) {
      const t = await resp.text();
      throw new Error(`OpenAI error: ${t}`);
    }
    const json = await resp.json();
    const answer = json.choices?.[0]?.message?.content || "Beklager, jeg forstod ikke spørsmålet.";

    // 4) Lagre mentorsvar
    const { error: insAnsErr } = await supabaseAdmin.from("mentor_messages").insert({
      user_id: userId,
      role: 'mentor',
      content_md: answer,
      task_id: body.task_id || null
    });
    if (insAnsErr) throw insAnsErr;

    return new Response(JSON.stringify({ reply: answer }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), { status: 500 });
  }
}


