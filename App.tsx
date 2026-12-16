import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { GradeSelector } from './components/GradeSelector';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LOGO_ASSET } from './assets/logoAsset';
import { GRADES_LIST } from './data/gradesList';
import {
  getCachedGradeUnits,
  loadGradeUnits,
  loadAllUnitsMap
} from './data/curriculumLoader';
import { SchoolStage, Lesson, QuizQuestion, Unit } from './types/curriculum';
import type { DevicePreference } from './components/DeviceSelectorModal';
import { BookOpen, Award, FileText, MapPin, Search } from 'lucide-react';

const DEVICE_STORAGE_KEY = 'tpss_device_type_v1';

const LessonViewer = lazy(() =>
  import('./components/LessonViewer').then((m) => ({ default: m.LessonViewer }))
);
const QuizTabContainer = lazy(() => import('./components/QuizTabContainer'));
const RevisionTabContainer = lazy(() => import('./components/RevisionTabContainer'));
const InteractiveMap = lazy(() =>
  import('./components/InteractiveMap').then((m) => ({ default: m.InteractiveMap }))
);
const AiTutorModal = lazy(() =>
  import('./components/AiTutorModal').then((m) => ({ default: m.AiTutorModal }))
);
const CertificateModal = lazy(() =>
  import('./components/CertificateModal').then((m) => ({ default: m.CertificateModal }))
);
const DeviceSelectorModal = lazy(() => import('./components/DeviceSelectorModal'));

// Start fetching the default grade in parallel with LessonViewer to eliminate waterfalls
if (typeof window !== 'undefined') {
  void loadGradeUnits('grade-4');
}

