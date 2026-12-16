import React, { useState, useEffect } from 'react';
import { QuizQuestion, AssessmentExam } from '../types/curriculum';
import { OFFICIAL_QUESTION_BANK } from '../data/officialQuestionBank';
import { 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Award, 
  Timer, 
  FileCheck2, 
  BookOpen, 
  AlertCircle,
  Filter,
  Check,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface QuizBankProps {
  assessmentExams: AssessmentExam[];
  fallbackQuestions: QuizQuestion[];
  gradeName: string;
  selectedGradeId: string;
  selectedTerm: 1 | 2 | 3 | 'all';
  onOpenCertificate: (score: number, total: number) => void;
}

export const QuizBank: React.FC<QuizBankProps> = ({
  assessmentExams,
  fallbackQuestions,
  gradeName,
  selectedGradeId,
  selectedTerm,
  onOpenCertificate
}) => {
  // Filter assessment exams matching grade and optionally term
  const gradeExams = assessmentExams.filter(
    (e) => e.gradeId === selectedGradeId && (selectedTerm === 'all' || e.term === selectedTerm)
  );

  // Official 5 questions per unit from official curriculum bank
  const officialUnitQuestions: QuizQuestion[] = OFFICIAL_QUESTION_BANK
    .filter((q) => q.gradeId === selectedGradeId)
    .map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      correctAnswerIndex: q.correctAnswerIndex,
      explanation: q.modelAnswer,
      questionClue: q.keyClue,
      subTopic: q.unitTitle
    }));

  const officialExam: AssessmentExam | null = officialUnitQuestions.length > 0 ? {
    id: `official-unit-bank-${selectedGradeId}`,
    title: `بنك أسئلة الوحدات المعتمد (5 أسئلة لكل وحدة) - ${gradeName}`,
    gradeId: selectedGradeId,
    term: 1,
    type: 'weekly',
    typeLabel: 'بنك أسئلة الوحدات المعتمد ⭐',
    source: 'المركز القومي للبحوث التربوية والتطوير',
    timeLimitMinutes: 25,
    questions: officialUnitQuestions
  } : null;

  const combinedExams = officialExam ? [officialExam, ...gradeExams] : gradeExams;

  // If no specific exams for this grade/term, build a default one from fallback questions
  const defaultExam: AssessmentExam = {
    id: `comp-${selectedGradeId}`,
    title: `امتحان التقييم الشامل - ${gradeName}`,
    gradeId: selectedGradeId,
    term: selectedTerm === 2 ? 2 : selectedTerm === 3 ? 3 : 1,
    type: 'comprehensive',
    typeLabel: 'تقييم شامل رسمي',
    source: 'نماذج التقييم الوزارية وبنوك أسئلة المحافظات',
    timeLimitMinutes: 20,
    questions: fallbackQuestions
  };

  const availableExams = combinedExams.length > 0 ? combinedExams : [defaultExam];

  // Active chosen exam
  const [activeExamId, setActiveExamId] = useState<string>(availableExams[0]?.id || defaultExam.id);

  // Always update if activeExamId not in available
  const currentExam =
    availableExams.find((e) => e.id === activeExamId) || availableExams[0] || defaultExam;

  // Exam flow states
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [filterReviewMode, setFilterReviewMode] = useState<'all' | 'mistakes_only'>('all');

  // Timer in seconds
  const [timeLeft, setTimeLeft] = useState<number>(currentExam.timeLimitMinutes * 60);

  useEffect(() => {
    // Reset answers when switching exam
    setUserAnswers({});
    setCurrentIndex(0);
    setIsSubmitted(false);
    setTimeLeft(currentExam.timeLimitMinutes * 60);
  }, [activeExamId, currentExam.id, currentExam.timeLimitMinutes]);

  // Timer countdown while taking the exam
  useEffect(() => {
    if (isSubmitted || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isSubmitted, timeLeft]);

  const questions = currentExam.questions;
  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(userAnswers).length;

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [qIdx]: optIdx
    }));
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctAnswerIndex) {
        score++;
      }
    });
    return score;
  };

  const handleSubmitExam = () => {
    const score = calculateScore();
    const percent = Math.round((score / questions.length) * 100);
    setIsSubmitted(true);

    if (percent >= 70) {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 }
      });
    }
  };

  const handleResetExam = () => {
    setUserAnswers({});
    setCurrentIndex(0);
    setIsSubmitted(false);
    setFilterReviewMode('all');
    setTimeLeft(currentExam.timeLimitMinutes * 60);
  };

  const score = calculateScore();
  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
  const mistakesCount = questions.length - score;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="space-y-6">
      
      {/* Top Assessment Selector Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block mb-0.5">
              نماذج التقييمات المعتمدة · النظام المصري القومي
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              بنك التقييمات الأسبوعية والشهرية وامتحانات المحافظات
            </h2>
          </div>

          <div className="text-xs text-slate-500">
            {availableExams.length} نماذج امتحانات متاحة لهذا الصف
          </div>
        </div>

        {/* Exam Cards Tabs (Horizontal snap carousel on phones, grid on desktop) */}
        <div className="flex flex-nowrap overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 no-scrollbar sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
          {availableExams.map((exam) => {
            const isSelected = exam.id === activeExamId;
            return (
              <button
                key={exam.id}
                onClick={() => setActiveExamId(exam.id)}
                className={`min-w-[260px] snap-start sm:min-w-0 min-h-[96px] p-3.5 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1 gap-2">
                    <span className="font-bold text-amber-600 dark:text-amber-400 truncate">
                      {exam.typeLabel}
                    </span>
                    <span className="text-slate-400 shrink-0">
                      {exam.term === 1 ? 'الترم الأول' : exam.term === 2 ? 'الترم الثاني' : 'مراجعة شاملة'}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold line-clamp-2">
                    {exam.title}
                  </h4>
                </div>
                <div className="text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700 flex items-center justify-between gap-2">
                  <span className="truncate">{exam.source}</span>
                  <span className="shrink-0 tabular-nums">{exam.questions.length} أسئلة</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Exam Arena Container */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        
        {/* Header of Active Exam */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 font-semibold mb-1">
              <span>{gradeName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold">
                {currentExam.term === 1 ? 'الفصل الدراسي الأول' : currentExam.term === 2 ? 'الفصل الدراسي الثاني' : 'مراجعة نهاية العام'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentExam.typeLabel}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {currentExam.title}
            </h3>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Timer */}
            <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              timeLeft < 180 && !isSubmitted
                ? 'bg-rose-50 text-rose-600 border-rose-300 animate-pulse'
                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600'
            }`}>
              <Timer className="w-3.5 h-3.5" />
              <span>{isSubmitted ? 'تم انتهاء الوقت' : `الوقت المتبقي: ${formatTime(timeLeft)}`}</span>
            </div>

            <div className="text-xs font-bold px-3 py-1.5 bg-amber-500/10 text-amber-700 dark:text-amber-300 rounded-xl">
              تمت الإجابة عن: {answeredCount} من {questions.length}
            </div>
          </div>
        </div>

        {/* Active Test Taking View (No answers revealed before submit!) */}
        {!isSubmitted ? (
          <div className="p-4 sm:p-8">
            
            {/* Notice for Authentic Exam Simulation */}
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-xs text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-800 mb-5 flex items-start sm:items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5 sm:mt-0" />
              <span>
                <strong>وضع الامتحان الحقيقي:</strong> لن تظهر الإجابات أثناء الحل. أجب عن الأسئلة ثم اضغط "تسليم ورقة الامتحان" في الأسفل لعرض النتيجة وتصحيح الأخطاء.
              </span>
            </div>

            {/* Question Counter Progress */}
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2 tabular-nums">
              <span>السؤال ({currentIndex + 1}) من ({questions.length})</span>
              <span>{Math.round(((currentIndex + 1) / questions.length) * 100)}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full mb-5 overflow-hidden">
              <div
                className="bg-amber-500 h-1.5 transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            {/* Question Heading */}
            {currentQ && (
              <div className="space-y-5">
                <h4 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                  {currentIndex + 1}. {currentQ.question}
                </h4>

                {/* Options List (Touch-optimized 52px minimum height) */}
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, optIdx) => {
                    const isSelected = userAnswers[currentIndex] === optIdx;

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelectOption(currentIndex, optIdx)}
                        className={`w-full min-h-[52px] text-right p-3.5 sm:p-4 rounded-xl border transition-all flex items-center justify-between text-sm sm:text-base cursor-pointer active:scale-[0.99] ${
                          isSelected
                            ? 'border-amber-600 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-bold shadow-sm'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}>
                            {['أ', 'ب', 'ج', 'د'][optIdx]}
                          </span>
                          <span>{opt}</span>
                        </div>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Questions Quick Switcher Grid */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                  <span className="text-[11px] text-slate-400 block mb-2">انتقال سريع للأسئلة:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {questions.map((_, qIdx) => {
                      const isCurrent = qIdx === currentIndex;
                      const hasAnswer = userAnswers[qIdx] !== undefined;

                      return (
                        <button
                          key={qIdx}
                          onClick={() => setCurrentIndex(qIdx)}
                          className={`min-w-[36px] min-h-[36px] rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums ${
                            isCurrent
                              ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                              : hasAnswer
                              ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          {qIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Navigation Controls (Ergonomic Thumb Targets) */}
                <div className="flex items-center justify-between gap-2 pt-5 border-t border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => {
                      if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
                    }}
                    disabled={currentIndex === 0}
                    className="min-h-[48px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  >
                    السابق
                  </button>

                  <div className="flex items-center gap-2 sm:gap-3">
                    {currentIndex < questions.length - 1 ? (
                      <button
                        onClick={() => setCurrentIndex(currentIndex + 1)}
                        className="min-h-[48px] px-5 py-2 text-xs sm:text-sm font-bold rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer"
                      >
                        السؤال التالي
                      </button>
                    ) : (
                      <button
                        onClick={handleSubmitExam}
                        className="min-h-[48px] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-black rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
                      >
                        تسليم ورقة الامتحان
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        ) : (
          /* =========================================================================
             POST-EXAM ANALYSIS: DETAILED BREAKDOWN OF CORRECT & INCORRECT ANSWERS
             ========================================================================= */
          <div className="p-6 sm:p-8 space-y-8">
            
            {/* Scorecard Hero */}
            <div className="text-center p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                <Award className="w-8 h-8" />
              </div>

              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-1">
                {percentage >= 85 ? 'ممتاز مع مرتبة الشرف 🌟' : percentage >= 65 ? 'أداء جيد جداً 👏' : 'فرصة لمراجعة النقاط الخاطئة 📚'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mb-6">
                تم الانتهاء من: {currentExam.title}
              </p>

              {/* Stat Counters */}
              <div className="grid grid-cols-3 gap-3 sm:gap-10 w-full sm:w-auto sm:inline-grid p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 tabular-nums">
                <div>
                  <span className="block text-xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                    {score} / {questions.length}
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-500">الدرجة</span>
                </div>
                <div>
                  <span className="block text-xl sm:text-3xl font-black text-emerald-600">
                    {percentage}%
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-500">النسبة</span>
                </div>
                <div>
                  <span className="block text-xl sm:text-3xl font-black text-rose-500">
                    {mistakesCount}
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-500">الأخطاء</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                <button
                  onClick={() => onOpenCertificate(score, questions.length)}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>استخراج شهادة التقدير والتفوق</span>
                </button>

                <button
                  onClick={handleResetExam}
                  className="px-4 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة الامتحان من البداية</span>
                </button>
              </div>
            </div>

            {/* Filter Toggle for Reviewing Answers */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  تقرير الإجابات النموذجية وتصحيح الأخطاء
                </h4>
                <p className="text-xs text-slate-500">
                  راجع كل سؤال لتعرف إجابتك، الإجابة المعتمدة، وشرح الوزارة لكل نقطة
                </p>
              </div>

              <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-xs">
                <button
                  onClick={() => setFilterReviewMode('all')}
                  className={`px-3 py-1.5 rounded-md font-bold transition-colors cursor-pointer ${
                    filterReviewMode === 'all'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  عرض جميع الأسئلة ({questions.length})
                </button>
                <button
                  onClick={() => setFilterReviewMode('mistakes_only')}
                  className={`px-3 py-1.5 rounded-md font-bold transition-colors cursor-pointer ${
                    filterReviewMode === 'mistakes_only'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  عرض الأخطاء فقط ({mistakesCount})
                </button>
              </div>
            </div>

            {/* Detailed Question Review List */}
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const userChoice = userAnswers[idx];
                const isCorrect = userChoice === q.correctAnswerIndex;
                const wasAnswered = userChoice !== undefined;

                if (filterReviewMode === 'mistakes_only' && isCorrect) {
                  return null;
                }

                return (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl border transition-all ${
                      isCorrect
                        ? 'border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/30 dark:bg-emerald-950/20'
                        : 'border-rose-300 dark:border-rose-800/60 bg-rose-50/30 dark:bg-rose-950/20'
                    }`}
                  >
                    {/* Question Header & Status Badge */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}>
                          {idx + 1}
                        </span>
                        <h5 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                          {q.question}
                        </h5>
                      </div>

                      <span className={`text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1 ${
                        isCorrect
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                      }`}>
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>إجابة صحيحة</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>إجابة خاطئة</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Comparison Box: Student Answer vs Correct Answer */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm my-3">
                      <div className={`p-3 rounded-xl border ${
                        isCorrect
                          ? 'bg-emerald-100/50 border-emerald-300 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-100/50 border-rose-300 dark:bg-rose-900/30 text-rose-900 dark:text-rose-200'
                      }`}>
                        <span className="font-bold block mb-1">إجابتك في الامتحان:</span>
                        <span>
                          {wasAnswered
                            ? q.options[userChoice]
                            : 'لم تقم بالإجابة عن هذا السؤال'}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl border bg-emerald-100/50 border-emerald-300 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200">
                        <span className="font-bold block mb-1">الإجابة النموذجية الصحيحة:</span>
                        <span>{q.options[q.correctAnswerIndex]}</span>
                      </div>
                    </div>

                    {/* Ministerial Explanation & Clue */}
                    <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed space-y-2">
                      {q.questionClue && (
                        <div>
                          <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">
                            🎯 الكلمة المفتاحية وفك شفرة السؤال:
                          </strong>
                          <span>{q.questionClue}</span>
                        </div>
                      )}

                      <div>
                        <strong className="text-emerald-700 dark:text-emerald-400 block mb-0.5">
                          شرح وتفسير نموذج الإجابة المعتمد:
                        </strong>
                        {q.explanation}
                      </div>

                      {q.wrongAnswersWhy && q.wrongAnswersWhy.length > 0 && (
                        <div className="pt-1 border-t border-slate-100 dark:border-slate-700">
                          <strong className="text-slate-500 dark:text-slate-400 block mb-1">
                            🔍 لماذا الخيارات الأخرى خاطئة؟
                          </strong>
                          <ul className="list-disc list-inside space-y-0.5 text-slate-600 dark:text-slate-400">
                            {q.wrongAnswersWhy.map((why, wIdx) => (
                              <li key={wIdx}>{why}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>

    </div>
  );
};
