import React from 'react';
import { Search, Sparkles, Calendar } from 'lucide-react';
import { SchoolStage } from '../types/curriculum';
import { LOGO_ASSET } from '../assets/logoAsset';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  selectedStage: SchoolStage | 'all';
  setSelectedStage: (stage: SchoolStage | 'all') => void;
  selectedTerm: 1 | 2 | 3 | 'all';
  setSelectedTerm: (term: 1 | 2 | 3 | 'all') => void;
  onOpenAiTutor: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  searchQuery,
  setSearchQuery,
  selectedStage,
  setSelectedStage,
  selectedTerm,
  setSelectedTerm,
  onOpenAiTutor
}) => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-amber-50/40 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800 py-5 sm:py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center">
          
          {/* Editorial Content Column */}
          <div className="lg:col-span-8 flex flex-col justify-center">
            
            {/* Clean Unboxed Metadata without pills */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm text-amber-700 dark:text-amber-400 font-semibold mb-2">
              <span>المنصة التكنولوجية للدراسات الاجتماعية</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>TPSS</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>المنهج المصري القومي</span>
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight mb-2 sm:mb-3 [text-wrap:balance]">
              منظومة الدراسات الاجتماعية والتاريخ والجغرافيا الرقمية
            </h1>

            <p className="hidden sm:block text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-5 max-w-2xl">
              تغطية متوازنة لجميع الصفوف الدراسية من الصف الرابع الابتدائي وحتى الثالث الثانوي بالنظام المصري القومي، مع توزيع دقيق للدروس بحسب مقررات وزارة التربية والتعليم للترمين الأول والثاني، ومراجعات نهاية العام وامتحانات المحافظات.
            </p>

            {/* Interactive Search Bar (16px text on mobile prevents iOS Safari zoom) */}
            <div className="relative max-w-xl mb-3 sm:mb-5">
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في المنهج (بما تفسر، ذات الصواري، بارليف، أطلس)..."
                className="w-full min-h-[44px] pr-11 pl-12 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 text-base sm:text-sm shadow-sm transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 left-0 px-3 flex items-center text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  مسح
                </button>
              )}
            </div>

            {/* Quick Unboxed Stats */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              <span>9 صفوف دراسية كاملة</span>
              <span aria-hidden="true">·</span>
              <span>الترمين ومراجعة نهاية العام</span>
              <span aria-hidden="true">·</span>
              <span>تصحيح فوري للامتحانات</span>
            </div>

          </div>

          {/* Platform Emblem Card */}
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 shadow-sm flex items-center gap-3.5 sm:gap-4">
              <img
                src={LOGO_ASSET.logo}
                alt="شعار المنصة التكنولوجية للدراسات الاجتماعية TPSS"
                width={96}
                height={96}
                decoding="async"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.endsWith(LOGO_ASSET.fallbackLogo)) {
                    target.src = LOGO_ASSET.fallbackLogo;
                  }
                }}
                className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl object-cover border border-amber-500/30 shadow-md shrink-0 bg-amber-100 dark:bg-amber-950"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block">
                  TPSS Platform
                </span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  المنصة التكنولوجية للدراسات
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                  نظام التقييم والتعلم التفاعلي لمناهج جمهورية مصر العربية
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <button
                    onClick={onOpenAiTutor}
                    className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer min-h-[36px]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>اسأل المعلم الذكي ←</span>
                  </button>
                  <div className="hidden md:block">
                    <PWAInstallButton />
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Dual Filter Deck: Stage Filter + Explicit Term Filter (Horizontally scrollable single-line on phones) */}
        <div className="mt-4 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Stage Filter */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setSelectedStage('all')}
              className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedStage === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              كل المراحل
            </button>
            <button
              onClick={() => setSelectedStage('primary')}
              className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedStage === 'primary'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الابتدائية (4، 5، 6)
            </button>
            <button
              onClick={() => setSelectedStage('preparatory')}
              className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedStage === 'preparatory'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الإعدادية (1، 2، 3)
            </button>
            <button
              onClick={() => setSelectedStage('secondary')}
              className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedStage === 'secondary'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الثانوية (1، 2، 3)
            </button>
          </div>

          {/* Explicit Term Filter */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 p-1 bg-amber-100/60 dark:bg-slate-800 rounded-xl border border-amber-300/40 dark:border-slate-700">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 px-2 flex items-center gap-1 whitespace-nowrap shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              <span>الفصل:</span>
            </span>
            <button
              onClick={() => setSelectedTerm('all')}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedTerm === 'all'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setSelectedTerm(1)}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedTerm === 1
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700'
              }`}
            >
              الترم الأول
            </button>
            <button
              onClick={() => setSelectedTerm(2)}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedTerm === 2
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700'
              }`}
            >
              الترم الثاني
            </button>
            <button
              onClick={() => setSelectedTerm(3)}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedTerm === 3
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700'
              }`}
            >
              مراجعة نهاية العام
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