const TabLoadingSkeleton: React.FC<{ label?: string }> = ({
  label = 'جاري تجهيز المحتوى...'
}) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4 animate-pulse">
    <div className="h-5 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg" />
    <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/70 rounded-lg" />
    <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
    <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">{label}</p>
  </div>
);

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'lessons' | 'quizzes' | 'revision' | 'maps'>('lessons');

  // Stage and Grade selection (Default to Grade 4 or Grade 6 with equal weight)
  const [selectedStage, setSelectedStage] = useState<SchoolStage | 'all'>('all');
  const [selectedGradeId, setSelectedGradeId] = useState<string>('grade-4');

  // Explicit Term Selection (الترم 1 / الترم 2 / مراجعة نهاية العام / الكل)
  const [selectedTerm, setSelectedTerm] = useState<1 | 2 | 3 | 'all'>('all');

  // Device Preference Prompt State (asks on first entry: Phone / iPad / Computer)
  const [devicePreference, setDevicePreference] = useState<DevicePreference | null>(() => {
    try {
      const saved = localStorage.getItem(DEVICE_STORAGE_KEY);
      if (saved === 'phone' || saved === 'tablet' || saved === 'desktop') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return null;
  });

  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(DEVICE_STORAGE_KEY);
      return !(saved === 'phone' || saved === 'tablet' || saved === 'desktop');
    } catch {
      return true;
    }
  });

  const handleSelectDevice = (device: DevicePreference) => {
    setDevicePreference(device);
    setIsDeviceModalOpen(false);
    try {
      localStorage.setItem(DEVICE_STORAGE_KEY, device);
    } catch {
      // Ignore storage write errors
    }
  };

  // Search Query
  const [searchQuery, setSearchQuery] = useState<string>('');

  // AI Tutor Modal State
  const [isAiTutorOpen, setIsAiTutorOpen] = useState<boolean>(false);
  const [aiTutorInitialQuery, setAiTutorInitialQuery] = useState<string>('');

  // Certificate Modal State
  const [certificateData, setCertificateData] = useState<{
    isOpen: boolean;
    score: number;
    total: number;
  }>({
    isOpen: false,
    score: 0,
    total: 0
  });

  // Current active Grade object
  const currentGrade =
    GRADES_LIST.find((g) => g.id === selectedGradeId) || GRADES_LIST[0];

  // Filtered grades by stage
  const filteredGrades = useMemo(() => {
    if (selectedStage === 'all') return GRADES_LIST;
    return GRADES_LIST.filter((g) => g.stage === selectedStage);
  }, [selectedStage]);

  // Current units for this grade (dynamically loaded per grade)
  const [currentUnits, setCurrentUnits] = useState<Unit[]>(
    () => getCachedGradeUnits(selectedGradeId) || []
  );
  const [isLoadingGrade, setIsLoadingGrade] = useState<boolean>(
    () => !getCachedGradeUnits(selectedGradeId)
  );

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedGradeUnits(selectedGradeId);
    if (cached) {
      setCurrentUnits(cached);
      setIsLoadingGrade(false);
      return;
    }

    setIsLoadingGrade(true);
    loadGradeUnits(selectedGradeId)
      .then((units) => {
        if (!cancelled) {
          setCurrentUnits(units);
          setIsLoadingGrade(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCurrentUnits([]);
          setIsLoadingGrade(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedGradeId]);

  // All units map loaded lazily ONLY when user enters a search query
  const [allUnitsMap, setAllUnitsMap] = useState<Record<string, Unit[]> | null>(null);
  const [isSearchingAllGrades, setIsSearchingAllGrades] = useState<boolean>(false);

  useEffect(() => {
    if (!searchQuery.trim() || allUnitsMap) return;
    let cancelled = false;
    setIsSearchingAllGrades(true);
    loadAllUnitsMap()
      .then((map) => {
        if (!cancelled) {
          setAllUnitsMap(map);
          setIsSearchingAllGrades(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsSearchingAllGrades(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [searchQuery, allUnitsMap]);

  // Current active quiz questions (aggregated from all lessons in the active grade)
  const fallbackQuizzes = useMemo(() => {
    const quizzes: QuizQuestion[] = [];
    currentUnits.forEach((u) => {
      if (selectedTerm === 'all' || u.term === selectedTerm) {
        u.lessons.forEach((l) => {
          quizzes.push(...l.quizzes);
        });
      }
    });
    return quizzes;
  }, [currentUnits, selectedTerm]);

  // Quick jump into a specific lesson's quiz
  const handleTakeLessonQuiz = (_lesson: Lesson) => {
    setActiveTab('quizzes');
  };

  const handleOpenAiTutorWithQuery = (q: string) => {
    setAiTutorInitialQuery(q);
    setIsAiTutorOpen(true);
  };

  const handleOpenCertificate = (score: number, total: number) => {
    setCertificateData({
      isOpen: true,
      score,
      total
    });
  };

  // Search Results filtering (across all grades once loaded, or active grade immediately)
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    const results: { gradeName: string; gradeId: string; lesson: Lesson }[] = [];
    const searchableSource: Record<string, Unit[]> =
      allUnitsMap || { [selectedGradeId]: currentUnits };

    Object.entries(searchableSource).forEach(([gradeId, units]) => {
      const grade = GRADES_LIST.find((g) => g.id === gradeId);
      const gradeName = grade ? grade.name : 'الصف الدراسي';

      units.forEach((u) => {
        u.lessons.forEach((l) => {
          const matchTitle = l.title.toLowerCase().includes(query);
          const matchSummary = l.summary.toLowerCase().includes(query);
          const matchQA = l.examQuestions.some(
            (qa) =>
              qa.question.toLowerCase().includes(query) ||
              qa.answer.toLowerCase().includes(query)
          );
          const matchConcepts = l.keyConcepts.some((c) =>
            c.term.toLowerCase().includes(query)
          );

          if (matchTitle || matchSummary || matchQA || matchConcepts) {
            results.push({ gradeName, gradeId, lesson: l });
          }
        });
      });
    });

    return results;
  }, [searchQuery, allUnitsMap, selectedGradeId, currentUnits]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      
      {/* Top Bar strictly following 3-zone contract with TPSS logo */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAiTutor={() => {
          setAiTutorInitialQuery('');
          setIsAiTutorOpen(true);
        }}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        selectedGradeName={currentGrade.name}
        devicePreference={devicePreference}
        onOpenDeviceSelector={() => setIsDeviceModalOpen(true)}
      />

      {/* Main Educational Hero with Term Selector & Stage Filters */}
      <Hero
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedStage={selectedStage}
        setSelectedStage={setSelectedStage}
        selectedTerm={selectedTerm}
        setSelectedTerm={setSelectedTerm}
        onOpenAiTutor={() => {
          setAiTutorInitialQuery('');
          setIsAiTutorOpen(true);
        }}
      />

      {/* Content Container adapted to selected device */}
      <main
        className={`flex-1 mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 w-full transition-all ${
          devicePreference === 'phone'
            ? 'max-w-xl'
            : devicePreference === 'tablet'
              ? 'max-w-5xl'
              : 'max-w-7xl'
        }`}
      >
        
        {/* If Search is Active */}
        {searchQuery.trim() ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Search className="w-5 h-5 text-amber-600" />
                <span>نتائج البحث عن: "{searchQuery}"</span>
              </h2>
              <span className="text-xs text-slate-500">
                {isSearchingAllGrades
                  ? 'جاري البحث في جميع الصفوف...'
                  : `${searchResults.length} نتيجة مطابقة`}
              </span>
            </div>

            {searchResults.length === 0 && !isSearchingAllGrades ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-700">
                <p className="text-slate-600 dark:text-slate-300 mb-3">
                  لم نجد نتائج مطابقة لبحثك في كتب الوزارة الحالية. يمكنك سؤال المعلم الذكي مباشرة!
                </p>
                <button
                  onClick={() => handleOpenAiTutorWithQuery(searchQuery)}
                  className="px-4 py-2 bg-amber-600 text-white font-bold text-xs rounded-xl hover:bg-amber-700 cursor-pointer"
                >
                  اسأل المعلم الذكي عن: "{searchQuery}"
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {searchResults.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-400 transition-colors shadow-sm"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {item.gradeName}
                      </span>
                      <span>{item.lesson.category} · {item.lesson.term === 1 ? 'الترم الأول' : 'الترم الثاني'}</span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">
                      {item.lesson.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-4">
                      {item.lesson.summary}
                    </p>
                    <button
                      onClick={() => {
                        setSelectedGradeId(item.gradeId);
                        setSearchQuery('');
                        setActiveTab('lessons');
                      }}
                      className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      فتح هذا الدرس والمراجعة ←
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Grade Switcher (All 9 grades treated with equal weight) */}
            <GradeSelector
              grades={filteredGrades}
              selectedGradeId={selectedGradeId}
              onSelectGrade={(id) => setSelectedGradeId(id)}
            />

            {/* Active Grade Banner & Main Feature Tabs */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-400/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black text-xl shrink-0">
                  {currentGrade.number}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      {currentGrade.name}
                    </h2>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {selectedTerm === 'all' ? 'جميع الفصول والوحدات' : selectedTerm === 1 ? 'الترم الأول' : selectedTerm === 2 ? 'الترم الثاني' : 'مراجعة نهاية العام'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentGrade.subjectTitle} · كتب وزارة التربية والتعليم الرسمية
                  </p>
                </div>
              </div>

              {/* Main Navigation Segmented Control (Desktop/Tablet - on phone use bottom thumb bar) */}
              <div className="hidden md:flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  onClick={() => setActiveTab('lessons')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'lessons'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>شرح الدروس</span>
                </button>

                <button
                  onClick={() => setActiveTab('quizzes')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'quizzes'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>التقييمات والامتحانات</span>
                </button>

                <button
                  onClick={() => setActiveTab('revision')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'revision'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>ليلة الامتحان</span>
                </button>

                <button
                  onClick={() => setActiveTab('maps')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'maps'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>الخرائط الصماء</span>
                </button>
              </div>
            </div>

            {/* TAB 1: Detailed Lessons Viewer */}
            {activeTab === 'lessons' && (
              isLoadingGrade ? (
                <TabLoadingSkeleton label={`جاري تحميل منهج ${currentGrade.name}...`} />
              ) : (
                <Suspense fallback={<TabLoadingSkeleton label="جاري فتح عارض الدروس..." />}>
                  <LessonViewer
                    units={currentUnits}
                    selectedTerm={selectedTerm}
                    onTakeLessonQuiz={handleTakeLessonQuiz}
                    onOpenAiTutorWithQuery={handleOpenAiTutorWithQuery}
                  />
                </Suspense>
              )
            )}

            {/* TAB 2: Quiz & Interactive Exam Bank with Official Assessments */}
            {activeTab === 'quizzes' && (
              <Suspense fallback={<TabLoadingSkeleton label="جاري تحميل بنك الامتحانات..." />}>
                <QuizTabContainer
                  fallbackQuestions={fallbackQuizzes}
                  gradeName={currentGrade.name}
                  selectedGradeId={selectedGradeId}
                  selectedTerm={selectedTerm}
                  onOpenCertificate={handleOpenCertificate}
                />
              </Suspense>
            )}

            {/* TAB 3: Final Exam Night Capsule */}
            {activeTab === 'revision' && (
              <Suspense fallback={<TabLoadingSkeleton label="جاري تحميل كبسولة ليلة الامتحان..." />}>
                <RevisionTabContainer selectedGradeId={selectedGradeId} />
              </Suspense>
            )}

            {/* TAB 4: Interactive Blank Map Question 1 */}
            {activeTab === 'maps' && (
              <Suspense fallback={<TabLoadingSkeleton label="جاري تحميل الخرائط الصماء..." />}>
                <InteractiveMap selectedGradeId={selectedGradeId} />
              </Suspense>
            )}

          </div>
        )}

      </main>

      {/* First-Visit & Switchable Device Selector Modal */}
      {isDeviceModalOpen && (
        <Suspense fallback={null}>
          <DeviceSelectorModal
            isOpen={isDeviceModalOpen}
            currentDevice={devicePreference}
            onSelectDevice={handleSelectDevice}
            onClose={devicePreference ? () => setIsDeviceModalOpen(false) : undefined}
          />
        </Suspense>
      )}

      {/* AI Tutor Modal Dialog (loaded on demand & strictly scoped to selected grade) */}
      {isAiTutorOpen && (
        <Suspense fallback={null}>
          <AiTutorModal
            isOpen={isAiTutorOpen}
            onClose={() => setIsAiTutorOpen(false)}
            gradeId={selectedGradeId}
            gradeName={currentGrade.name}
            units={currentUnits}
            initialQuery={aiTutorInitialQuery}
          />
        </Suspense>
      )}

      {/* Certificate Modal (loaded on demand) */}
      {certificateData.isOpen && (
        <Suspense fallback={null}>
          <CertificateModal
            isOpen={certificateData.isOpen}
            onClose={() => setCertificateData((prev) => ({ ...prev, isOpen: false }))}
            gradeName={currentGrade.name}
            score={certificateData.score}
            total={certificateData.total}
          />
        </Suspense>
      )}

      {/* Clean Editorial Footer (Extra bottom clearance on mobile for fixed MobileBottomNav) */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pt-8 pb-24 md:pb-8 transition-colors mt-8 sm:mt-12 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <img
                src={LOGO_ASSET.logo}
                alt="شعار TPSS"
                width={24}
                height={24}
                decoding="async"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.endsWith(LOGO_ASSET.fallbackLogo)) {
                    target.src = LOGO_ASSET.fallbackLogo;
                  }
                }}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-md object-cover shadow-xs"
              />
              <span className="font-bold text-slate-700 dark:text-slate-300">
                المنصة التكنولوجية للدراسات الاجتماعية (TPSS)
              </span>
              <span className="hidden sm:inline">— المنهج القومي لجمهورية مصر العربية</span>
            </div>

            <div className="flex items-center gap-3">
              <a
                href="https://studentbooks.moe.gov.eg/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-bold hover:bg-amber-100 transition-colors"
              >
                <span>مكتبة الكتب المدرسية (وزارة التربية والتعليم)</span>
                <span>↗</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span>من الصف الرابع الابتدائي حتى الثالث الثانوي العام</span>
            <span>مطابق لمعايير وزارة التربية والتعليم 2026/2027</span>
            <span>تقييمات أسبوعية وشهرية وامتحانات المحافظات</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAiTutor={() => {
          setAiTutorInitialQuery('');
          setIsAiTutorOpen(true);
        }}
      />

      {/* Offline PWA Status Toast */}
      <OfflineIndicator />

    </div>
  );
}
