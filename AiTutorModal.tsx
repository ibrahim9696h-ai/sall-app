import React, { useState, useRef, useEffect, useMemo } from 'react';
import { apiUrl } from '../config';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  Check,
  Square,
  Zap,
  RotateCcw,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import type { Unit } from '../types/curriculum';

interface AiTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  gradeId: string;
  gradeName: string;
  units: Unit[];
  initialQuery?: string;
}

interface SourceLink {
  url: string;
  title?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
  isStreaming?: boolean;
  isCached?: boolean;
  sources?: SourceLink[];
}

// Per-grade in-memory cache for fast repeat recall
const responseCache: Record<string, { text: string; sources?: SourceLink[] }> = {};

export const AiTutorModal: React.FC<AiTutorModalProps> = ({
  isOpen,
  onClose,
  gradeId,
  gradeName,
  units,
  initialQuery = ''
}) => {
  const curriculumContext = useMemo(() => {
    return units
      .map(
        (u) =>
          `- ${u.title} (${u.termLabel}): ${u.lessons.map((l) => l.title).join(' | ')}`
      )
      .join('\n');
  }, [units]);

  const suggestedQuestions = useMemo(() => {
    const picked: string[] = [];
    for (const unit of units) {
      for (const lesson of unit.lessons) {
        if (lesson.examQuestions.length > 0) {
          picked.push(lesson.examQuestions[0].question);
        } else {
          picked.push(`اشرح لي بالتفصيل: ${lesson.title}`);
        }
        if (picked.length >= 4) break;
      }
      if (picked.length >= 4) break;
    }
    return picked;
  }, [units]);

  const buildWelcomeMessage = (targetGradeName: string): ChatMessage => ({
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    text: `مرحباً بك يا بطل! أنا "المعلم الذكي" المتخصص حصرياً في منهج (${targetGradeName}) للدراسات الاجتماعية.
🔍 أبحث بعمق في دروس صفك لأعطيك إجابات شاملة وموثقة للامتحان، ولا أرد على أي أسئلة خارج منهج صفك المقرر.`,
    time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
  });

  const [query, setQuery] = useState<string>(initialQuery);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(gradeName)
  ]);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [copiedIdx, setCopiedIdx] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const lastGradeRef = useRef<string>(gradeId);

  // Reset welcome context if the student switches to a different grade
  useEffect(() => {
    if (lastGradeRef.current !== gradeId) {
      lastGradeRef.current = gradeId;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
      setMessages([buildWelcomeMessage(gradeName)]);
    }
  }, [gradeId, gradeName]);

  // Auto-scroll on new message or stream chunk
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  // If initialQuery is provided on open, pre-fill
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  if (!isOpen) return null;

  const quickPrefixes = [
    'بما تفسر: ',
    'ما النتائج المترتبة على: ',
    'دلل تاريخياً على: ',
    'قارن بين: ',
    'ما المقصود بـ: '
  ];

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant') {
          return [
            ...prev.slice(0, -1),
            { ...last, isStreaming: false, text: last.text + '\n\n*(تم إيقاف البحث)*' }
          ];
        }
        return prev;
      });
    }
  };

  const handleSend = async (questionText?: string) => {
    const textToSend = (questionText || query).trim();
    if (!textToSend || isStreaming) return;

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `asst-${Date.now() + 1}`;
    const currentTime = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const cacheKey = `${gradeId}::${textToSend}`;

    const cachedEntry = responseCache[cacheKey];
    if (cachedEntry) {
      setMessages((prev) => [
        ...prev,
        { id: userMessageId, role: 'user', text: textToSend, time: currentTime },
        {
          id: assistantMessageId,
          role: 'assistant',
          text: cachedEntry.text,
          sources: cachedEntry.sources,
          time: currentTime,
          isCached: true
        }
      ]);
      setQuery('');
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: userMessageId, role: 'user', text: textToSend, time: currentTime },
      {
        id: assistantMessageId,
        role: 'assistant',
        text: '',
        time: currentTime,
        isStreaming: true
      }
    ]);
    setQuery('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(apiUrl('/api/tutor'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream'
        },
        body: JSON.stringify({
          query: textToSend,
          grade: gradeName,
          gradeId,
          curriculumContext,
          stream: true
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error || `تعذر الاتصال بالمعلم الذكي (${response.status})`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';
        let accumulatedSources: SourceLink[] = [];
        let streamError = '';
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data:')) continue;
            const dataStr = trimmed.replace(/^data:\s*/, '');

            if (dataStr === '[DONE]') {
              break;
            }

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                streamError = parsed.error;
              }
              if (parsed.text) {
                accumulated += parsed.text;
                setMessages((prev) => {
                  const copy = [...prev];
                  const lastIdx = copy.findIndex((m) => m.id === assistantMessageId);
                  if (lastIdx !== -1) {
                    copy[lastIdx] = {
                      ...copy[lastIdx],
                      text: accumulated,
                      isStreaming: true
                    };
                  }
                  return copy;
                });
              }
              if (Array.isArray(parsed.sources)) {
                accumulatedSources = parsed.sources;
              }
            } catch {
              // Ignore partial JSON chunks
            }
          }
        }

        if (streamError && !accumulated.trim()) {
          throw new Error(streamError);
        }

        if (accumulated.trim()) {
          responseCache[cacheKey] = {
            text: accumulated,
            sources: accumulatedSources
          };
        }

        setMessages((prev) => {
          const copy = [...prev];
          const lastIdx = copy.findIndex((m) => m.id === assistantMessageId);
          if (lastIdx !== -1) {
            copy[lastIdx] = {
              ...copy[lastIdx],
              text: accumulated || 'لم يتم استلام رد. حاول إعادة صياغة سؤالك.',
              sources: accumulatedSources,
              isStreaming: false
            };
          }
          return copy;
        });
      } else {
        const data = await response.json();
        const replyText = data.reply || data.error || 'لم يتم استلام رد.';
        if (data.reply) {
          responseCache[cacheKey] = { text: replyText };
        }

        setMessages((prev) => {
          const copy = [...prev];
          const lastIdx = copy.findIndex((m) => m.id === assistantMessageId);
          if (lastIdx !== -1) {
            copy[lastIdx] = {
              ...copy[lastIdx],
              text: replyText,
              isStreaming: false
            };
          }
          return copy;
        });
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return;
      }
      console.error('Tutor Error:', err);
      setMessages((prev) => {
        const copy = [...prev];
        const lastIdx = copy.findIndex((m) => m.id === assistantMessageId);
        if (lastIdx !== -1) {
          copy[lastIdx] = {
            ...copy[lastIdx],
            text: err?.message || 'تعذر الاتصال بالمعلم الذكي حالياً. حاول مرة أخرى.',
            isStreaming: false
          };
        }
        return copy;
      });
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(id);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-none sm:rounded-3xl border-0 sm:border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl flex flex-col h-[100dvh] sm:h-[650px] sm:max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 dark:bg-amber-400/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  المعلم الذكي TPSS
                </h3>
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-700/60 shadow-2xs">
                  <ShieldCheck className="w-3 h-3" />
                  <span>منهج {gradeName} فقط</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                بحث معمّق في الدراسات الاجتماعية · يرفض الأسئلة خارج المنهج
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setMessages([buildWelcomeMessage(gradeName)])}
              title="محادثة جديدة"
              className="p-2 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Stream Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-1 shadow-2xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[88%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed relative group ${
                  msg.role === 'user'
                    ? 'bg-amber-600 text-white rounded-br-none shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-700 shadow-2xs'
                }`}
              >
                {msg.role === 'assistant' && !msg.text && msg.isStreaming ? (
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium py-1">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span>جاري البحث بعمق في منهج ({gradeName})...</span>
                  </div>
                ) : (
                  <div className="whitespace-pre-line font-normal">
                    {msg.text}
                    {msg.isStreaming && (
                      <span className="inline-block w-2 h-4 bg-amber-500 ml-1 animate-pulse align-middle" />
                    )}
                  </div>
                )}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-1">
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block">
                      مصادر البحث الموثقة:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:border-amber-500 hover:text-amber-600 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[180px]">
                            {src.title || 'مرجع تعليمي'}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 text-[10px] opacity-75 border-t border-black/5 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span>{msg.time}</span>
                    {msg.isCached && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold flex items-center gap-0.5">
                        <Zap className="w-2.5 h-2.5" />
                        استرجاع فوري
                      </span>
                    )}
                  </div>

                  {msg.role === 'assistant' && msg.text && (
                    <button
                      onClick={() => handleCopy(msg.text, msg.id)}
                      className="hover:underline flex items-center gap-1 cursor-pointer font-medium"
                    >
                      {copiedIdx === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">تم النسخ</span>
                        </>
                      ) : (
                        <span>نسخ الإجابة</span>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-1 shadow-2xs">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Prefix Starters */}
        <div className="px-3 sm:px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 overflow-x-auto flex items-center gap-1.5 text-[11px] no-scrollbar">
          <span className="text-slate-400 shrink-0 font-medium ml-1">صيغ سريعة:</span>
          {quickPrefixes.map((prefix, idx) => (
            <button
              key={idx}
              onClick={() => setQuery((prev) => (prev.startsWith(prefix) ? prev : prefix + prev))}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-slate-700 dark:text-slate-300 font-medium shrink-0 cursor-pointer transition-colors"
            >
              {prefix}
            </button>
          ))}
        </div>

        {/* Grade-Specific Suggested Quick Questions */}
        {messages.length <= 3 && suggestedQuestions.length > 0 && (
          <div className="px-3 sm:px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 overflow-x-auto no-scrollbar flex items-center gap-2">
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold shrink-0">
              أسئلة من منهج صفك:
            </span>
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                disabled={isStreaming}
                className="px-2.5 py-1 text-[11px] font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:border-amber-500 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar with Stop & Send */}
        <div className="p-3 sm:p-4 pb-safe border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`اسأل سؤالاً في منهج ${gradeName}...`}
              disabled={isStreaming}
              className="flex-1 min-h-[44px] px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all placeholder:text-slate-400"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                className="min-h-[44px] px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold shadow-sm shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>إيقاف</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!query.trim()}
                aria-label="إرسال"
                className="min-h-[44px] min-w-[44px] p-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl disabled:opacity-40 transition-colors cursor-pointer shadow-sm flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
