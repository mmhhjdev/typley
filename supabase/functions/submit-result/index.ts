import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface KeystrokeEventPayload {
  offset_ms: number;
  key: string;
  index: number;
  is_correct: boolean;
}

interface SubmitPayload {
  client_id: string;
  text_id: string | null;
  target_text: string;
  language: 'fa' | 'en' | 'mixed';
  length_bucket: 'short' | 'medium' | 'long';
  elapsed_ms: number;
  events: KeystrokeEventPayload[];
}

function getCorsHeaders(req: Request): Record<string, string> {
  const allowed = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = allowed === '*' || origin === allowed ? origin || allowed : allowed;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function calculateStars(accuracy: number, netWpm: number): number {
  const A = Math.min(100, Math.max(0, accuracy));
  const S = Math.min(Math.max(0, netWpm) / 60, 1) * 100;
  const C = 0.65 * A + 0.35 * S;
  let stars = C >= 90 ? 5 : C >= 78 ? 4 : C >= 65 ? 3 : C >= 50 ? 2 : 1;
  if (A < 70 && stars > 2) stars = 2;
  else if (A < 85 && stars > 3) stars = 3;
  return Math.max(1, stars);
}

function isSuspiciouslyUniform(events: KeystrokeEventPayload[]): boolean {
  if (events.length < 15) return false;
  const deltas: number[] = [];
  for (let i = 1; i < events.length; i++) {
    const d = events[i].offset_ms - events[i - 1].offset_ms;
    if (d >= 0) deltas.push(d);
  }
  if (deltas.length < 10) return false;
  const mean = deltas.reduce((acc, v) => acc + v, 0) / deltas.length;
  const variance = deltas.reduce((acc, v) => acc + (v - mean) ** 2, 0) / deltas.length;
  const stdDev = Math.sqrt(variance);
  // Human keystroke intervals naturally vary; < 2ms stdDev over 15+ strokes indicates scripted automation
  return stdDev < 2;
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

    // Rate-limit: max 20 submissions in last 5 minutes per user
    const fiveMinAgo = new Date(Date.now() - 5 * 60_000).toISOString();
    const { count: recentCount } = await adminClient
      .from('test_results')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', fiveMinAgo);

    if ((recentCount ?? 0) >= 20) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as SubmitPayload;
    if (!body?.client_id || !Array.isArray(body.events) || body.events.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Validate monotonic offsets and recompute metrics exclusively from timeline
    const events = body.events;
    for (let i = 1; i < events.length; i++) {
      if (events[i].offset_ms < events[i - 1].offset_ms) {
        return new Response(JSON.stringify({ error: 'Non-monotonic keystroke timeline' }), {
          status: 400,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
    }

    if (isSuspiciouslyUniform(events)) {
      return new Response(JSON.stringify({ error: 'Rejected uniform timing pattern' }), {
        status: 422,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const nonBackspace = events.filter((e) => e.key !== 'Backspace');
    const typedChars = nonBackspace.length;
    const correctChars = nonBackspace.filter((e) => e.is_correct).length;
    const errors = nonBackspace.filter((e) => !e.is_correct).length;

    const wrongIndices = new Set(nonBackspace.filter((e) => !e.is_correct).map((e) => e.index));
    const fixedIndices = new Set(
      nonBackspace.filter((e) => e.is_correct && wrongIndices.has(e.index)).map((e) => e.index)
    );
    const correctedErrors = fixedIndices.size;
    const missedChars = Math.max(0, (body.target_text?.length ?? typedChars) - typedChars);

    const lastOffset = events[events.length - 1]?.offset_ms ?? body.elapsed_ms;
    const elapsedMs = Math.max(500, Math.min(body.elapsed_ms, lastOffset + 2000));
    const minutes = elapsedMs / 60_000;

    const netWpm = Math.round((correctChars / 5) / minutes);
    const grossWpm = Math.round((typedChars / 5) / minutes);

    // Reject impossible sustained speeds (> 300 WPM)
    if (netWpm > 300 || grossWpm > 350) {
      return new Response(JSON.stringify({ error: 'Impossible typing speed rejected' }), {
        status: 422,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const accuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 1000) / 10 : 0;
    const stars = calculateStars(accuracy, netWpm);

    // Build 5s buckets
    const bucketMs = 5000;
    const bucketCount = Math.max(1, Math.ceil(elapsedMs / bucketMs));
    const wpmSeries = [];
    for (let i = 0; i < bucketCount; i++) {
      const endMs = Math.min((i + 1) * bucketMs, elapsedMs);
      const upTo = nonBackspace.filter((e) => e.offset_ms <= endMs);
      const c = upTo.filter((e) => e.is_correct).length;
      const m = endMs / 60_000;
      const sec = Math.round(endMs / 1000);
      wpmSeries.push({
        second: sec,
        label: `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`,
        netWpm: m > 0 ? Math.round((c / 5) / m) : 0,
        grossWpm: m > 0 ? Math.round((upTo.length / 5) / m) : 0,
        accuracy: upTo.length > 0 ? Math.round((c / upTo.length) * 100) : 100,
      });
    }

    const { data: inserted, error: insertErr } = await adminClient
      .from('test_results')
      .upsert(
        {
          client_id: body.client_id,
          user_id: userId,
          text_id: body.text_id,
          language: body.language,
          length_bucket: body.length_bucket,
          net_wpm: netWpm,
          gross_wpm: grossWpm,
          accuracy,
          errors,
          corrected_errors: correctedErrors,
          missed_chars: missedChars,
          elapsed_ms: elapsedMs,
          stars,
          wpm_series: wpmSeries,
        },
        { onConflict: 'client_id', ignoreDuplicates: true }
      )
      .select()
      .maybeSingle();

    if (insertErr) {
      return new Response(JSON.stringify({ error: insertErr.message }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    if (inserted?.id) {
      const eventRows = events.slice(0, 5000).map((ev) => ({
        test_id: inserted.id,
        offset_ms: Math.max(0, Math.round(ev.offset_ms)),
        key: String(ev.key).slice(0, 16),
        index: Math.max(0, Math.round(ev.index)),
        is_correct: Boolean(ev.is_correct),
      }));
      await adminClient.from('keystroke_events').insert(eventRows);
    }

    return new Response(JSON.stringify({ result: inserted }), {
      status: 200,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  }
});
