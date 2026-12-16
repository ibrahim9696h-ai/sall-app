export type SchoolStage = 'primary' | 'preparatory' | 'secondary';

export interface GradeInfo {
  id: string; // 'grade-4', 'grade-5', 'grade-6', 'prep-1', etc.
  name: string; // 'الصف الرابع الابتدائي'
  stage: SchoolStage;
  stageName: string; // 'المرحلة الابتدائية'
  number: number;
  subjectTitle: string; // 'الدراسات الاجتماعية' or 'التاريخ والجغرافيا'
  summary: string;
  image?: string;
  badge?: string;
}

export interface QuestionReasoning {
  question: string;
  answer: string;
  type: 'bama-tofassir' | 'ma-nataeg' | 'dallil' | 'matha-yahdoth' | 'qaren'; // بما تفسر / ما النتائج / دلل / ماذا يحدث إذا / قارن
  subTopic?: string; // الجزئية التابعة لها في الدرس
  deconstructionTip?: string; // فك شفرة السؤال وطريقة فهمه
  commonMistake?: string; // الخطأ الشائع الذي يقع فيه الطلاب في الامتحان
}

export interface KeyConcept {
  term: string;
  definition: string;
  category: 'جغرافيا' | 'تاريخ' | 'مصطلح سياسي' | 'شخصية';
  example?: string;
  simplifiedExplanation?: string; // الشرح المبسط لفهم المصطلح
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  questionType?: 'mcq' | 'true_false' | 'map_clue';
  hint?: string;
  subTopic?: string; // الجزئية المحددة من الدرس (على كل حتة سؤال)
  questionClue?: string; // كيف تفهم السؤال والكلمة المفتاحية (Keyword)
  wrongAnswersWhy?: string[]; // لماذا الإجابات الأخرى خاطئة
}

export interface Lesson {
  id: string;
  title: string;
  unitId: string;
  unitTitle: string;
  category: 'جغرافيا' | 'تاريخ' | 'مشترك';
  term: 1 | 2 | 3; // 1: الترم الأول, 2: الترم الثاني, 3: مراجعة شاملة
  readTime: string;
  summary: string;
  contentSections: {
    heading: string;
    subTopic?: string;
    simplifiedSummary?: string; // شرح مبسط جداً "يعني إيه الكلام ده ببساطة؟" للوضع البطيء
    paragraphs: string[];
    bulletPoints?: string[];
    takeaways?: string[];
    examFocus?: string; // ما الذي يركز عليه واضع الامتحان في هذه الجزئية
    memoryHook?: string; // جملة أو حيلة ذهنية سهلة لتثبيت المعلومة
    microCheck?: {
      question: string;
      options: string[];
      correctAnswerIndex: number;
      explanation: string;
    };
  }[];
  keyConcepts: KeyConcept[];
  examQuestions: QuestionReasoning[];
  goldenTips: string[];
  quizzes: QuizQuestion[];
}

export interface Unit {
  id: string;
  gradeId: string;
  title: string;
  term: 1 | 2 | 3;
  termLabel: string; // 'الفصل الدراسي الأول' | 'الفصل الدراسي الثاني' | 'مراجعات نهاية العام'
  category: 'جغرافيا' | 'تاريخ' | 'مشترك';
  description: string;
  lessons: Lesson[];
}

export interface AssessmentExam {
  id: string;
  title: string;
  gradeId: string;
  term: 1 | 2 | 3;
  type: 'weekly' | 'monthly' | 'governorate' | 'comprehensive';
  typeLabel: string; // 'تقييم أسبوعي' | 'امتحان شهري' | 'امتحان محافظة' | 'امتحان شامل'
  source: string; // 'وزارة التربية والتعليم' | 'إدارة القاهرة التعليمية' | 'توجيه الدقهلية'
  timeLimitMinutes: number;
  questions: QuizQuestion[];
}

export interface BlankMapPoint {
  id: string;
  number: number;
  label: string;
  xPercent: number;
  yPercent: number;
  coordinates?: [number, number]; // [longitude, latitude] for exact geographic projection
  category: 'مضيق' | 'بحر' | 'جبل' | 'دولة' | 'نهر' | 'قناة' | 'إقليم';
  hint: string;
}

export interface MapQuiz {
  id: string;
  title: string;
  mapType: 'arab_world' | 'egypt' | 'world';
  gradeId: string;
  description: string;
  points: BlankMapPoint[];
}

export interface ExamNightCapsule {
  gradeId: string;
  gradeName: string;
  term: 1 | 2 | 3;
  title: string;
  keyDates: { year: string; event: string }[];
  pivotalFigures: { name: string; title: string; contribution: string }[];
  topBamaTofassir: { q: string; a: string }[];
  topMaNataeg: { q: string; a: string }[];
  goldenRules: string[];
}
