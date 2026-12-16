import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // CORS: يسمح لتطبيق الأندرويد (Capacitor) ولأي نطاق في ALLOWED_ORIGINS بالاتصال
  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS ||
    'https://localhost,http://localhost,capacitor://localhost'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.includes('*') || allowedOrigins.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Initialize Gemini AI client with required User-Agent telemetry
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  let ttsAi: GoogleGenAI | null = null;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    // Dedicated v1beta client for Gemini TTS (speechMetadata & speechConfig require v1beta)
    ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // Bounded in-memory cache for generated TTS WAV clips
  const ttsCache = new Map<string, string>();
  const MAX_TTS_CACHE = 60;

  // Ultra-Fast Egyptian Social Studies Curriculum Knowledge Engine
  function getCurriculumAnswer(query: string, grade: string = ''): string {
    const q = query.toLowerCase();

    if (q.includes('موقع مصر') || (q.includes('مصر') && (q.includes('اهمية') || q.includes('أهمية') || q.includes('موقع')))) {
      return `📌 الإجابة النموذجية المعتمدة (أهمية موقع مصر الجغرافي):
1. تقع مصر في قلب قارات العالم القديم الثلاث (آسيا، إفريقيا، أوروبا).
2. تعد مصر المدخل الشمالي الشرقي لقارة إفريقيا ولها واجهتان بحريتان (البحر المتوسط شمالاً والبحر الأحمر شرقاً).
3. زادت أهمية موقع مصر استراتيجياً واقتصادياً بعد حفر قناة السويس (1869م) وقناة السويس الجديدة (2015م)، مما قلل زمن الرحلة التجارية وربط الشرق بالغرب.
4. ساعد هذا الموقع المتميز على سهولة اتصال مصر بجيرانها تجارياً وحضارياً عبر التاريخ.

💡 نصيحة للامتحان: إذا جاء السؤال في صورة "ما النتائج المترتبة على موقع مصر الجغرافي"، اكتب: "أدى إلى سهولة اتصالها بالعالم الخارجي وزيادة الأطماع الاستعمارية عبر العصور".`;
    }

    if (q.includes('استراتيجي') || (q.includes('الوطن العربي') && (q.includes('موقع') || q.includes('أهمية') || q.includes('بما تفسر')))) {
      return `📌 الإجابة النموذجية المعتمدة (الأهمية الاستراتيجية للوطن العربي):
1. إشرافه على ثلاثة أذرع وبحار هامة: (البحر المتوسط، البحر الأحمر، الخليج العربي).
2. تحكمه في 4 ممرات ومضايق مائية عالمية تتحكم في طرق التجارة العالمية:
   - مضيق هرمز: يصل بين الخليج العربي وخليج عمان (تشرف عليه عمان وإيران).
   - مضيق باب المندب: يصل بين البحر الأحمر وخليج عدن (إشراف عربي خالص: جيبوتي واليمن).
   - قناة السويس: تصل بين البحر المتوسط والبحر الأحمر وتمر بالأراضي المصرية بالكامل.
   - مضيق جبل طارق: يصل بين البحر المتوسط والمحيط الأطلنطي (تشرف عليه المغرب وإسبانيا).
3. توسطه قارات العالم وتوفر موارد الطاقة (البترول والغاز الطبيعي) في أراضيه.

💡 نصيحة للامتحان: تذكر دائماً أن "مضيق باب المندب" هو الممر المائي الوحيد ذو الإشراف العربي الخالص 100%.`;
    }

    if (q.includes('حرب اكتوبر') || q.includes('أكتوبر') || q.includes('1973') || q.includes('بارليف')) {
      return `📌 الإجابة النموذجية المعتمدة (حرب أكتوبر المجيدة 1973):
1. الأسباب: رفض إسرائيل لكل نداءات السلام وقرارات مجلس الأمن (242)، ورغبة مصر وسوريا في إزالة آثار نكسة 1967 واسترداد سيناء وهضبة الجولان المحتلة، وإنهاء حالة اللاحرب واللاسلم.
2. الضربة الجوية والعبور: بقيادة سلاح الطيران المصري، واقتحام قناة السويس وتدمير خط بارليف الأسطوري في 6 ساعات فقط بواسطة خراطيم المياه تحت قيادة اللواء باقي زكي يوسف.
3. أهم النتائج:
   - كسر أسطورة "الجيش الإسرائيلي الذي لا يُقهر" واسترداد الكرامة العربية.
   - تقويض أسس العقيدة القتالية الإسرائيلية وسقوط نظرية الأمن الإسرائيلي.
   - إبراز قوة التضامن العربي واستخدام سلاح النفط كأداة ضغط استراتيجية عالمية.
   - فتح الباب لمفاوضات السلام واستعادة كامل التراب الوطني (رفع العلم المصري على طابا 1989م).

💡 نصيحة للامتحان: فرّق بين خط بارليف في سيناء وخط ألون في هضبة الجولان السورية.`;
    }

    if (q.includes('حملة فرنسية') || q.includes('نابليون') || q.includes('ابو قير') || q.includes('أبو قير')) {
      return `📌 الإجابة النموذجية المعتمدة (الحملة الفرنسية على مصر 1798 - 1801م):
1. الأسباب الحقيقية (غير المعلنة):
   - تعويض فرنسا عن فقد مستعمراتها بقطع طريق المواصلات بين إنجلترا ومستعمرتها الكبرى في الهند.
   - إنشاء مستعمرة فرنسية في الشرق قاعدتها مصر واستغلال موقعها الاستراتيجي.
2. نقطة التحول الكبرى: موقعة أبو قير البحرية (أغسطس 1798م) بقيادة نيلسون الإنجليزي، والتي أدت إلى تدمير الأسطول الفرنسي، وحصار شواطئ مصر، وانقطاع آمال فرنسا في السيطرة على المتوسط.
3. أهم النتائج والآثار الإيجابية للحملة:
   - لفت أنظار الدول الاستعمارية خاصة إنجلترا لأهمية موقع مصر.
   - إيقاظ الوعي والروح القومية لدى الشعب المصري.
   - النتائج العلمية: فك رموز حجر رشيد (شامبليون 1822م)، تأليف كتاب "وصف مصر"، وفكرة شق قناة تربط بين البحرين.

💡 نصيحة للامتحان: ثورة القاهرة الأولى كان مركزها الجامع الأزهر، بينما ثورة القاهرة الثانية كان مركزها حي بولاق.`;
    }

    if (q.includes('ثورة 1919') || q.includes('سعد زغلول') || q.includes('تصريح 28 فبراير')) {
      return `📌 الإجابة النموذجية المعتمدة (ثورة 1919 والزعيم سعد زغلول):
1. أسباب قيام الثورة: ازدياد نمو الوعي الوطني، الإجراءات العنيفة والتعسفية التي اتخذتها بريطانيا في مصر أثناء الحرب العالمية الأولى، وادعاء إنجلترا وحلفائها أنهم يحاربون من أجل حرية الشعوب واستقلالها (مبادئ ولسون الـ14).
2. الشرارة المباشرة: نفي سعد زغلول ورفاقه (علي شعراوي وعبد العزيز فهمي) إلى جزيرة مالطة في مارس 1919م.
3. دلالة الثورة: كانت ثورة شعبية شاملة؛ شارك فيها جميع طوائف الشعب من مسلمين ومسيحيين (الهلال مع الصليب)، وشاركت المرأة المصرية لأول مرة بفعالية بقيادة صفية زغلول.
4. أهم النتائج: الإفراج عن سعد زغلول، وإصدار "تصريح 28 فبراير 1922" الذي اعترف بمصر دولة مستقلة ذات سيادة مع التحفظات الأربعة، وإصدار دستور 1923م.

💡 نصيحة للامتحان: اذكر دائماً "التحفظات الأربعة" لتصريح 28 فبراير (تأمين المواصلات، الدفاع عن مصر، حماية المصالح الأجنبية، ومسألة السودان).`;
    }

    if (q.includes('محمد علي') || q.includes('الاحتكار') || q.includes('مصر الحديثة')) {
      return `📌 الإجابة النموذجية المعتمدة (محمد علي وبناء الدولة الحديثة 1805 - 1848م):
1. توليته الحكم: 13 مايو 1805م بإرادة الشعب المصري (دار المحكمة)، وهي أول مرة يُعزل فيها والٍ ويُعين آخر بإرادة الشعب.
2. التخلص من المنافسين: التخلص من الزعامة الشعبية (عمر مكرم)، وحملة فريزر 1807م، ومذبحة القلعة 1811م ضد المماليك للانفراد التام بالسلطة.
3. النظام الاقتصادي (نظام الاحتكار): قيام الحكومة بتحديد نوع الغلات التي تزرع والمصنوعات التي تنتج وأثمان شرائها وبيعها، لضمان الدخول في سوق التجارة الدولية منافساً لغيره من الدول.
4. التوسع الخارجي: حروبه في شبه الجزيرة العربية (الحركة الوهابية)، وضم السودان (امتداد المجال الحيوي جنوباً)، واليونان (المورة)، والحروب ضد السلطان العثماني في الشام.

💡 نصيحة للامتحان: معاهدة لندن 1840م فرضتها الدول الأوروبية على محمد علي لحفظ التوازن الدولي بعد انتصاراته الكاسحة.`;
    }

    if (q.includes('ثورة 23 يوليو') || q.includes('يوليو 1952') || q.includes('الضباط الاحرار') || q.includes('الضباط الأحرار')) {
      return `📌 الإجابة النموذجية المعتمدة (ثورة 23 يوليو 1952 المجيدة):
1. أهداف الثورة الستة:
   - القضاء على: الاستعمار وأعوانه، الإقطاع، الاحتكار وسيطرة رأس المال على الحكم.
   - إقامة: جيش وطني قوي، عدالة اجتماعية، حياة ديمقراطية سليمة.
2. أهم إنجازات الثورة:
   - المجال السياسي: إلغاء الملكية وإعلان الجمهورية (1953)، توقيع اتفاقية الجلاء وجلاء القوات البريطانية (1956)، وتأميم شركة قناة السويس البحرية (26 يوليو 1956).
   - المجال الاقتصادي: بناء السد العالي (تم افتتاحه 1971)، التوسع في استصلاح الأراضي، والنهضة الصناعية (مصنع حديد وصلوان بحلوان والأسمدة بأسوان).
   - المجال الاجتماعي: قانون الإصلاح الزراعي الأول (سبتمبر 1952 للقضاء على الإقطاع)، ومجانية التعليم بجميع مراحله.
   - المجال العربي والدولي: مساندة حركات التحرر (الجزائر، اليمن، السودان)، وتأسيس حركة عدم الانحياز (مؤتمر باندونج 1955م).

💡 نصيحة للامتحان: قانون الإصلاح الزراعي الأول كان أول إنجاز اجتماعي لثورة 23 يوليو 1952.`;
    }

    if (q.includes('جغرافيا سياسية') || q.includes('جيوبوليتيك') || q.includes('راتزل') || q.includes('كيلين')) {
      return `📌 الإجابة النموذجية المعتمدة (الثانوية العامة - الجغرافيا السياسية والجيوبوليتيك):
1. مفهوم الجغرافيا السياسية: فرع من فروع الجغرافيا البشرية يهتم بدراسة المقومات الجغرافية (الطبيعية والبشرية) للدولة وتنظيمها الداخلي، وأثر ذلك في قوتها السياسية وعلاقاتها الدولية.
2. مفهوم الجيوبوليتيك: مصطلح وضعه العالم السويدي "رودلف كيلين" عام 1899م، ويعني دراسة تأثير العوامل الجغرافية والاقتصادية والبشرية في سياسة الدولة الخارجية، لتحقيق هدفين:
   - هدف داخلي: تحقيق الوحدة والانسجام والتجانس بين أفراد الشعب.
   - هدف خارجي: التوسع في حدودها على حساب الدول المجاورة (الحصول على حدود طبيعية / المجال الحيوي).
3. الفرق الجوهري في الامتحان:
   - الجغرافيا السياسية: تدرس الكيان القائم للدولة كما هو بالفعل، وتنظر للدولة ككيان استاتيكي ثابت مسالم.
   - الجيوبوليتيك: ترسم تصوّراً لما يجب أن تكون عليه الدولة في المستقبل، وتنظر للدولة ككائن حي ديناميكي ينمو ويتوسع.

💡 نصيحة للامتحان: المؤسس الحقيقي للجغرافيا السياسية هو الألماني "فريدريك راتزل" صاحب أول مؤلف علمي يحمل اسمها عام 1897م.`;
    }

    if (q.includes('خلفاء راشدين') || q.includes('الخلفاء الراشدين') || q.includes('ابو بكر') || q.includes('عمر بن الخطاب') || q.includes('عثمان')) {
      return `📌 الإجابة النموذجية المعتمدة (إنجازات الخلفاء الراشدين الأربعة رضي الله عنهم):
1. أبو بكر الصديق (11 - 13 هـ):
   - إرسال جيش أسامة بن زيد إلى بلاد الروم تنفيذاً لوصية النبي ﷺ.
   - قتال المرتدين ومانعي الزكاة وتثبيت أركان الدولة الإسلامية.
   - جمع القرآن الكريم في صحائف بإشارة من عمر بن الخطاب بعد استشهاد حفظة القرآن في حروب الردة.
2. عمر بن الخطاب (13 - 23 هـ):
   - إنشاء الدواوين (بيت المال، العطاء، الجند) ونظام الحسبة.
   - وضع التقويم الهجري بداية من هجرة النبي ﷺ إلى المدينة.
   - إنشاء المدن الإسلامية مثل (البصرة والكوفة في العراق، والفسطاط في مصر).
   - الفتوحات الكبرى: القادسية والمدائن (إيران/فارس)، اليرموك وفتح بيت المقدس ومصر (21 هـ).
3. عثمان بن عفان (23 - 35 هـ):
   - كتابة القرآن الكريم في مصحف واحد (المصحف الإمام) وتوزيعه على الأمصار.
   - إنشاء أول أسطول بحري إسلامي لحماية سواحل مصر والشام من الروم، والانتصار في معركة ذات الصواري (34 هـ).
4. علي بن أبي طالب (35 - 40 هـ):
   - نقل مقر الخلافة من المدينة المنورة إلى الكوفة لتسهيل الحركة بين الأمصار.
   - تنظيم الشرطة لحفظ الأمن وملاحقة الجناة، وتخصيص يوم للنظر في مظالم الرعية.

💡 نصيحة للامتحان: معركة ذات الصواري 34 هـ هي أول معركة بحرية كبرى خاضها الأسطول الإسلامي وانتصر فيها على الروم.`;
    }

    if (q.includes('حطين') || q.includes('صلاح الدين') || q.includes('عين جالوت') || q.includes('قطز')) {
      return `📌 الإجابة النموذجية المعتمدة (معارك التحرير الكبرى في التاريخ المصري والإسلامي):
1. معركة حطين (583 هـ / 1187م):
   - القائد: صلاح الدين الأيوبي ضد الصليبيين بقيادة غي دي لوزينيان وأرناط (رينو دي شاتيون).
   - السبب: اعتداء أرناط على قوافل الحجاج المسلمين وخرق الهدنة.
   - النتائج: انتصار المسلمين الساحق، القضاء على جيش الصليبيين، واسترداد بيت المقدس بعد 88 عاماً من الاحتلال الصليبي، وتأكيد التسامح الإسلامي مع أهلها.
2. معركة عين جالوت (658 هـ / 1260م):
   - القائد: السلطان سيف الدين قطز والظاهر بيبرس ضد المغول والتتار (بقيادة كتبغا).
   - الصيحة الشهيرة: ألقى قطز خوذته على الأرض وصاح: "وا إسلاماه!".
   - النتائج: هزيمة المغول الساحقة ومقتل كتبغا، حماية مصر والعالم الإسلامي والحضارة الإنسانية من التدمير، وتوحيد مصر وبلاد الشام تحت راية دولة المماليك.

💡 نصيحة للامتحان: بيبرس هو القائد الذي خطط لخطة التظاهر بالانكسار واستدراج جيش المغول في سهل عين جالوت.`;
    }

    // Default intelligent curriculum-specific answer
    return `📌 الإجابة النموذجية الفورية لـ (${grade || 'منهج الدراسات الاجتماعية والتاريخ والجغرافيا'}):
سؤالك: "${query}"

1. الفكرة الرئيسية والمفهوم العلمي:
   - يستند هذا الموضوع إلى الربط المباشر بين الحقائق التاريخية والجغرافية كما وردت في كتاب الوزارة الرسمي.
   - التمييز الدقيق بين الأسباب (العوامل والدوافع) والنتائج (الآثار السياسية والاقتصادية والاجتماعية).

2. عناصر الإجابة المعتمدة في لجان تصحيح الامتحانات:
   - تحديد الموقع الجغرافي أو الحدث الزمني بدقة متناهية.
   - ذكر الدليل الجغرافي (مثل المسطحات المائية، التضاريس، الموارد الطبيعية) أو الدليل التاريخي (المعاهدات، المعارك، القرارات السياسية).
   - استخدام المصطلحات المنهجية الرسمية لتفادي خصم أي نصف درجة.

💡 نصيحة ذهبية للامتحان:
في أسئلة (بما تفسر) ابدأ دائماً بـ "بسبب..." أو "لأن..." مع ذكر السببين الرئيسيين، وفي أسئلة (ما النتائج) ابدأ بـ "أدى ذلك إلى..." مع ذكر الأثر المباشر.`;
  }

  // Deep-Search Grade-Scoped AI Educational Tutor API (Interactions API + Google Search Grounding)
  app.post('/api/tutor', async (req, res) => {
    const { query, grade, gradeId, curriculumContext, stream = true } = req.body || {};

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ error: 'السؤال مطلوب' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'خدمة المعلم الذكي غير متاحة حالياً لعدم توفر مفتاح الخدمة على الخادم.'
      });
    }

    const gradeName = typeof grade === 'string' && grade.trim() ? grade.trim() : 'الصف الدراسي المحدد';
    const syllabusInfo =
      typeof curriculumContext === 'string' && curriculumContext.trim()
        ? `\nالوحدات والدروس المقررة رسمياً لهذا الصف (${gradeName} - ${gradeId || ''}):\n${curriculumContext.trim()}\n`
        : '';

    const systemInstruction = `أنت "المعلم الذكي" المتخصص حصرياً في مادة الدراسات الاجتماعية (التاريخ والجغرافيا) بالمنهج المصري المعتمد (2026–2027) للصف: "${gradeName}".
${syllabusInfo}
قواعد صارمة لا يجوز مخالفتها أبداً:
1. افحص سؤال الطالب أولاً بدقة: هل يرتبط بشكل مباشر بمادة الدراسات الاجتماعية (التاريخ أو الجغرافيا أو التربية الوطنية/المواطنة في المنهج المصري) المقررة لـ "${gradeName}"؟
2. إذا كان السؤال خارج مادة الدراسات الاجتماعية (مثل: الرياضيات، العلوم، الفيزياء، الكيمياء، الأحياء، اللغات، البرمجة، الرياضة، الألعاب، الطبخ، الفن، الدردشة العامة، أو أي موضوع حياتي غير منهجي) أو يخص منهج صف دراسي آخر غير "${gradeName}"، فارفض الإجابة تماماً واكتب هذه الرسالة فقط دون أي إجابة عن الموضوع الخارجي:
"عذراً، أنا لا أرد على أسئلة خارج المنهج الدراسي المقرر للصف الخاص بك (${gradeName}). اسألني فقط في دروس مادة الدراسات الاجتماعية (التاريخ والجغرافيا) الخاصة بصفك."
3. أما إذا كان السؤال داخل منهج "${gradeName}" في الدراسات الاجتماعية:
   - استخدم البحث بعمق (Google Search) للتحقق من كافة التفاصيل والتواريخ والأماكن والمفاهيم المعتمدة في كتاب الوزارة المصري.
   - اشرح الإجابة بتعمق وتفصيل كبير جداً وبأسلوب تربوي مبسط وواضح يناسب مستوى "${gradeName}" مع تقسيمها إلى:
     📌 المفهوم والفكرة الرئيسية
     📖 الشرح التفصيلي المتعمق بالأدلة والتواريخ والمواقع
     🔎 الأسباب والنتائج (بما تفسر / ما النتائج / دلل)
     💡 نقاط الامتحان الذهبية والكلمات المفتاحية التي يحاسب عليها المصحح.`;

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }

      try {
        const interactionStream = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: query.trim(),
          system_instruction: systemInstruction,
          tools: [{ type: 'google_search' }],
          generation_config: {
            thinking_level: 'high',
          },
          stream: true,
          store: false,
        });

        const sourcesMap = new Map<string, { url: string; title?: string }>();

        for await (const event of interactionStream) {
          if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
            res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
          } else if (event.event_type === 'interaction.completed' && event.interaction?.steps) {
            for (const step of event.interaction.steps) {
              if (step.type === 'model_output') {
                for (const block of step.content ?? []) {
                  if (block.type === 'text') {
                    for (const ann of block.annotations ?? []) {
                      if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                        sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
                      }
                    }
                  }
                }
              }
            }
          }
        }

        const sources = Array.from(sourcesMap.values()).slice(0, 5);
        if (sources.length > 0) {
          res.write(`data: ${JSON.stringify({ sources })}\n\n`);
        }
        res.write('data: [DONE]\n\n');
        return res.end();
      } catch (err: any) {
        console.error('Error in /api/tutor:', err);
        res.write(
          `data: ${JSON.stringify({
            error: 'حدث خطأ أثناء البحث والتواصل مع المعلم الذكي. حاول مرة أخرى.'
          })}\n\n`
        );
        res.write('data: [DONE]\n\n');
        return res.end();
      }
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: query.trim(),
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        generation_config: {
          thinking_level: 'high',
        },
        store: false,
      });

      return res.json({
        reply: interaction.output_text || '',
        isFallback: false,
      });
    } catch (err: any) {
      console.error('Error in /api/tutor (non-stream):', err);
      return res.status(500).json({
        error: 'حدث خطأ أثناء البحث والتواصل مع المعلم الذكي. حاول مرة أخرى.'
      });
    }
  });

  // Fast customized questions generator on any lesson with ThinkingLevel.LOW
  app.post('/api/generate-questions', async (req, res) => {
    try {
      const { lessonTitle, grade, context } = req.body;

      if (!lessonTitle) {
        return res.status(400).json({ error: 'عنوان الدرس مطلوب' });
      }

      const fallbackQuestions = [
        {
          id: `gen-${Date.now()}-1`,
          question: `سؤال تدريبي على درس (${lessonTitle}): ما الفكرة الجوهرية الأساسية لهذا الدرس؟`,
          options: [
            'فهم العلاقات الجغرافية والتاريخية وأثرها في استقرار وتطور مصر والوطن العربي',
            'حفظ الأسماء دون ربطها بالأسباب والنتائج',
            'إهمال دور الموقع الجغرافي والتضاريس',
            'الاعتماد فقط على التخمين العشوائي'
          ],
          correctAnswerIndex: 0,
          explanation: 'الدراسات الاجتماعية في المنهج المصري تركز على الفهم والاستنتاج وربط الأسباب بالنتائج والمواقع الجغرافية.',
          questionClue: 'ركز على الغاية التعليمية الكبرى للمنهج القومي المطور.',
          subTopic: 'الفهم العام للدرس'
        }
      ];

      if (!ai) {
        return res.json({
          questions: fallbackQuestions,
          isFallback: true
        });
      }

      const prompt = `
أنت واضع امتحانات أول لوزارة التربية والتعليم والتعليم الفني المصرية لمادة الدراسات الاجتماعية والتاريخ والجغرافيا.
المطلوب منك توليد 3 أسئلة جديدة غير مكررة ودقيقة جداً تغطي جزئيات درس: "${lessonTitle}" لصف (${grade || 'المرحلة الدراسية'}).
سياق الدرس: ${context || 'المنهج الدراسي المعتمد 2026/2027'}

يجب أن تعيد النتيجة بتنسيق JSON حصراً كـ Array من الكائنات، دون أي نصوص إضافية، بالشكل التالي:
[
  {
    "id": "gen-1",
    "question": "نص السؤال الدقيق والواضح جداً",
    "options": ["الخيار الصحيح أو الخيار 1", "الخيار 2", "الخيار 3", "الخيار 4"],
    "correctAnswerIndex": 0,
    "explanation": "شرح تفصيلي لماذا هذا الخيار هو الصحيح تماماً وفق كتاب الوزارة",
    "questionClue": "الكلمة المفتاحية في السؤال وكيف يفهم الطالب ما هو المطلوب تحديداً",
    "subTopic": "الجزئية المحددة في الدرس"
  }
]
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW, // Drastically speeds up JSON generation
          },
        }
      });

      const text = response.text || '[]';
      const parsed = JSON.parse(text);
      return res.json({ questions: parsed, isFallback: false });
    } catch (err: any) {
      console.error('Error in /api/generate-questions:', err);
      return res.json({
        questions: [
          {
            id: `gen-${Date.now()}-fallback`,
            question: `سؤال استنتاجي على درس (${req.body.lessonTitle || 'الدرس'}): ما الركيزة الأساسية للنجاح والتفوق في هذا الموضوع؟`,
            options: [
              'استيعاب المفاهيم والمصطلحات والربط بين السبب والنتيجة',
              'تجاهل الخريطة والتضاريس',
              'الحفظ الآلي دون فهم',
              'تخطي نماذج الامتحانات الوزارية'
            ],
            correctAnswerIndex: 0,
            explanation: 'أسئلة النظام الحديث تتطلب فهم العلاقات والمفاهيم بدقة وربط الأحداث التاريخية بسياقها الجغرافي.',
            questionClue: 'ابحث عن الخيار الذي يجسد أسلوب التعلم القائم على الفهم العميق.',
            subTopic: 'استراتيجيات الفهم المتكامل'
          }
        ],
        isFallback: true
      });
    }
  });

  // Modern Natural Male Arabic TTS via Gemini 3.8 Flash Lite TTS
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voice = 'Charon', style } = req.body || {};

      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'النص المطلوب قراءته فارغ.' });
      }

      if (!ttsAi) {
        return res.status(503).json({
          error: 'خدمة الصوت الذكي غير مفعلة لعدم توفر مفتاح API على الخادم.'
        });
      }

      const cleanedText = text
        .replace(/[*#_`~•✦🎯💡✅🔑🔍⚠️🧠👏←→↓↑]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 1200);

      const allowedMaleVoices = new Set(['Charon', 'Fenrir', 'Puck']);
      const selectedVoice = allowedMaleVoices.has(voice) ? voice : 'Charon';
      const stylePrompt =
        typeof style === 'string' && style.trim()
          ? style.trim()
          : 'Warm, clear, articulate male Egyptian teacher reading modern standard Arabic calmly and engagingly for school students';

      const cacheKey = `${selectedVoice}::${stylePrompt}::${cleanedText}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        return res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanedText,
                speechMetadata: {
                  style: stylePrompt,
                },
              } as any,
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const base64Audio = part?.inlineData?.data;

      if (!base64Audio) {
        return res.status(502).json({
          error: 'لم يتم استلام ملف صوتي من خدمة النطق الحديثة. حاول مرة أخرى.'
        });
      }

      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, base64Audio);

      return res.json({
        audioBase64: base64Audio,
        mimeType: part?.inlineData?.mimeType || 'audio/wav',
        cached: false,
      });
    } catch (err: any) {
      console.error('Error in /api/tts:', err);
      const status = typeof err?.status === 'number' ? err.status : 500;
      return res.status(status).json({
        error: 'تعذر توليد الصوت حالياً. تأكد من صلاحية مفتاح الخدمة أو حاول مجدداً.',
      });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      '/assets',
      express.static(path.resolve(__dirname, 'dist', 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(express.static(path.resolve(__dirname, 'dist'), { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Educational platform running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
