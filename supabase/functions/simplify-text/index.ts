import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { text, level = "simple" } = await req.json();
    if (!text || typeof text !== "string") {
      return new Response(JSON.stringify({ error: "text is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const audienceMap: Record<string, string> = {
      child: "a 10-year-old child",
      simple: "a general audience with no background knowledge",
      eli5: "a 5-year-old (ELI5)",
    };
    const audience = audienceMap[level] ?? audienceMap.simple;

    const system = `You are a text simplification expert. Rewrite the user's text so ${audience} can easily understand it.
Rules:
- Keep ALL the original meaning. Do not omit important facts.
- Use short sentences and everyday words.
- Replace jargon with plain language; if a technical term must stay, explain it briefly in parentheses.
- Preserve structure (paragraphs, lists) when present.

Then provide a structured analysis. Respond ONLY with valid JSON in exactly this shape (no markdown, no commentary):
{
  "simplified": "the rewritten plain-language version",
  "summary": "a 1-2 sentence TL;DR",
  "keyPoints": ["bullet 1", "bullet 2", "..."],
  "difficultWords": [{"word": "term", "meaning": "plain explanation"}],
  "stats": {"originalWords": 0, "simplifiedWords": 0, "readingLevel": "Easy | Medium | Hard"}
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429) return new Response(JSON.stringify({ error: "Rate limit reached, please try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (res.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings → Workspace → Usage." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (!res.ok) {
      const t = await res.text();
      console.error("simplify gateway error", res.status, t);
      return new Response(JSON.stringify({ error: "Simplify failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content?.trim() ?? "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch {
      // attempt to extract JSON block
      const m = raw.match(/\{[\s\S]*\}/);
      if (m) { try { parsed = JSON.parse(m[0]); } catch { parsed = { simplified: raw }; } }
      else parsed = { simplified: raw };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("simplify error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
