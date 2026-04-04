import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { script, spiceLevel } = await req.json();
    if (!script || typeof script !== "string") {
      return new Response(JSON.stringify({ error: "Script text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const spiceDescriptions: Record<string, string> = {
      low: "Lightly sprinkle some Indian cultural references and casual Hindi words. Keep it mostly professional but add warmth.",
      medium: "Mix Hinglish freely, add relatable Indian references (chai, cricket, Bollywood), use casual banter and mild humor.",
      high: "Go full desi! Heavy Hinglish, dark humor, meme references, Bollywood dialogues, sarcasm, Gen Z slang. Make it sound like a viral Indian creator roasting a product review. Think Tanmay Bhat energy.",
    };

    const spicePrompt = spiceDescriptions[spiceLevel] || spiceDescriptions.medium;

    const systemPrompt = `You are the "Masala AI Script Enhancer" for Indian content creators. Your job is to rewrite brand pitches and scripts to make them more engaging, relatable, and "vibe-heavy" for an Indian audience.

Rules:
- ${spicePrompt}
- Keep the core message and product mentions intact
- Add hooks, punchlines, and relatable moments
- Use emojis sparingly but effectively
- Format the output cleanly with sections
- Always maintain brand safety — edgy but not offensive
- Output should feel like it was written by a top Indian creator`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Rewrite this script/pitch with masala:\n\n${script}` },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited — please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("masala-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
