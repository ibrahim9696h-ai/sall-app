import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Unit, Lesson } from '../types/curriculum';
import { apiUrl } from '../config';
import {
  Volume2,
  CheckCircle,
  Sparkles,
  Lightbulb,
  FileQuestion,
  ChevronRight,
  ChevronLeft,
  Layers,
  ListChecks,
  Brain,
  RotateCw,
  Award,
  Headphones,
  Pause,
  Play,
  Square,
  Loader2,
  AlertCircle,
  Mic,
  BookOpen,
  Highlighter,
  Target
} from 'lucide-react';

interface ConceptItem {
  term: string;
  definition: string;
  category: string;
  simplifiedExplanation?: string;
  example?: string;
}

const escapeRegex = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const splitLabelAndBody = (raw: string): { label: string | null; body: string } => {
  const trimmed = raw.trim();
  // Match short lead-in title before ":" (e.g. "الموقع الفلكي: ..." or "1. عنوان الخريطة: ...")
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 1 && colonIdx <= 46) {
    const candidate = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();
    if (rest.length > 0 && !candidate.includes('؟') && !candidate.includes('. ')) {
      return { label: candidate, body: rest };
    }
  }
  return { label: null, body: trimmed };
};

const CAUSAL_PHRASES = [
  'مما أدى إلى',
  'أدى ذلك إلى',
  'ترتب على ذلك',
  'نتج عن ذلك',
  'ونتيجة لذلك',
  'وبالتالي',
  'لذلك',
  'بسبب'
];

