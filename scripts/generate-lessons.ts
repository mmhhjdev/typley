import fs from 'node:fs';
import path from 'node:path';
import {
  CHAR_TO_FINGER,
  LessonSchema,
  type FingerId,
  type Lesson,
  type LessonType,
} from '../src/features/lessons/schema';

interface StageTemplate {
  stage: number;
  startId: number;
  endId: number;
  language: 'fa' | 'en' | 'mixed';
  keyGroups: string[][];
  drills: string[];
  titles: string[];
  explanationPrefix: string;
}

const STAGE_TEMPLATES: StageTemplate[] = [
  {
    stage: 2,
    startId: 16,
    endId: 30,
    language: 'fa',
    keyGroups: [
      ['ق', 'ف', 'غ', 'ع'],
      ['ض', 'ص', 'ث', 'ه', 'خ', 'ح'],
      ['ج', 'چ', 'ر', 'ذ', 'د'],
      ['ز', 'ط', 'ظ', 'و', 'ئ'],
    ],
    drills: [
      'قفس فکر غروب علم عید قند فردا غنچه عاقل قلم',
      'صبح صدا ثمر هنر خبر حیاط صحرا ثروت هدف خرم',
      'جشن چشم روز ذهن درس جام چراغ راه دست زمان',
      'زبان طوطی ظرف ورود پاییز زیبا طراوت وطن آینده',
      'هوشمند فردا چراغ علم و دانش در دست پرتلاش ماست',
    ],
    titles: [
      'ردیف بالا: کلیدهای ق و ف',
      'ردیف بالا: کلیدهای غ و ع',
      'تمرین میانی ردیف بالا',
      'ردیف بالا: کلیدهای ص و ث',
      'ردیف بالا: کلیدهای ه و خ',
      'ردیف بالا: ض، ح، ج، چ',
      'مرور کامل ردیف بالا',
      'ردیف پایین: کلیدهای ر و د',
      'ردیف پایین: کلیدهای ز و ذ',
      'ردیف پایین: کلیدهای ط و ظ',
      'ردیف پایین: کلیدهای و و ئ',
      'تمرین ترکیبی ردیف بالا و پایین',
      'بازی آموزشی شکار کلیدهای ردیف پایین',
      'مرور سه ردیف اصلی حروف فارسی',
      'آزمون پایان مرحله ۲: ردیف بالا و پایین',
    ],
    explanationPrefix:
      'پس از زدن هر کلید در ردیف بالا یا پایین، انگشت را بلافاصله به موقعیت پایه در ردیف خانه بازگردانید.',
  },
  {
    stage: 3,
    startId: 31,
    endId: 42,
    language: 'mixed',
    keyGroups: [
      ['1', '2', '3', '4', '5'],
      ['6', '7', '8', '9', '0'],
      ['۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۰'],
    ],
    drills: [
      '12 23 34 45 15 24 35 142 351 204 513',
      '67 78 89 90 60 79 86 970 680 796',
      '10 25 38 49 50 61 72 83 94 100 2026',
      'کد 1405 ساعت 08:30 صفحه 24 شماره 97 و عدد 516',
      'نسخه 2 و شماره 48 در تاریخ 1405 با کد 7390 ثبت شد',
    ],
    titles: [
      'آشنایی با ردیف اعداد: ۱ تا ۵ (دست چپ)',
      'تمرین اعداد ردیف بالایی: ۶ تا ۰ (دست راست)',
      'هماهنگی هر دو دست روی ردیف اعداد',
      'ترکیب اعداد با کلید فاصله و خط تیره',
      'تایپ تاریخ و ساعت‌های روزمره',
      'تمرین کدهای پستی و شماره پیگیری',
      'بازی آموزشی سرعت در تایپ اعداد',
      'مرور اعداد و حروف ردیف خانه',
      'تمرین اعداد در متن‌های فارسی',
      'تمرین ترکیبی قیمت و درصد',
      'مرور سریع اعداد ۰ تا ۹',
      'آزمون پایان مرحله ۳: تسلط بر اعداد',
    ],
    explanationPrefix:
      'برای رسیدن به ردیف اعداد، دست را کمی به بالا بکشید و بدون نگاه کردن به صفحه‌کلید عدد دقیق را بزنید.',
  },
  {
    stage: 4,
    startId: 43,
    endId: 54,
    language: 'fa',
    keyGroups: [
      ['.', '،', '؛', '؟'],
      ['\u200C', '-', '(', ')'],
      ['!', ':', '«', '»'],
    ],
    drills: [
      'سلام، صبح بخیر. حالتان چطور است؟ آیا آماده تمرین هستید؟',
      'می‌نویسم، می‌خوانم، برنامه‌نویسی و کتاب‌ها با نیم‌فاصله زیبا می‌شوند.',
      'توجه: در نگارش دقیق «تایپلی»، علائم (نقطه و ویرگول) بسیار مهم‌اند!',
      'چرا تمرین روزانه مهم است؟ زیرا مهارت، دقت و سرعت را هم‌زمان می‌سازد.',
    ],
    titles: [
      'علائم پایه: نقطه و ویرگول فارسی',
      'علائم پرسش و تعجب در نگارش فارسی',
      'آموزش نیم‌فاصله (ZWNJ) در کلمه‌های ترکیبی',
      'تمرین افعال با پیشوند «می» و نیم‌فاصله',
      'نشانه‌های نقل‌قول «» و پرانتز ()',
      'نقطه‌ویرگول، دونقطه و خط تیره',
      'تمرین جمله کامل با نشانه‌گذاری معیار',
      'بازی آموزشی دقت در نیم‌فاصله',
      'مرور علائم نگارشی در متن خبری',
      'تمرین نگارش رسمی و اداری',
      'مرور جامع علائم و نیم‌فاصله',
      'آزمون پایان مرحله ۴: نشانه‌گذاری فارسی',
    ],
    explanationPrefix:
      'نشانه‌گذاری دقیق و نیم‌فاصله نشانه تسلط واقعی در تایپ حرفه‌ای فارسی است.',
  },
  {
    stage: 5,
    startId: 55,
    endId: 68,
    language: 'fa',
    keyGroups: [
      ['پ', 'ژ', 'آ', 'ئ'],
      ['ش', 'س', 'ی', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ک', 'گ'],
    ],
    drills: [
      'پژوهش آفتاب آرامش پروانه ژاله آیینه پرنده آرزو',
      'پاییز آرام از راه رسید و برگ‌های زرین در کوچه باغ پراکنده شدند.',
      'توسعه فناوری اطلاعات در ایران با تلاش مهندسان جوان شتاب گرفته است.',
      'نوشتن متن‌های بلند فارسی بدون خستگی نیازمند ریتم آرام و تنفس منظم است.',
    ],
    titles: [
      'حروف ویژه فارسی: پ و ژ',
      'کلیدهای Shift و حروف آ، أ، ء',
      'تمرین واژه‌های پرکاربرد ادبی',
      'تایپ جمله‌های خبری با سرعت متعادل',
      'پاراگراف‌نویسی علمی و فناوری',
      'تمرین واژه‌های دارای تشدید و همزه',
      'بازی آموزشی سرعت در واژگان فارسی',
      'تمرین متن‌های روزنامه‌ای کوتاه',
      'تایپ مکالمه و دیالوگ‌های فارسی',
      'تمرین متن‌های طولانی بدون توقف',
      'تثبیت سرعت ۳۰ کلمه در دقیقه فارسی',
      'تمرین دقت ۹۵ درصدی در متون معیار',
      'مرور کامل صفحه‌کلید استاندارد فارسی',
      'آزمون پایان مرحله ۵: تسلط کامل فارسی',
    ],
    explanationPrefix:
      'در کلیدهای ترکیبی با Shift، همواره کلید Shift را با انگشت کوچک دست مقابل نگه دارید.',
  },
  {
    stage: 6,
    startId: 69,
    endId: 82,
    language: 'en',
    keyGroups: [
      ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
    ],
    drills: [
      'sad lad fall ask flask dad all salad fall ask',
      'the quick brown fox jumps over the lazy dog near the quiet river',
      'clean TypeScript functions make frontend apps reliable and easy to test',
      'steady practice each morning builds muscle memory for fluent English typing',
    ],
    titles: [
      'English Home Row: ASDF and JKL;',
      'English Index Stretches: G and H',
      'English Top Row: QWERT and YUIOP',
      'English Bottom Row: ZXCVB and NM',
      'Capital Letters with Left & Right Shift',
      'Common English Words & Bigrams',
      'Educational Game: English Rhythm Sprint',
      'Punctuation in English Sentences',
      'Technical & Programming Vocabulary',
      'Long-Form English Paragraph Flow',
      'Speed Building: 35+ WPM Target',
      'Accuracy Control: 95% Target',
      'Comprehensive English Layout Review',
      'Stage 6 Assessment: English Keyboard Mastery',
    ],
    explanationPrefix:
      'Keep your eyes on the screen and return every finger to A S D F and J K L ; after each stroke.',
  },
  {
    stage: 7,
    startId: 83,
    endId: 94,
    language: 'mixed',
    keyGroups: [
      ['ت', 'ا', 'ی', 'پ', 't', 'y', 'p', 'e'],
      ['ک', 'د', 'ر', 'c', 'o', 'd', 'e'],
    ],
    drills: [
      'در پروژه Typlay کدهای TypeScript و Next.js برای سرعت بالا بهینه شده‌اند.',
      'تایپ دوزبانه به شما کمک می‌کند هنگام نوشتن مستندات فنی و ایمیل‌ها بسیار سریع‌تر عمل کنید.',
      'سرعت بالا بدون دقت پایدار ارزش عملی ندارد؛ ابتدا خطا را به حداقل برسانید.',
      'Focus on smooth transitions between Persian prose and English technical terms like API and SQL.',
    ],
    titles: [
      'تمرین تغییر سریع زبان (Alt+Shift)',
      'تایپ اصطلاحات فنی در متن فارسی',
      'تمرین ریتم ثابت برای عبور از ۴۰ WPM',
      'کاهش خطای انگشتان حلقه و کوچک',
      'تمرین متن‌های ترکیبی برنامه‌نویسی',
      'بازی آموزشی سرعت و کمبوی دوزبانه',
      'تقویت استقامت در متن‌های متوسط',
      'تایپ واژه‌های دشوار و طولانی',
      'اصلاح عادت نگاه کردن به کیبورد',
      'تمرین سرعت ۵۰ کلمه در دقیقه',
      'مرور تکنیک‌های دقت و سرعت',
      'آزمون پایان مرحله ۷: سرعت و دقت پیشرفته',
    ],
    explanationPrefix:
      'در این مرحله سرعت و دقت به‌طور هم‌زمان سنجیده می‌شوند؛ آرامش و ریتم پیوسته کلید موفقیت است.',
  },
  {
    stage: 8,
    startId: 95,
    endId: 100,
    language: 'mixed',
    keyGroups: [
      ['ش', 'س', 'ی', 'ب', 'ا', 'ت', 'ن', 'م', 'ک'],
      ['a', 's', 'd', 'f', 'j', 'k', 'l', 'e', 'i', 'o'],
    ],
    drills: [
      'مهارت تایپ ده‌انگشتی درهای تازه‌ای برای نویسندگی، پژوهش و برنامه‌نویسی حرفه‌ای می‌گشاید.',
      'در آزمون جامع تایپلی، متن کامل را با حفظ آرامش، دقت بالا و استفاده صحیح از نیم‌فاصله بنویسید.',
      'Consistent touch typing turns thoughts into clear words at speed in both Persian and English.',
      'تبریک! شما در آستانه پایان دوره ۱۰۰ درسی تایپلی هستید؛ با تمرکز کامل این آزمون نهایی را به پایان برسانید.',
    ],
    titles: [
      'مرور جامع ۱: کلیدهای فارسی و نیم‌فاصله',
      'مرور جامع ۲: کلیدهای انگلیسی و علائم',
      'شبیه‌ساز آزمون سرعت فارسی',
      'شبیه‌ساز آزمون سرعت انگلیسی',
      'آزمون پیش‌نهایی دوزبانه',
      'آزمون نهایی فارغ‌التحصیلی تایپلی (درس ۱۰۰)',
    ],
    explanationPrefix:
      'مرحله پایانی دوره ۱۰۰ درسی تایپلی. تمام آموخته‌های خود را در دقت، ریتم و جایگاه انگشتان به کار بگیرید.',
  },
];

function buildFingerMap(keys: string[]): Record<string, FingerId> {
  const map: Record<string, FingerId> = {};
  for (const key of keys) {
    map[key] = CHAR_TO_FINGER[key] ?? 'right-index';
  }
  return map;
}

function resolveType(indexInStage: number, stageLength: number): LessonType {
  if (indexInStage === stageLength - 1) return 'assessment';
  if (indexInStage === stageLength - 2) return 'review';
  if (indexInStage === Math.floor(stageLength / 2)) return 'game';
  if (indexInStage % 2 === 1) return 'practice';
  return 'lesson';
}

function main() {
  const rootDir = path.resolve(process.cwd(), 'content', 'lessons');

  for (const tpl of STAGE_TEMPLATES) {
    const stageDir = path.join(rootDir, `stage-${tpl.stage}`);
    fs.mkdirSync(stageDir, { recursive: true });

    const total = tpl.endId - tpl.startId + 1;
    for (let i = 0; i < total; i++) {
      const id = tpl.startId + i;
      const type = resolveType(i, total);
      const isAssessment = type === 'assessment';
      const targetKeys = tpl.keyGroups[i % tpl.keyGroups.length];
      const drillText = tpl.drills[i % tpl.drills.length];
      const title = tpl.titles[i] ?? `درس ${id}`;

      const lesson: Lesson = {
        id,
        stage: tpl.stage,
        type,
        language: tpl.language,
        title,
        explanation: `${tpl.explanationPrefix} (${title})`,
        targetKeys,
        fingerMap: buildFingerMap(targetKeys),
        drillText,
        passThreshold: {
          minAccuracy: Math.min(95, 86 + tpl.stage + (isAssessment ? 2 : 0)),
          minWpm: 12 + tpl.stage * 3 + (isAssessment ? 4 : 0),
        },
        isAssessment,
      };

      const validated = LessonSchema.parse(lesson);
      const filename = `lesson-${String(id).padStart(2, '0')}.json`;
      fs.writeFileSync(
        path.join(stageDir, filename),
        `${JSON.stringify(validated, null, 2)}\n`,
        'utf-8'
      );
    }
  }

  console.log('Generated stages 2-8 (lessons 16-100) successfully.');
}

main();
