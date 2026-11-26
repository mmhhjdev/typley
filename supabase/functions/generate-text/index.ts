import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DAILY_QUOTA = 15;

interface GenerateRequest {
  topic: string;
  language: 'fa' | 'en' | 'mixed';
  length_bucket: 'short' | 'medium' | 'long';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') ?? '';
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = allowedOrigin && origin === allowedOrigin ? origin : allowedOrigin || 'null';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

Deno.serve(async (req: Request) => {
  const cors = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!geminiApiKey) {
      return new Response(JSON.stringify({ error: 'LLM secret not configured' }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid JWT' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const userId = userData.user.id;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const today = new Date().toISOString().split('T')[0];

    const { data: usage } = await adminClient
      .from('ai_usage')
      .select('count')
      .eq('user_id', userId)
      .eq('day', today)
      .maybeSingle();

    const currentCount = usage?.count ?? 0;
    if (currentCount >= DAILY_QUOTA) {
      return new Response(
        JSON.stringify({ error: 'Daily quota reached', remainingQuota: 0 }),
        { status: 429, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json()) as GenerateRequest;
    const topic = String(body.topic ?? '').trim();
    if (topic.length < 2 || topic.length > 500) {
      return new Response(JSON.stringify({ error: 'Invalid topic length' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const wordTarget =
      body.length_bucket === 'short' ? 30 : body.length_bucket === 'medium' ? 60 : 100;

    const prompt = `Generate a clean typing practice passage as strict JSON with keys "title" and "body".
Language: ${body.language === 'fa' ? 'Persian (with proper ZWNJ/half-space)' : body.language === 'en' ? 'English' : 'Persian prose with natural English technical terms'}.
Difficulty: ${body.difficulty}.
Target length: ~${wordTarget} words.
Topic or memorization source: ${topic}
Return ONLY valid JSON: {"title": "...", "body": "..."}`;

    const llmRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!llmRes.ok) {
      return new Response(JSON.stringify({ error: 'Upstream LLM failure' }), {
        status: 502,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const llmJson = await llmRes.json();
    const rawText = llmJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(rawText) as { title?: string; body?: string };

    if (!parsed.title || !parsed.body || typeof parsed.title !== 'string' || typeof parsed.body !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid JSON shape from model' }), {
        status: 502,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    await adminClient.from('ai_usage').upsert(
      { user_id: userId, day: today, count: currentCount + 1 },
      { onConflict: 'user_id,day' }
    );

    return new Response(
      JSON.stringify({
        title: parsed.title.trim(),
        body: parsed.body.trim(),
        remainingQuota: Math.max(0, DAILY_QUOTA - (currentCount + 1)),
      }),
      { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  }
});
