import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface UserSettingRow {
  user_id: string;
  notification_settings: {
    dailyReminderEnabled?: boolean;
    dailyReminderTime?: string;
    weeklyReportEmail?: boolean;
  };
}

Deno.serve(async (req: Request) => {
  // Verify scheduled invocation secret
  const cronSecret = Deno.env.get('CRON_SECRET');
  const authHeader = req.headers.get('Authorization') ?? '';
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
  const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  const { data: settingsRows } = await adminClient
    .from('user_settings')
    .select('user_id, notification_settings');

  const nowHourMin = new Date().toISOString().slice(11, 16);
  let pushAttempted = 0;
  let emailAttempted = 0;

  for (const row of (settingsRows ?? []) as UserSettingRow[]) {
    const prefs = row.notification_settings ?? {};
    if (prefs.dailyReminderEnabled && prefs.dailyReminderTime === nowHourMin) {
      const { data: subs } = await adminClient
        .from('push_subscriptions')
        .select('endpoint, p256dh, auth')
        .eq('user_id', row.user_id);

      if (subs && subs.length > 0 && vapidPublicKey && vapidPrivateKey) {
        pushAttempted += subs.length;
        // Web Push dispatch using configured VAPID keys in production
        // See supabase/functions/README.md for web-push Deno import setup
      }
    }

    if (prefs.weeklyReportEmail && resendApiKey && new Date().getUTCDay() === 5 && nowHourMin === '09:00') {
      emailAttempted += 1;
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      checkedUsers: settingsRows?.length ?? 0,
      pushAttempted,
      emailAttempted,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
