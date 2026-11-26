-- =============================================================================
-- Typlay (تایپلی) Seed Data: Static Practice Texts
-- =============================================================================

insert into public.texts (id, title, body, language, category, difficulty, length_bucket, source_type, owner_id)
values
  (
    'fa-short-1',
    'نظم در تمرین روزانه',
    'تایپ ده‌انگشتی مهارتی است که با تمرین کوتاه اما پیوسته به عادت تبدیل می‌شود. وقتی جای دقیق کلیدها را بشناسید، ذهن شما به‌جای جست‌وجوی حروف روی معنا و جریان جمله‌ها تمرکز می‌کند.',
    'fa',
    'daily',
    'beginner',
    'short',
    'static',
    null
  ),
  (
    'fa-short-2',
    'اهمیت نیم‌فاصله در نگارش',
    'در نوشتار معیار فارسی، استفاده درست از نیم‌فاصله خوانایی متن را دوچندان می‌کند. واژه‌هایی مانند می‌نویسم، کتاب‌ها و برنامه‌نویسی با نیم‌فاصله شکل دقیق‌تری دارند.',
    'fa',
    'literature',
    'beginner',
    'short',
    'static',
    null
  ),
  (
    'fa-medium-1',
    'صبح در کتابخانه شهر',
    'نور ملایم صبح از پنجره‌های بلند کتابخانه روی میزهای چوبی می‌تابید. صدای آرام ورق خوردن کتاب‌ها و ضربه‌های منظم صفحه‌کلید فضایی آرام برای نوشتن ساخته بود. هر جمله با دقت شکل می‌گرفت و واژه‌ها بی‌شتاب اما پیوسته کنار هم می‌نشستند تا فکری تازه را روشن‌تر بیان کنند.',
    'fa',
    'literature',
    'intermediate',
    'medium',
    'static',
    null
  ),
  (
    'fa-medium-2',
    'معماری نرم‌افزارهای مدرن',
    'توسعه نرم‌افزارهای پایدار نیازمند طراحی روشن، آزمایش خودکار و مستندسازی دقیق است. هنگامی که اجزای سیستم مسئولیت مشخصی دارند، نگهداری کد و افزودن ویژگی‌های تازه با اطمینان بیشتری انجام می‌شود و تیم می‌تواند کیفیت محصول را در درازمدت حفظ کند.',
    'fa',
    'technology',
    'intermediate',
    'medium',
    'static',
    null
  ),
  (
    'fa-long-1',
    'سفر به کویر مرکزی ایران',
    'غروب در حاشیه کویر سکوتی عمیق و آرامش‌بخش دارد. آسمان آرام‌آرام از رنگ نارنجی روشن به آبی تیره تغییر می‌کند و ستاره‌های نخستین یکی پس از دیگری پدیدار می‌شوند. باد خنک شبانه از روی تپه‌های شنی می‌گذرد و رد پای مسافران را محو می‌کند. در این فضا، زمان کندتر می‌گذرد و انسان فرصت می‌یابد به صدای طبیعت و افکار درونی خود گوش بسپارد و با انرژی تازه به مسیر زندگی بازگردد.',
    'fa',
    'literature',
    'advanced',
    'long',
    'static',
    null
  ),
  (
    'en-short-1',
    'Focus on Accuracy First',
    'Consistent accuracy builds lasting typing speed. Keep your wrists relaxed, let each finger return to the home row, and allow rhythm to guide every word.',
    'en',
    'daily',
    'beginner',
    'short',
    'static',
    null
  ),
  (
    'en-medium-1',
    'Clean Engineering Habits',
    'Great software is rarely written in a single rush. Engineers read documentation carefully, write small composable functions, and verify edge cases with automated tests. Over time, steady discipline turns complex systems into reliable tools that teams can evolve with confidence.',
    'en',
    'programming',
    'intermediate',
    'medium',
    'static',
    null
  ),
  (
    'en-long-1',
    'The Science of Deep Work',
    'Modern work environments often reward quick replies over deep concentration, yet meaningful breakthroughs still require uninterrupted blocks of attention. Setting clear boundaries around notifications, organizing a calm workspace, and practicing single-tasking allow the mind to connect distant ideas and produce durable creative work.',
    'en',
    'science',
    'advanced',
    'long',
    'static',
    null
  ),
  (
    'mixed-short-1',
    'کار با ابزارهای وب',
    'برای راه‌اندازی پروژه در محیط Next.js می‌توانید از دستور npm run build استفاده کنید و خروجی را روی GitHub Pages منتشر نمایید.',
    'mixed',
    'programming',
    'intermediate',
    'short',
    'static',
    null
  ),
  (
    'mixed-medium-1',
    'طراحی رابط کاربری دوزبانه',
    'در طراحی رابط‌های دوزبانه باید تفاوت جهت RTL و LTR را در نظر گرفت. استفاده از تگ bdi برای واژگان انگلیسی مانند TypeScript و اعداد 2026 کمک می‌کند ترتیب خواندن جمله در متون فارسی کاملاً طبیعی باقی بماند.',
    'mixed',
    'technology',
    'advanced',
    'medium',
    'static',
    null
  ),
  (
    'mixed-long-1',
    'امنیت وب و پایگاه داده',
    'در معماری مدرن وب، احراز هویت با Supabase Auth و فعال‌سازی Row Level Security تضمین می‌کند هر کاربر تنها به داده‌های خود دسترسی داشته باشد. همچنین تنظیم صحیح Content-Security-Policy و بررسی ورودی‌ها با Zod جلوی بسیاری از خطاهای امنیتی را پیش از وقوع می‌گیرد.',
    'mixed',
    'programming',
    'advanced',
    'long',
    'static',
    null
  )
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  language = excluded.language,
  category = excluded.category,
  difficulty = excluded.difficulty,
  length_bucket = excluded.length_bucket;
