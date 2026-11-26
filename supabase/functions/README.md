# Typlay Supabase Edge Functions

## 1. Secrets Setup

Set secrets via Supabase CLI (never commit them to the frontend or repository):

```bash
supabase secrets set \
  ALLOWED_ORIGIN="https://typlay.ir" \
  GEMINI_API_KEY="your-gemini-api-key" \
  VAPID_PUBLIC_KEY="your-vapid-public-key" \
  VAPID_PRIVATE_KEY="your-vapid-private-key" \
  RESEND_API_KEY="your-resend-api-key" \
  CRON_SECRET="your-random-cron-bearer-secret"
```

## 2. Deployment

```bash
supabase functions deploy submit-result
supabase functions deploy generate-text
supabase functions deploy send-reminders --no-verify-jwt
```

## 3. Scheduled Reminders (`send-reminders`)

Configure a Supabase Cron schedule (or external cron calling the function URL with `Authorization: Bearer <CRON_SECRET>`):
- Schedule: `*/15 * * * *` (every 15 minutes)
- Endpoint: `https://<project-ref>.supabase.co/functions/v1/send-reminders`
