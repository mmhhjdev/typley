# تایپلی (Typlay)

پلتفرم دوزبانه (فارسی راست‌به‌چپ پیش‌فرض و انگلیسی چپ‌به‌راست) برای **تست سرعت تایپ**، **آموزش تایپ ده‌انگشتی (۱۰۰ درس)**، **بازی‌های تایپ** و **رقابت زنده**، ساخته‌شده با Next.js App Router (`output: 'export'`) و Supabase.

---

## ۱. راه‌اندازی پروژه Supabase

1. یک پروژه جدید در [Supabase](https://supabase.com) بسازید.
2. از بخش **SQL Editor** فایل `supabase/schema.sql` را اجرا کنید تا جداول، قیدهای `CHECK`، نمای `leaderboard_view`، ایندکس‌ها و قوانین Row Level Security ایجاد شوند.
3. فایل `supabase/seed.sql` را اجرا کنید تا متن‌های تمرینی پایه وارد جدول `texts` شوند.
4. برای بررسی امنیتی RLS، فایل `supabase/tests/rls_security_test.sql` را اجرا کنید.
5. از بخش **Database -> Extensions** افزونه `pg_cron` را فعال کنید و دستور پاک‌سازی ۳۰ روزه `keystroke_events` در انتهای `supabase/schema.sql` را زمان‌بندی کنید.

---

## ۲. تنظیمات احراز هویت (Supabase Auth)

در پنل **Authentication**:

- **URL Configuration**:
  - `Site URL`: دامنه اصلی شما (برای مثال `https://typlay.ir`)
  - `Redirect URLs`: `https://typlay.ir/*` و در محیط تست `http://localhost:3000/*`
- **Email Templates (Magic Link / OTP)**:
  - قالب ایمیل را طوری تنظیم کنید که کد ۶ رقمی را با `{{ .Token }}` نمایش دهد تا کاربر بتواند در صفحه `/verify/` وارد کند.
- **Custom SMTP**:
  - برای جلوگیری از محدودیت ارسال ایمیل پیش‌فرض، SMTP اختصاصی (مانند Resend یا Postmark) را متصل کنید.
- **Bot & Abuse Protection**:
  - **Cloudflare Turnstile** را در تنظیمات Auth فعال کرده و کلید مخفی Turnstile را در Supabase وارد کنید (و `NEXT_PUBLIC_TURNSTILE_SITE_KEY` را در متغیرهای فرانت‌اند قرار دهید).
- **Email & Password Policies**:
  - گزینه **Confirm email** را فعال نگه دارید.
  - حداقل طول رمز عبور را **۱۲ کاراکتر** تنظیم کنید.
  - در صورت پشتیبانی پلن، گزینه **Leaked Password Protection** را فعال نمایید.

---

## ۳. استقرار Edge Functions و Secrets

کلیدهای حساس (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, `RESEND_API_KEY`) هرگز نباید در کد فرانت‌اند قرار بگیرند.

```bash
supabase secrets set \
  ALLOWED_ORIGIN="https://typlay.ir" \
  GEMINI_API_KEY="YOUR_GEMINI_KEY" \
  VAPID_PUBLIC_KEY="YOUR_VAPID_PUBLIC_KEY" \
  VAPID_PRIVATE_KEY="YOUR_VAPID_PRIVATE_KEY" \
  RESEND_API_KEY="YOUR_RESEND_KEY" \
  CRON_SECRET="YOUR_RANDOM_CRON_SECRET"

supabase functions deploy submit-result
supabase functions deploy generate-text
supabase functions deploy send-reminders --no-verify-jwt
```

---

## ۴. فونت‌ها و لوگو

- فایل‌های فونت فارسی و انگلیسی خود را داخل مسیر `public/fonts/` قرار دهید و نام دقیق آن‌ها را در `src/styles/fonts.css` تأیید کنید.
- لوگوی فعلی در `src/components/brand/TyplayLogo.tsx` به‌صورت جایگزین‌شونده طراحی شده است.
- تصویر `public/og.png` را می‌توانید با طرح نهایی شبکه‌های اجتماعی جایگزین کنید.

---

## ۵. استقرار روی GitHub Pages و اتصال دامنه اختصاصی

1. دامنه را در `src/config/site.ts` (یا متغیر `NEXT_PUBLIC_SITE_URL`) تنظیم کنید. هنگام بیلد، فایل‌های `public/CNAME`، `public/robots.txt`، `public/sitemap.xml` و `public/404.html` به‌طور خودکار تولید می‌شوند.
2. در تنظیمات مخزن GitHub (**Settings -> Variables -> Actions**) متغیرهای زیر را تعریف کنید:
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
3. در تنظیمات DNS دامنه:
   - برای دامنه ریشه (`typlay.ir`) رکوردهای `A` به آی‌پی‌های رسمی GitHub Pages:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - و برای زیردامنه (`www`) یک رکورد `CNAME` به `username.github.io` تنظیم کنید.
4. در **Settings -> Pages** مخزن، منبع را روی **GitHub Actions** قرار دهید و گزینه **Enforce HTTPS** را فعال کنید.

### توصیه مهم امنیتی (Cloudflare)

از آنجایی که GitHub Pages امکان تنظیم هدرهای امنیتی سفارشی HTTP را ندارد، اکیداً پیشنهاد می‌شود دامنه را پشت **Cloudflare** قرار دهید و هدرهای زیر را در Transform Rules فعال کنید:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Content-Type-Options: nosniff`