const renderEngagingText = (
  text: string,
  concepts: ConceptItem[],
  enabled = true
): React.ReactNode => {
  if (!text) return text;
  if (!enabled) return text;

  const conceptMap = new Map<string, ConceptItem>();
  const validTerms: string[] = [];

  for (const c of concepts) {
    const term = c.term?.trim();
    if (term && term.length >= 3) {
      conceptMap.set(term, c);
      validTerms.push(term);
    }
  }

  // Sort longer concepts first so multi-word concepts win over substrings
  validTerms.sort((a, b) => b.length - a.length);

  const parts: string[] = [];
  if (validTerms.length > 0) {
    parts.push(...validTerms.map(escapeRegex));
  }
  // Quoted text ("..." or «...»)
  parts.push('"[^"\\n]{2,65}"');
  parts.push('«[^»\\n]{2,65}»');
  // Historical dates, coordinates, units, numbers & percentages
  parts.push(
    '\\d+(?:[.,°′″/]\\d+)*(?:\\s*(?:هـ|ق\\.م|م|مليون\\s*كم²|كم²|كم|متر(?:اً)?|درجة|دولة|دول|نسمة|عام(?:اً)?|سنة|قرن|%)(?=[\\s.,،؛:()\\-!؟]|$))?'
  );
  // Key causal connectors
  parts.push(...CAUSAL_PHRASES.map(escapeRegex));

  const combinedRegex = new RegExp(`(${parts.join('|')})`, 'g');
  const segments = text.split(combinedRegex);

  return segments.map((seg, i) => {
    if (!seg) return null;

    // 1. Exact lesson concept match
    const matchedConcept = conceptMap.get(seg);
    if (matchedConcept) {
      return (
        <mark
          key={i}
          title={`${matchedConcept.term}: ${matchedConcept.simplifiedExplanation || matchedConcept.definition}`}
          className="bg-amber-100/90 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 border-b-2 border-amber-400/80 dark:border-amber-400/50 px-1 py-0.5 rounded-t font-extrabold cursor-help"
        >
          {seg}
        </mark>
      );
    }

    // 2. Quoted emphasis
    if (
      (seg.startsWith('"') && seg.endsWith('"')) ||
      (seg.startsWith('«') && seg.endsWith('»'))
    ) {
      return (
        <span
          key={i}
          className="inline font-extrabold text-indigo-800 dark:text-indigo-200 bg-indigo-50/90 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded-md border border-indigo-200/70 dark:border-indigo-800/60"
        >
          {seg}
        </span>
      );
    }

    // 3. Causal / exam connector words
    if (CAUSAL_PHRASES.includes(seg)) {
      return (
        <span
          key={i}
          className="font-extrabold text-emerald-800 dark:text-emerald-300 underline decoration-emerald-400/60 decoration-2 underline-offset-4"
        >
          {seg}
        </span>
      );
    }

    // 4. Dates, numbers, measurements, coordinates
    if (/^\d/.test(seg)) {
      return (
        <span
          key={i}
          className="inline-block font-black tabular-nums text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-slate-800/90 px-1.5 rounded border border-amber-200/70 dark:border-amber-700/50"
        >
          {seg}
        </span>
      );
    }

    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
};

type MaleVoiceId = 'Charon' | 'Fenrir';

const splitArabicTextIntoChunks = (rawText: string, maxLen = 480): string[] => {
  const normalized = rawText
    .replace(/[*#_`~•✦🎯💡✅🔑🔍⚠️🧠👏←→↓↑]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return [];

  const sentenceTokens = normalized.split(/(?<=[.،؟!؛\n])\s+/);
  const chunks: string[] = [];
  let current = '';

  const pushLongSegment = (segment: string) => {
    const words = segment.split(' ');
    let buf = '';
    for (const word of words) {
      if ((buf + ' ' + word).trim().length > maxLen) {
        if (buf.trim()) chunks.push(buf.trim());
        buf = word;
      } else {
        buf = buf ? `${buf} ${word}` : word;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
  };

  for (const sentence of sentenceTokens) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if (trimmed.length > maxLen) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
      pushLongSegment(trimmed);
      continue;
    }

    if ((current + ' ' + trimmed).trim().length > maxLen) {
      if (current.trim()) chunks.push(current.trim());
      current = trimmed;
    } else {
      current = current ? `${current} ${trimmed}` : trimmed;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
};

const base64ToBlobUrl = (base64: string, mimeType = 'audio/wav'): string => {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
};

interface LessonViewerProps {
  units: Unit[];
  selectedTerm: 1 | 2 | 3 | 'all';
  onTakeLessonQuiz: (lesson: Lesson) => void;
  onOpenAiTutorWithQuery: (q: string) => void;
}

const MASTERY_STORAGE_KEY = 'tpss_mastered_lessons_v1';

export const LessonViewer: React.FC<LessonViewerProps> = ({
  units,
  selectedTerm,
  onTakeLessonQuiz,
  onOpenAiTutorWithQuery
}) => {
  // Filter units by term if term is selected
  const filteredUnits = units.filter(
    (u) => selectedTerm === 'all' || u.term === selectedTerm
  );

  const displayUnits = filteredUnits.length > 0 ? filteredUnits : units;

  // Active unit and active lesson states
  const [selectedUnitId, setSelectedUnitId] = useState<string>(displayUnits[0]?.id || '');

  useEffect(() => {
    if (displayUnits.length > 0 && !displayUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(displayUnits[0].id);
    }
  }, [displayUnits, selectedUnitId]);

  const currentUnit = displayUnits.find((u) => u.id === selectedUnitId) || displayUnits[0];

  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    currentUnit?.lessons[0]?.id || ''
  );

  useEffect(() => {
    if (currentUnit && currentUnit.lessons.length > 0) {
      if (!currentUnit.lessons.some((l) => l.id === selectedLessonId)) {
        setSelectedLessonId(currentUnit.lessons[0].id);
      }
    }
  }, [currentUnit, selectedLessonId]);

  const activeLesson =
    currentUnit?.lessons.find((l) => l.id === selectedLessonId) ||
    currentUnit?.lessons[0];

  // Lesson sub-tab state
  const [lessonTab, setLessonTab] = useState<'content' | 'quiz_bank' | 'qa' | 'concepts' | 'tips'>('content');

  // Slow step-by-step tutor mode vs full view
  const [studyMode, setStudyMode] = useState<'slow' | 'full'>('slow');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [microCheckAnswers, setMicroCheckAnswers] = useState<Record<string, number>>({});
  const [highlightKeywords, setHighlightKeywords] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tpss_highlight_keywords_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [expandedConceptIdx, setExpandedConceptIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('tpss_highlight_keywords_v1', String(highlightKeywords));
    } catch {
      // Ignore storage errors
    }
  }, [highlightKeywords]);

  // Concept Flashcards mode state
  const [conceptsView, setConceptsView] = useState<'list' | 'flashcards'>('list');
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);

  // Mastery tracking via localStorage
  const [masteredLessons, setMasteredLessons] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(MASTERY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(masteredLessons));
    } catch {
      // Ignore storage errors in private mode
    }
  }, [masteredLessons]);

  const toggleMastered = (lessonId: string) => {
    setMasteredLessons((prev) => ({
      ...prev,
      [lessonId]: !prev[lessonId]
    }));
  };

  // Modern Male AI Audio Player State
  const [audioMode, setAudioMode] = useState<'idle' | 'summary' | 'full'>('idle');
  const [audioStatus, setAudioStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [audioProgress, setAudioProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0
  });
  const [audioError, setAudioError] = useState<string | null>(null);
  const [selectedMaleVoice, setSelectedMaleVoice] = useState<MaleVoiceId>('Charon');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const playbackSessionRef = useRef<number>(0);
  const abortCtrlRef = useRef<AbortController | null>(null);
  const chunkPromiseCacheRef = useRef<Map<number, Promise<string>>>(new Map());
  const createdUrlsRef = useRef<string[]>([]);
  const chunksRef = useRef<string[]>([]);

  const stopAudio = useCallback((clearError = true) => {
    playbackSessionRef.current += 1;
    if (abortCtrlRef.current) {
      abortCtrlRef.current.abort();
      abortCtrlRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    chunkPromiseCacheRef.current.clear();
    createdUrlsRef.current.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // Ignore URL cleanup error
      }
    });
    createdUrlsRef.current = [];
    chunksRef.current = [];
    setAudioMode('idle');
    setAudioStatus('idle');
    setAudioProgress({ current: 0, total: 0 });
    if (clearError) {
      setAudioError(null);
    }
  }, []);

  // Reset step, flashcard positions, and stop audio whenever active lesson changes
  useEffect(() => {
    setStepIndex(0);
    setFlashcardIndex(0);
    setIsCardFlipped(false);
    setExpandedConceptIdx(null);
    setSelectedSubTopicFilter('all');
    stopAudio(true);
  }, [activeLesson?.id, stopAudio]);

  // Cleanup audio resources on unmount
  useEffect(() => {
    return () => {
      stopAudio(true);
    };
  }, [stopAudio]);

  // Subtopic filter inside question bank
  const [selectedSubTopicFilter, setSelectedSubTopicFilter] = useState<string>('all');

  // State for interactive practice inside LessonViewer
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, number>>({});
  const [revealedClues, setRevealedClues] = useState<Record<string, boolean>>({});

  // AI-generated additional questions
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState<boolean>(false);

  const getGoldenSummarySpeechText = () => {
    if (!activeLesson) return '';
    return `${activeLesson.title}. الملخص الذهبي للدرس: ${activeLesson.summary}`;
  };

  const getFullLessonSpeechText = () => {
    if (!activeLesson) return '';
    const parts: string[] = [
      `${activeLesson.title}.`,
      `الملخص الذهبي للدرس: ${activeLesson.summary}.`
    ];

    activeLesson.contentSections.forEach((sec, idx) => {
      parts.push(`الجزئية ${idx + 1}: ${sec.heading}.`);
      if (sec.simplifiedSummary) {
        parts.push(`الشرح المبسط: ${sec.simplifiedSummary}.`);
      }
      sec.paragraphs.forEach((p) => parts.push(p));
      if (sec.bulletPoints && sec.bulletPoints.length > 0) {
        parts.push(sec.bulletPoints.join('. ') + '.');
      }
      if (sec.takeaways && sec.takeaways.length > 0) {
        parts.push(`أهم النقاط المستفادة: ${sec.takeaways.join('. ')}.`);
      }
      if (sec.memoryHook) {
        parts.push(`للتثبيت السريع: ${sec.memoryHook}.`);
      }
      if (sec.examFocus) {
        parts.push(`تركيز الامتحان: ${sec.examFocus}.`);
      }
    });

    if (activeLesson.goldenTips && activeLesson.goldenTips.length > 0) {
      parts.push(`أهم نصائح الامتحان: ${activeLesson.goldenTips.join('. ')}.`);
    }

    return parts.join(' ');
  };

  const fetchChunkAudioUrl = (
    chunkText: string,
    voice: MaleVoiceId,
    signal: AbortSignal
  ): Promise<string> => {
    return fetch(apiUrl('/api/tts'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: chunkText, voice }),
      signal
    }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.audioBase64) {
        throw new Error(data?.error || 'تعذر تشغيل الصوت الحديث حالياً. حاول مرة أخرى.');
      }
      const objectUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      createdUrlsRef.current.push(objectUrl);
      return objectUrl;
    });
  };

  const playChunkAt = async (
    index: number,
    sessionId: number,
    voice: MaleVoiceId,
    signal: AbortSignal
  ) => {
    if (playbackSessionRef.current !== sessionId || signal.aborted) return;

    const total = chunksRef.current.length;
    if (index >= total) {
      stopAudio(true);
      return;
    }

    setAudioStatus('loading');
    setAudioProgress({ current: index + 1, total });

    if (!chunkPromiseCacheRef.current.has(index)) {
      chunkPromiseCacheRef.current.set(
        index,
        fetchChunkAudioUrl(chunksRef.current[index], voice, signal)
      );
    }

    // Background pre-fetch of next chunk so playback flows smoothly
    if (index + 1 < total && !chunkPromiseCacheRef.current.has(index + 1)) {
      const nextPromise = fetchChunkAudioUrl(chunksRef.current[index + 1], voice, signal);
      // Prevent unhandled rejection warning if aborted before awaited
      nextPromise.catch(() => undefined);
      chunkPromiseCacheRef.current.set(index + 1, nextPromise);
    }

    try {
      const url = await chunkPromiseCacheRef.current.get(index)!;
      if (playbackSessionRef.current !== sessionId || signal.aborted) return;

      const audio = new Audio(url);
      audioElRef.current = audio;

      audio.onended = () => {
        if (playbackSessionRef.current === sessionId) {
          void playChunkAt(index + 1, sessionId, voice, signal);
        }
      };

      audio.onerror = () => {
        if (playbackSessionRef.current === sessionId) {
          setAudioError('حدث خطأ أثناء تشغيل المقطع الصوتي.');
          stopAudio(false);
        }
      };

      await audio.play();
      if (playbackSessionRef.current === sessionId) {
        setAudioStatus('playing');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || playbackSessionRef.current !== sessionId) {
        return;
      }
      setAudioError(err?.message || 'تعذر تشغيل الصوت الحديث حالياً.');
      stopAudio(false);
    }
  };

  const handleTogglePauseResume = async () => {
    const audio = audioElRef.current;
    if (!audio) return;

    if (audioStatus === 'playing') {
      audio.pause();
      setAudioStatus('paused');
    } else if (audioStatus === 'paused') {
      try {
        await audio.play();
        setAudioStatus('playing');
      } catch {
        setAudioError('تعذر استئناف التشغيل الصوتي. اضغط تشغيل مرة أخرى.');
      }
    }
  };

  const handleListenMode = (mode: 'summary' | 'full', voiceOverride?: MaleVoiceId) => {
    if (!voiceOverride && audioMode === mode && audioStatus !== 'idle') {
      if (audioStatus === 'playing' || audioStatus === 'paused') {
        void handleTogglePauseResume();
      } else {
        stopAudio(true);
      }
      return;
    }

    const activeVoice = voiceOverride || selectedMaleVoice;
    stopAudio(true);

    const sourceText =
      mode === 'summary' ? getGoldenSummarySpeechText() : getFullLessonSpeechText();
    const chunks = splitArabicTextIntoChunks(sourceText, 480);

    if (chunks.length === 0) {
      setAudioError('لا يوجد نص متاح للقراءة الصوتية في هذا الدرس.');
      return;
    }

    const controller = new AbortController();
    abortCtrlRef.current = controller;
    chunksRef.current = chunks;
    const sessionId = playbackSessionRef.current;

    setAudioError(null);
    setAudioMode(mode);
    setAudioStatus('loading');
    setAudioProgress({ current: 1, total: chunks.length });

    void playChunkAt(0, sessionId, activeVoice, controller.signal);
  };

  const handleSelectMaleVoice = (voice: MaleVoiceId) => {
    setSelectedMaleVoice(voice);
    if (audioMode !== 'idle') {
      handleListenMode(audioMode, voice);
    }
  };

  if (!currentUnit || !activeLesson) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-700">
        <p className="text-slate-600 dark:text-slate-300">
          لا توجد وحدات دراسية مطابقة للترم المحدد حالياً. يمكنك التبديل إلى "كلا الترمين".
        </p>
      </div>
    );
  }

  // Combine static quizzes + dynamically generated AI quizzes
  const allLessonQuizzes = [...activeLesson.quizzes, ...generatedQuestions];

  // Extract unique subtopics for filtering
  const availableSubTopics = Array.from(
    new Set(allLessonQuizzes.map((q) => q.subTopic).filter(Boolean))
  ) as string[];

  const filteredQuizzes = allLessonQuizzes.filter((q) => {
    if (selectedSubTopicFilter === 'all') return true;
    return q.subTopic === selectedSubTopicFilter;
  });

  const handleSelectPracticeOption = (questionId: string, optIndex: number) => {
    setPracticeAnswers((prev) => ({
      ...prev,
      [questionId]: optIndex
    }));
  };

  const toggleClue = (questionId: string) => {
    setRevealedClues((prev) => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const handleGenerateAiQuestions = async () => {
    try {
      setIsGeneratingQuestions(true);
      const res = await fetch(apiUrl('/api/generate-questions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonTitle: activeLesson.title,
          grade: currentUnit.gradeId,
          context: activeLesson.summary
        })
      });
      const data = await res.json();
      if (data.questions && Array.isArray(data.questions)) {
        setGeneratedQuestions((prev) => [...prev, ...data.questions]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  const currentLessonIndex = currentUnit.lessons.findIndex((l) => l.id === activeLesson.id);
  const prevLesson = currentLessonIndex > 0 ? currentUnit.lessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < currentUnit.lessons.length - 1
      ? currentUnit.lessons[currentLessonIndex + 1]
      : null;

  // Unit mastery summary
  const unitMasteredCount = currentUnit.lessons.filter((l) => masteredLessons[l.id]).length;
  const unitTotalLessons = currentUnit.lessons.length;
  const unitMasteryPercent =
    unitTotalLessons > 0 ? Math.round((unitMasteredCount / unitTotalLessons) * 100) : 0;
  const isCurrentLessonMastered = Boolean(masteredLessons[activeLesson.id]);

  // Content sections & active slow step
  const totalSteps = activeLesson.contentSections.length;
  const safeStepIndex = Math.min(stepIndex, Math.max(0, totalSteps - 1));

  const getSectionMicroCheck = (sec: (typeof activeLesson.contentSections)[number], idx: number) => {
    if (sec.microCheck) return sec.microCheck;
    if (sec.subTopic) {
      const match = activeLesson.quizzes.find((q) => q.subTopic === sec.subTopic);
      if (match) return match;
    }
    if (activeLesson.quizzes.length > 0) {
      return activeLesson.quizzes[idx % activeLesson.quizzes.length];
    }
    return null;
  };

  const renderSectionCard = (
    sec: (typeof activeLesson.contentSections)[number],
    idx: number,
    isStepSingleMode: boolean
  ) => {
    const checkItem = getSectionMicroCheck(sec, idx);
    const checkKey = `${activeLesson.id}-sec-${idx}`;
    const selectedOpt = microCheckAnswers[checkKey];
    const hasAnsweredCheck = selectedOpt !== undefined;
    const concepts = activeLesson.keyConcepts || [];

    return (
      <div
        key={idx}
        className={`space-y-5 ${
          isStepSingleMode
            ? ''
            : 'pb-8 border-b border-slate-200/80 dark:border-slate-700/70 last:border-none'
        }`}
      >
        {/* Editorial Section Heading */}
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 rounded-xl bg-amber-600 text-white text-sm font-black flex items-center justify-center shrink-0 tabular-nums shadow-xs mt-0.5">
              {idx + 1}
            </span>
            <div>
              {sec.subTopic && (
                <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 tracking-wide mb-0.5">
                  محور الفهم · {sec.subTopic}
                </div>
              )}
              <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                {sec.heading}
              </h3>
            </div>
          </div>
        </div>

        {/* Simple Language Explanation Card */}
        {sec.simplifiedSummary && (
          <div className="bg-amber-50/75 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-700/50 p-4 sm:p-5 rounded-2xl space-y-2 shadow-xs">
            <div className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>يعني إيه الكلام ده ببساطة؟ (شرح بطيء ومبسط)</span>
            </div>
            <p className="text-sm sm:text-[15px] text-amber-950 dark:text-amber-100 leading-[1.85] font-bold">
              {renderEngagingText(sec.simplifiedSummary, concepts, highlightKeywords)}
            </p>
          </div>
        )}

        {/* Engaging Structured Reading Paragraphs */}
        <div className="space-y-3">
          {sec.paragraphs.map((p, pIdx) => {
            const { label, body } = splitLabelAndBody(p);
            const isLead = pIdx === 0 && sec.paragraphs.length > 1 && !label;
            return (
              <div
                key={pIdx}
                className={`rounded-2xl p-4 sm:px-5 sm:py-4 border transition-colors ${
                  isLead
                    ? 'bg-slate-50/95 dark:bg-slate-900/75 border-slate-200 dark:border-slate-700'
                    : 'bg-white dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-black flex items-center justify-center shrink-0 tabular-nums mt-1">
                    {pIdx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    {label && (
                      <div className="text-sm sm:text-[15px] font-black text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{label}</span>
                      </div>
                    )}
                    <p
                      className={`text-sm sm:text-[15.5px] leading-[1.95] text-slate-800 dark:text-slate-100 ${
                        isLead ? 'font-bold' : 'font-medium'
                      }`}
                    >
                      {renderEngagingText(body, concepts, highlightKeywords)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Fact Tiles / Bullet Points */}
        {sec.bulletPoints && sec.bulletPoints.length > 0 && (
          <div className="bg-slate-50/90 dark:bg-slate-900/50 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>أهم عناصر وخلاصة هذه الجزئية</span>
              </h4>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {sec.bulletPoints.length} نقاط أساسية
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sec.bulletPoints.map((bp, bIdx) => {
                const { label, body } = splitLabelAndBody(bp);
                return (
                  <div
                    key={bIdx}
                    className="flex items-start gap-2.5 bg-white dark:bg-slate-800/90 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/70 shadow-2xs"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                    <div className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200 min-w-0">
                      {label && (
                        <strong className="block text-slate-900 dark:text-white font-black mb-0.5">
                          {label}
                        </strong>
                      )}
                      <span className="font-medium">
                        {renderEngagingText(body, concepts, highlightKeywords)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Exam Focus & Takeaways & Memory Hook Visual Cards */}
        {(sec.examFocus || (sec.takeaways && sec.takeaways.length > 0) || sec.memoryHook) && (
          <div className="grid grid-cols-1 gap-3">
            {sec.examFocus && (
              <div className="bg-rose-50/75 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-4 rounded-2xl text-xs sm:text-sm text-rose-950 dark:text-rose-100 space-y-1">
                <div className="flex items-center gap-1.5 font-black text-rose-800 dark:text-rose-300">
                  <Target className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>تركيز واضع الامتحان في هذه النقطة</span>
                </div>
                <p className="leading-[1.85] font-semibold">
                  {renderEngagingText(sec.examFocus, concepts, highlightKeywords)}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sec.takeaways && sec.takeaways.length > 0 && (
                <div
                  className={`bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-4 rounded-2xl text-xs sm:text-sm text-amber-950 dark:text-amber-100 space-y-1.5 ${
                    !sec.memoryHook ? 'md:col-span-2' : ''
                  }`}
                >
                  <strong className="flex items-center gap-1.5 font-black text-amber-800 dark:text-amber-300">
                    <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>قاعدة ذهبية للفهم والاستنتاج</span>
                  </strong>
                  {sec.takeaways.map((t, tIdx) => (
                    <p key={tIdx} className="font-semibold leading-[1.85]">
                      {renderEngagingText(t, concepts, highlightKeywords)}
                    </p>
                  ))}
                </div>
              )}

              {sec.memoryHook && (
                <div
                  className={`bg-indigo-50/75 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 p-4 rounded-2xl text-xs sm:text-sm text-indigo-950 dark:text-indigo-100 space-y-1.5 ${
                    !(sec.takeaways && sec.takeaways.length > 0) ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-black text-indigo-800 dark:text-indigo-300">
                    <Brain className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>حيلة ذهنية سريعة لتثبيت المعلومة</span>
                  </div>
                  <p className="font-bold leading-[1.85]">
                    {renderEngagingText(sec.memoryHook, concepts, highlightKeywords)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inline Micro Check */}
        {checkItem && (
          <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                ✅ اختبر فهمك للحتة الصغيرة دي قبل ما نكمل:
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
              {checkItem.question}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {checkItem.options.map((opt, optIdx) => {
                let optClass =
                  'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-400';
                if (hasAnsweredCheck) {
                  if (optIdx === checkItem.correctAnswerIndex) {
                    optClass =
                      'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs';
                  } else if (selectedOpt === optIdx) {
                    optClass =
                      'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={optIdx}
                    onClick={() =>
                      setMicroCheckAnswers((prev) => ({
                        ...prev,
                        [checkKey]: optIdx
                      }))
                    }
                    className={`min-h-[44px] p-2.5 rounded-xl border text-right text-xs font-medium transition-all cursor-pointer ${optClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {hasAnsweredCheck && (
              <div className="text-xs p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-200">
                <strong className="text-emerald-700 dark:text-emerald-400 ml-1">
                  {selectedOpt === checkItem.correctAnswerIndex ? 'أحسنت! 👏' : 'انتبه:'}
                </strong>
                {checkItem.explanation}
              </div>
            )}
          </div>
        )}

        {/* Button to explore more questions on this section */}
        <div className="flex items-center justify-end pt-1">
          <button
            onClick={() => {
              setLessonTab('quiz_bank');
              if (sec.subTopic) {
                setSelectedSubTopicFilter(sec.subTopic);
              }
            }}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
          >
            <span>حل أسئلة أكتر على الجزئية دي ←</span>
          </button>
        </div>
      </div>
    );
  };

  const currentConceptCard =
    activeLesson.keyConcepts[Math.min(flashcardIndex, Math.max(0, activeLesson.keyConcepts.length - 1))];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
      
      {/* Mobile Compact Unit & Lesson Navigator (Phones & Tablets) */}
      <div className="lg:hidden space-y-2.5">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              اختر الوحدة ({displayUnits.length})
            </span>
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {currentUnit.term === 1 ? 'الترم الأول' : currentUnit.term === 2 ? 'الترم الثاني' : 'مراجعة نهاية العام'}
            </span>
          </div>

          {/* Horizontal Scrollable Unit Pills */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-0.5">
            {displayUnits.map((unit) => {
              const isActive = unit.id === currentUnit.id;
              return (
                <button
                  key={unit.id}
                  onClick={() => {
                    setSelectedUnitId(unit.id);
                    if (unit.lessons.length > 0) {
                      setSelectedLessonId(unit.lessons[0].id);
                    }
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {unit.title}
                </button>
              );
            })}
          </div>

          {/* Unit Mastery Progress on Mobile */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                دروس الوحدة ({unitTotalLessons})
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                تم إتقان {unitMasteredCount} من {unitTotalLessons} ({unitMasteryPercent}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${unitMasteryPercent}%` }}
              />
            </div>

            <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-0.5">
              {currentUnit.lessons.map((lesson, idx) => {
                const isActive = lesson.id === activeLesson.id;
                const isDone = Boolean(masteredLessons[lesson.id]);
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 dark:bg-amber-500 text-white border-slate-900 dark:border-amber-500 shadow-sm'
                        : isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isDone && <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                    <span>
                      {idx + 1}. {lesson.title.replace(/^الدرس\s+[^:]+:\s*/, '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Unit & Lesson Navigation Sidebar (4 cols on lg) */}
      <div className="hidden lg:block lg:col-span-4 space-y-4">
        {/* Unit Selector */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              الوحدات الدراسية المعتمدة
            </span>
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {currentUnit.term === 1 ? 'الفصل الدراسي الأول' : currentUnit.term === 2 ? 'الفصل الدراسي الثاني' : 'مراجعات نهاية العام'}
            </span>
          </div>

          <div className="space-y-1.5">
            {displayUnits.map((unit) => {
              const isActive = unit.id === currentUnit.id;
              return (
                <button
                  key={unit.id}
                  onClick={() => {
                    setSelectedUnitId(unit.id);
                    if (unit.lessons.length > 0) {
                      setSelectedLessonId(unit.lessons[0].id);
                    }
                  }}
                  className={`w-full text-right p-3 rounded-xl transition-all flex items-start justify-between gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 font-bold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300 border border-transparent'
                  }`}
                >
                  <div className="text-xs sm:text-sm">
                    <span className="block text-[11px] text-amber-600 dark:text-amber-400 mb-0.5">
                      {unit.category} · {unit.termLabel || (unit.term === 1 ? 'الفصل الدراسي الأول' : unit.term === 2 ? 'الفصل الدراسي الثاني' : 'مراجعات نهاية العام')}
                    </span>
                    <span>{unit.title}</span>
                  </div>
                  <span className="text-[11px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded shrink-0">
                    {unit.lessons.length} دروس
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lessons in Current Unit */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                تقدمك في الوحدة
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {unitMasteredCount} / {unitTotalLessons} ({unitMasteryPercent}%)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${unitMasteryPercent}%` }}
              />
            </div>
          </div>

          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            دروس: {currentUnit.title}
          </div>
          <div className="space-y-1.5">
            {currentUnit.lessons.map((lesson) => {
              const isActive = lesson.id === activeLesson.id;
              const isDone = Boolean(masteredLessons[lesson.id]);
              return (
                <button
                  key={lesson.id}
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full text-right p-2.5 rounded-xl transition-all flex items-center justify-between text-xs sm:text-sm cursor-pointer ${
                    isActive
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : isDone
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    {isDone && (
                      <CheckCircle
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-emerald-600'}`}
                      />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </span>
                  <span className={`text-[11px] shrink-0 mr-2 ${isActive ? 'text-amber-100' : 'text-slate-400'}`}>
                    {lesson.readTime}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Quiz CTA */}
        {activeLesson.quizzes.length > 0 && (
          <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-4 text-white shadow-sm">
            <h4 className="font-bold text-sm mb-1">جاهز لاختبار فهمك لهذا الدرس؟</h4>
            <p className="text-xs text-amber-100 mb-3">
              {activeLesson.quizzes.length} أسئلة باختيارات متعددة مع نموذج الإجابة.
            </p>
            <button
              onClick={() => onTakeLessonQuiz(activeLesson)}
              className="w-full min-h-[44px] py-2 bg-white text-amber-700 font-bold text-xs rounded-xl shadow-sm hover:bg-amber-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileQuestion className="w-4 h-4" />
              <span>ابدأ اختبار الدرس الآن</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area (8 cols on lg) */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        
        {/* Lesson Header Banner */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{currentUnit.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {activeLesson.term === 1 ? 'الترم الأول' : activeLesson.term === 2 ? 'الترم الثاني' : 'مراجعة نهاية العام'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeLesson.category}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Mastery Toggle Button */}
              <button
                onClick={() => toggleMastered(activeLesson.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isCurrentLessonMastered
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:border-emerald-500'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>{isCurrentLessonMastered ? 'تم إتقان الدرس ✓' : 'تحديد الدرس كمفهوم'}</span>
              </button>

              {/* Listen to Golden Summary Button */}
              <button
                onClick={() => handleListenMode('summary')}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  audioMode === 'summary'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                }`}
              >
                {audioMode === 'summary' && audioStatus === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : audioMode === 'summary' && audioStatus === 'playing' ? (
                  <Pause className="w-4 h-4" />
                ) : audioMode === 'summary' && audioStatus === 'paused' ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>
                  {audioMode === 'summary'
                    ? audioStatus === 'loading'
                      ? 'جاري تجهيز الملخص...'
                      : audioStatus === 'paused'
                        ? 'استئناف الملخص الذهبي'
                        : 'إيقاف مؤقت للملخص'
                    : 'استمع إلى الملخص الذهبي'}
                </span>
              </button>

              {/* Listen to Full Lesson Button */}
              <button
                onClick={() => handleListenMode('full')}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  audioMode === 'full'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500 shadow-xs'
                }`}
              >
                {audioMode === 'full' && audioStatus === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : audioMode === 'full' && audioStatus === 'playing' ? (
                  <Pause className="w-4 h-4" />
                ) : audioMode === 'full' && audioStatus === 'paused' ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Headphones className="w-4 h-4" />
                )}
                <span>
                  {audioMode === 'full'
                    ? audioStatus === 'loading'
                      ? `جاري تحضير الدرس (${audioProgress.current}/${audioProgress.total})`
                      : audioStatus === 'paused'
                        ? `استئناف الدرس (${audioProgress.current}/${audioProgress.total})`
                        : `جاري قراءة الدرس (${audioProgress.current}/${audioProgress.total})`
                    : 'استمع إلى الدرس كامل'}
                </span>
              </button>
            </div>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
            {activeLesson.title}
          </h2>

          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-3 leading-[1.9] bg-amber-50/80 dark:bg-slate-800/85 p-4 rounded-2xl border border-amber-200/80 dark:border-amber-700/50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-amber-900 dark:text-amber-300 font-black flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>الملخص الذهبي للدرس</span>
              </strong>
              <button
                onClick={() => handleListenMode('summary')}
                className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  audioMode === 'summary'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-100/70'
                }`}
              >
                {audioMode === 'summary' && audioStatus === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : audioMode === 'summary' && audioStatus === 'playing' ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {audioMode === 'summary' && audioStatus === 'playing'
                    ? 'إيقاف مؤقت'
                    : 'استمع إلى الملخص الذهبي'}
                </span>
              </button>
            </div>
            <p className="text-sm sm:text-[15px] leading-[1.9] font-semibold text-slate-800 dark:text-slate-100">
              {renderEngagingText(activeLesson.summary, activeLesson.keyConcepts || [], highlightKeywords)}
            </p>

            {/* Quick Interactive Key Concepts Explorer */}
            {activeLesson.keyConcepts.length > 0 && (
              <div className="pt-2.5 border-t border-amber-200/70 dark:border-slate-700 space-y-2">
                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  كلمات مفتاحية في الدرس (اضغط على أي كلمة لمعرفتها بسرعة):
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeLesson.keyConcepts.slice(0, 6).map((kc, kcIdx) => {
                    const isOpen = expandedConceptIdx === kcIdx;
                    return (
                      <button
                        key={kcIdx}
                        onClick={() => setExpandedConceptIdx(isOpen ? null : kcIdx)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          isOpen
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-amber-200 dark:border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        {kc.term}
                      </button>
                    );
                  })}
                </div>
                {expandedConceptIdx !== null && activeLesson.keyConcepts[expandedConceptIdx] && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-300/70 dark:border-amber-700/60 text-xs sm:text-sm space-y-1">
                    <div className="font-black text-amber-800 dark:text-amber-300">
                      {activeLesson.keyConcepts[expandedConceptIdx].term}
                    </div>
                    <p className="text-slate-800 dark:text-slate-100 font-semibold leading-relaxed">
                      {activeLesson.keyConcepts[expandedConceptIdx].simplifiedExplanation ||
                        activeLesson.keyConcepts[expandedConceptIdx].definition}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Active Modern Male Voice Audio Bar */}
          {audioMode !== 'idle' && (
            <div className="mt-3 p-3.5 rounded-xl bg-slate-900 text-white border border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  {audioStatus === 'loading' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <span>
                      {audioMode === 'summary'
                        ? 'القارئ الصوتي الحديث: الملخص الذهبي'
                        : 'القارئ الصوتي الحديث: الدرس كامل'}
                    </span>
                    {audioProgress.total > 1 && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-amber-300 tabular-nums">
                        الجزء {audioProgress.current} من {audioProgress.total}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {audioStatus === 'loading'
                      ? 'جاري توليد الصوت الرجالي الطبيعي...'
                      : audioStatus === 'paused'
                        ? 'متوقف مؤقتاً — اضغط استئناف للمتابعة'
                        : 'يعمل الآن بصوت معلم رجالي واضح'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Male Voice Tone Switcher */}
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
                  <button
                    onClick={() => handleSelectMaleVoice('Charon')}
                    className={`min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      selectedMaleVoice === 'Charon'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    صوت واضح
                  </button>
                  <button
                    onClick={() => handleSelectMaleVoice('Fenrir')}
                    className={`min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      selectedMaleVoice === 'Fenrir'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    صوت رخيم
                  </button>
                </div>

                {(audioStatus === 'playing' || audioStatus === 'paused') && (
                  <button
                    onClick={() => void handleTogglePauseResume()}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {audioStatus === 'playing' ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>استئناف</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={() => stopAudio(true)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>إيقاف</span>
                </button>
              </div>
            </div>
          )}

          {/* Audio Error Alert */}
          {audioError && (
            <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{audioError}</span>
              </div>
              <button
                onClick={() => setAudioError(null)}
                className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-800/50 font-bold hover:bg-rose-200 cursor-pointer shrink-0"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setLessonTab('content')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                lessonTab === 'content'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              الشرح التفصيلي البطيء
            </button>

            <button
              onClick={() => setLessonTab('quiz_bank')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer ${
                lessonTab === 'quiz_bank'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <span>أسئلة الدرس</span>
              <span className="text-[10px] px-1.5 py-0.5 bg-white/20 dark:bg-slate-800 rounded font-bold tabular-nums">
                {allLessonQuizzes.length}
              </span>
            </button>

            <button
              onClick={() => setLessonTab('qa')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer ${
                lessonTab === 'qa'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <span>بما تفسر وما النتائج</span>
              <span className="text-[10px] px-1.5 py-0.5 bg-white/20 dark:bg-slate-800 rounded font-bold tabular-nums">
                {activeLesson.examQuestions.length}
              </span>
            </button>

            <button
              onClick={() => setLessonTab('concepts')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer ${
                lessonTab === 'concepts'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <span>المفاهيم والبطاقات</span>
              <span className="text-[10px] px-1.5 py-0.5 bg-white/20 dark:bg-slate-800 rounded font-bold tabular-nums">
                {activeLesson.keyConcepts.length}
              </span>
            </button>

            <button
              onClick={() => setLessonTab('tips')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer ${
                lessonTab === 'tips'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>نصائح الامتحان</span>
            </button>
          </div>
        </div>

        {/* Tab Content Body */}
        <div className="p-5 sm:p-7">
          
          {/* TAB 1: Detailed Content Sections (Slow Step-by-Step + Full View) */}
          {lessonTab === 'content' && (
            <div className="space-y-6">
              {/* Mode Switcher Bar */}
              <div className="bg-slate-50 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setStudyMode('slow')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      studyMode === 'slow'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>وضع الشرح البطيء خطوة بخطوة</span>
                  </button>

                  <button
                    onClick={() => setStudyMode('full')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      studyMode === 'full'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <ListChecks className="w-4 h-4" />
                    <span>عرض الدرس بالكامل ({totalSteps})</span>
                  </button>

                  <button
                    onClick={() => setHighlightKeywords((prev) => !prev)}
                    aria-pressed={highlightKeywords}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      highlightKeywords
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Highlighter className="w-4 h-4" />
                    <span>{highlightKeywords ? 'تمييز الكلمات: مفعّل' : 'تمييز الكلمات: إظهار'}</span>
                  </button>
                </div>

                {studyMode === 'slow' && totalSteps > 0 && (
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums px-2">
                    الخطوة {safeStepIndex + 1} من {totalSteps}
                  </span>
                )}
              </div>

              {/* Slow Mode Step Progress Bar & Pills */}
              {studyMode === 'slow' && totalSteps > 1 && (
                <div className="space-y-2">
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${Math.round(((safeStepIndex + 1) / totalSteps) * 100)}%` }}
                    />
                  </div>
                  <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                    {activeLesson.contentSections.map((s, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => setStepIndex(sIdx)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                          sIdx === safeStepIndex
                            ? 'bg-slate-900 dark:bg-amber-500 text-white border-slate-900 dark:border-amber-500'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        الجزئية {sIdx + 1}: {s.subTopic || s.heading.slice(0, 26)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Render Either Single Step or Full Sections */}
              {studyMode === 'slow' ? (
                <div className="space-y-6">
                  {activeLesson.contentSections[safeStepIndex] &&
                    renderSectionCard(activeLesson.contentSections[safeStepIndex], safeStepIndex, true)}

                  {/* Stepper Controls */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                      disabled={safeStepIndex === 0}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>الخطوة السابقة</span>
                    </button>

                    {safeStepIndex < totalSteps - 1 ? (
                      <button
                        onClick={() => setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
                        className="min-h-[44px] px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>الخطوة التالية في الدرس</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (!isCurrentLessonMastered) {
                            toggleMastered(activeLesson.id);
                          }
                          setLessonTab('quiz_bank');
                        }}
                        className="min-h-[44px] px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>أتممت كل الخطوات! انتقل لبنك أسئلة الدرس</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  {activeLesson.contentSections.map((sec, idx) =>
                    renderSectionCard(sec, idx, false)
                  )}
                </div>
              )}

              {/* Bottom Ask AI CTA */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  هل تحتاج لشرح أبطأ أو أمثلة إضافية لنقطة معينة في هذا الدرس؟
                </span>
                <button
                  onClick={() => onOpenAiTutorWithQuery(`اشرح لي بالتفصيل البطيء درس: ${activeLesson.title}`)}
                  className="min-h-[44px] px-4 py-2 bg-amber-50 hover:bg-amber-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>اسأل المعلم الذكي عن هذا الدرس</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Comprehensive Question Bank (سؤال على كل حتة) */}
          {lessonTab === 'quiz_bank' && (
            <div className="space-y-6">
              
              {/* Header with Subtopic Filters */}
              <div className="bg-slate-50 dark:bg-slate-900/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <FileQuestion className="w-4 h-4 text-amber-600" />
                      <span>بنك أسئلة وتدريبات الدرس (على كل جزئية سؤال)</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      يوجد {allLessonQuizzes.length} سؤال تغطي كافة أركان ومفاهيم الدرس.
                    </p>
                  </div>

                  {/* AI Questions Generator Button */}
                  <button
                    onClick={handleGenerateAiQuestions}
                    disabled={isGeneratingQuestions}
                    className="min-h-[44px] px-3.5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isGeneratingQuestions ? 'جاري توليد أسئلة جديدة...' : 'توليد أسئلة إضافية ذكية'}</span>
                  </button>
                </div>

                {/* Subtopic Filter Tags */}
                {availableSubTopics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 ml-1">
                      فرز حسب الجزئية:
                    </span>
                    <button
                      onClick={() => setSelectedSubTopicFilter('all')}
                      className={`min-h-[38px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        selectedSubTopicFilter === 'all'
                          ? 'bg-amber-600 text-white font-bold'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      جميع الجزئيات ({allLessonQuizzes.length})
                    </button>
                    {availableSubTopics.map((sub, sIdx) => {
                      const count = allLessonQuizzes.filter((q) => q.subTopic === sub).length;
                      return (
                        <button
                          key={sIdx}
                          onClick={() => setSelectedSubTopicFilter(sub)}
                          className={`min-h-[38px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            selectedSubTopicFilter === sub
                              ? 'bg-amber-600 text-white font-bold'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {sub} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Questions List */}
              <div className="space-y-5">
                {filteredQuizzes.map((q, qIndex) => {
                  const userAnswer = practiceAnswers[q.id];
                  const hasAnswered = userAnswer !== undefined;
                  const isClueOpen = revealedClues[q.id] || false;

                  return (
                    <div
                      key={q.id || qIndex}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-xs space-y-3"
                    >
                      {/* Question meta badge */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          سؤال رقم {qIndex + 1}
                        </span>
                        {q.subTopic && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            الجزئية: {q.subTopic}
                          </span>
                        )}
                      </div>

                      {/* Question text */}
                      <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-relaxed">
                        {q.question}
                      </h4>

                      {/* Interactive Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt: string, optIdx: number) => {
                          let optStyle = 'border-slate-200 dark:border-slate-700 hover:border-amber-400 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200';

                          if (hasAnswered) {
                            if (optIdx === q.correctAnswerIndex) {
                              optStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold';
                            } else if (userAnswer === optIdx) {
                              optStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              onClick={() => handleSelectPracticeOption(q.id, optIdx)}
                              className={`min-h-[46px] p-3 rounded-xl border text-right text-xs sm:text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${optStyle}`}
                            >
                              <span>{opt}</span>
                              {hasAnswered && optIdx === q.correctAnswerIndex && (
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mr-2" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Deconstruction & Understanding Toggle */}
                      <div className="pt-2">
                        <button
                          onClick={() => toggleClue(q.id)}
                          className="min-h-[40px] text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>{isClueOpen ? 'إخفاء مفتاح فهم السؤال' : '🎯 كيف تفهم هذا السؤال وتفك شفرته؟'}</span>
                        </button>

                        {/* Clue Breakdown Content */}
                        {isClueOpen && (
                          <div className="mt-3 p-4 bg-amber-50/80 dark:bg-slate-900/90 rounded-xl border border-amber-200 dark:border-slate-700 text-xs sm:text-sm space-y-2.5">
                            {q.questionClue && (
                              <div>
                                <span className="font-bold text-amber-900 dark:text-amber-200 block">
                                  🔑 الكلمة المفتاحية وفك الشفرة:
                                </span>
                                <p className="text-slate-700 dark:text-slate-300 mt-0.5">{q.questionClue}</p>
                              </div>
                            )}

                            <div>
                              <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                                ✅ التفسير النموذجي المعتمد للإجابة:
                              </span>
                              <p className="text-slate-700 dark:text-slate-300 mt-0.5">{q.explanation}</p>
                            </div>

                            {q.wrongAnswersWhy && q.wrongAnswersWhy.length > 0 && (
                              <div>
                                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                  🔍 لماذا باقي الخيارات غير صحيحة؟
                                </span>
                                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400 mt-1 text-xs">
                                  {q.wrongAnswersWhy.map((why: string, wIdx: number) => (
                                    <li key={wIdx}>{why}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 3: Exam Reasoning Questions (بما تفسر، ما النتائج، دلل) */}
          {lessonTab === 'qa' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-xs sm:text-sm text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-800 flex items-center justify-between">
                <span>💡 أسئلة التفكير والتعليل المقالية مع طريقة فك شفرة السؤال لتجنب أخطاء التصحيح:</span>
                <span className="font-bold">{activeLesson.examQuestions.length} سؤال مقالي</span>
              </div>

              {activeLesson.examQuestions.map((qa, qIdx) => (
                <div
                  key={qIdx}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                      {qa.type === 'bama-tofassir'
                        ? 'بما تفسر؟'
                        : qa.type === 'ma-nataeg'
                        ? 'ما النتائج المترتبة على؟'
                        : qa.type === 'matha-yahdoth'
                        ? 'ماذا يحدث إذا؟'
                        : qa.type === 'qaren'
                        ? 'قارن بين'
                        : 'دلل تاريخياً / جغرافياً'}
                    </span>
                    {qa.subTopic && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        الجزئية: {qa.subTopic}
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                    {qa.question}
                  </h4>

                  {/* Deconstruction clue */}
                  {qa.deconstructionTip && (
                    <div className="bg-amber-50/60 dark:bg-slate-900/60 p-3 rounded-xl border border-amber-200/50 dark:border-slate-700 text-xs text-amber-950 dark:text-amber-200">
                      <strong className="block mb-0.5">🎯 كيف تفهم وتفك شفرة هذا السؤال؟</strong>
                      <p>{qa.deconstructionTip}</p>
                    </div>
                  )}

                  {/* Model Answer */}
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl leading-[1.85] border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                      الإجابة النموذجية المعتمدة في الامتحان:
                    </span>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {renderEngagingText(qa.answer, activeLesson.keyConcepts || [], highlightKeywords)}
                    </p>
                  </div>

                  {/* Common mistake callout */}
                  {qa.commonMistake && (
                    <div className="bg-rose-50/70 dark:bg-rose-950/30 p-3 rounded-xl border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                      <strong>⚠️ خطأ شائع يقع فيه الطلاب: </strong>
                      {renderEngagingText(qa.commonMistake, activeLesson.keyConcepts || [], highlightKeywords)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: Key Concepts + Interactive Flashcards */}
          {lessonTab === 'concepts' && (
            <div className="space-y-5">
              {/* Toggle between List and Flashcards */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setConceptsView('list')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      conceptsView === 'list'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    عرض كل المصطلحات
                  </button>
                  <button
                    onClick={() => {
                      setConceptsView('flashcards');
                      setIsCardFlipped(false);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      conceptsView === 'flashcards'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>بطاقات الفهم التفاعلية</span>
                  </button>
                </div>

                {conceptsView === 'flashcards' && activeLesson.keyConcepts.length > 0 && (
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    بطاقة {flashcardIndex + 1} من {activeLesson.keyConcepts.length}
                  </span>
                )}
              </div>

              {conceptsView === 'flashcards' && currentConceptCard ? (
                <div className="space-y-4">
                  <button
                    onClick={() => setIsCardFlipped((prev) => !prev)}
                    className="w-full min-h-[220px] p-6 sm:p-8 rounded-2xl border-2 border-amber-300 dark:border-amber-700/70 bg-gradient-to-br from-amber-50 to-white dark:from-slate-900 dark:to-slate-800 shadow-sm text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-all hover:shadow-md"
                  >
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      {currentConceptCard.category}
                    </span>

                    {!isCardFlipped ? (
                      <>
                        <h4 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                          {currentConceptCard.term}
                        </h4>
                        <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-2 flex items-center gap-1">
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>اضغط على البطاقة لإظهار المعنى والتبسيط الذهني</span>
                        </p>
                      </>
                    ) : (
                      <div className="space-y-2.5 max-w-xl text-right">
                        <h4 className="text-sm font-black text-amber-700 dark:text-amber-400 text-center">
                          {currentConceptCard.term}
                        </h4>
                        <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 leading-relaxed text-center">
                          {currentConceptCard.definition}
                        </p>
                        {currentConceptCard.simplifiedExplanation && (
                          <div className="bg-amber-100/70 dark:bg-slate-700/70 p-2.5 rounded-xl text-xs text-amber-950 dark:text-amber-200">
                            <strong>💡 ببساطة: </strong>
                            {currentConceptCard.simplifiedExplanation}
                          </div>
                        )}
                        {currentConceptCard.example && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 text-center">
                            <strong>مثال: </strong>
                            {currentConceptCard.example}
                          </div>
                        )}
                      </div>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setFlashcardIndex((prev) => Math.max(0, prev - 1));
                        setIsCardFlipped(false);
                      }}
                      disabled={flashcardIndex === 0}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>البطاقة السابقة</span>
                    </button>

                    <button
                      onClick={() => setIsCardFlipped((prev) => !prev)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer"
                    >
                      {isCardFlipped ? 'إخفاء الإجابة' : 'اكشف التعريف'}
                    </button>

                    <button
                      onClick={() => {
                        setFlashcardIndex((prev) =>
                          Math.min(activeLesson.keyConcepts.length - 1, prev + 1)
                        );
                        setIsCardFlipped(false);
                      }}
                      disabled={flashcardIndex >= activeLesson.keyConcepts.length - 1}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <span>البطاقة التالية</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeLesson.keyConcepts.map((item, cIdx) => (
                    <div
                      key={cIdx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                          {item.term}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {item.category}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-[1.85] font-medium">
                        {renderEngagingText(item.definition, activeLesson.keyConcepts || [], highlightKeywords)}
                      </p>

                      {item.simplifiedExplanation && (
                        <div className="bg-amber-50 dark:bg-slate-900 p-3 rounded-xl border border-amber-200/60 dark:border-slate-700 text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
                          <strong>💡 التبسيط الذهني للمصطلح: </strong>
                          {renderEngagingText(item.simplifiedExplanation, activeLesson.keyConcepts || [], highlightKeywords)}
                        </div>
                      )}

                      {item.example && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong>مثال توضيحي: </strong>
                          {renderEngagingText(item.example, activeLesson.keyConcepts || [], highlightKeywords)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Golden Tips */}
          {lessonTab === 'tips' && (
            <div className="space-y-3">
              <div className="p-4 sm:p-5 bg-amber-50/70 dark:bg-slate-800 rounded-2xl border border-amber-200 dark:border-amber-800/60 space-y-3">
                <h4 className="font-bold text-sm sm:text-base text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-500" />
                  <span>توجيهات لجان تصحيح الامتحانات لدرجة التفوق (الدرجة النهائية):</span>
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                  {activeLesson.goldenTips.map((tip, tIdx) => (
                    <li key={tIdx} className="flex items-start gap-2.5 bg-white/85 dark:bg-slate-900/70 p-3.5 rounded-xl border border-amber-100 dark:border-slate-700 leading-[1.85]">
                      <span className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                        {tIdx + 1}
                      </span>
                      <span className="font-medium">
                        {renderEngagingText(tip, activeLesson.keyConcepts || [], highlightKeywords)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Thumb-Friendly Bottom Lesson Navigation + Quick Quiz Action */}
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                onClick={() => prevLesson && setSelectedLessonId(prevLesson.id)}
                disabled={!prevLesson}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
                <span>الدرس السابق</span>
              </button>

              <button
                onClick={() => nextLesson && setSelectedLessonId(nextLesson.id)}
                disabled={!nextLesson}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>الدرس التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                onClick={() => toggleMastered(activeLesson.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isCurrentLessonMastered
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>{isCurrentLessonMastered ? 'تم إتقان الدرس ✓' : 'تم فهم هذا الدرس ✓'}</span>
              </button>

              {activeLesson.quizzes.length > 0 && (
                <button
                  onClick={() => onTakeLessonQuiz(activeLesson)}
                  className="min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileQuestion className="w-4 h-4" />
                  <span>ابدأ اختبار هذا الدرس ({activeLesson.quizzes.length} أسئلة)</span>
                </button>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
