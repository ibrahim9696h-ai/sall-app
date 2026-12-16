import React from 'react';
import { Moon, Sun, Sparkles, BookOpen, MapPin, Award, FileText, Smartphone, Tablet, Monitor } from 'lucide-react';
import { LOGO_ASSET } from '../assets/logoAsset';
import { PWAInstallButton } from './PWAInstallButton';
import type { DevicePreference } from './DeviceSelectorModal';

interface HeaderProps {
  activeTab: 'lessons' | 'quizzes' | 'revision' | 'maps';
  setActiveTab: (tab: 'lessons' | 'quizzes' | 'revision' | 'maps') => void;
  onOpenAiTutor: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  selectedGradeName: string;
  devicePreference: DevicePreference | null;
  onOpenDeviceSelector: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenAiTutor,
  darkMode,
  setDarkMode,
  devicePreference,
  onOpenDeviceSelector,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors print:hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Compact h-12 on mobile to respect 15% sticky height cap with bottom nav, h-16 on desktop */}
        <div className="flex items-center justify-between gap-2 md:gap-8 h-12 md:h-16">
          
          {/* Zone 1: Single text element wordmark with clean emblem */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <img
              src={LOGO_ASSET.logo}
              alt="شعار TPSS"
              width={40}
              height={40}
              decoding="async"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.endsWith(LOGO_ASSET.fallbackLogo)) {
                  target.src = LOGO_ASSET.fallbackLogo;
                }
              }}
              className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl object-cover shadow-sm border border-amber-500/30 shrink-0 bg-amber-100 dark:bg-amber-950"
            />
            <a
              href="/"
              className="text-sm sm:text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <span className="md:hidden">TPSS للدراسات</span>
              <span className="hidden md:inline">المنصة التكنولوجية للدراسات (TPSS)</span>
            </a>
          </div>

          {/* Zone 2: 4 clean single-line nav links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              onClick={() => setActiveTab('lessons')}
              className={`flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'lessons'
                  ? 'text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-600 dark:border-amber-400'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>شرح الدروس</span>
            </button>

            <button
              onClick={() => setActiveTab('quizzes')}
              className={`flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'quizzes'
                  ? 'text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-600 dark:border-amber-400'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>التقييمات والامتحانات الرسمية</span>
            </button>

            <button
              onClick={() => setActiveTab('revision')}
              className={`flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'revision'
                  ? 'text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-600 dark:border-amber-400'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>كبسولة ليلة الامتحان</span>
            </button>

            <button
              onClick={() => setActiveTab('maps')}
              className={`flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'maps'
                  ? 'text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-600 dark:border-amber-400'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>الخرائط الصماء</span>
            </button>
          </nav>

          {/* Zone 3: Device Switcher + Mobile Install + Theme Toggle on phone, AI Tutor + Theme Toggle on desktop */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={onOpenDeviceSelector}
              aria-label="تغيير نوع الجهاز"
              title="اختيار نوع الجهاز (تليفون / آيباد / كمبيوتر)"
              className="min-h-[40px] md:min-h-[44px] px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-amber-700 dark:text-slate-300 dark:hover:text-amber-300 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 transition-colors cursor-pointer"
            >
              {devicePreference === 'phone' ? (
                <Smartphone className="w-4 h-4 text-amber-600" />
              ) : devicePreference === 'tablet' ? (
                <Tablet className="w-4 h-4 text-amber-600" />
              ) : (
                <Monitor className="w-4 h-4 text-amber-600" />
              )}
              <span className="hidden sm:inline">
                {devicePreference === 'phone'
                  ? 'تليفون'
                  : devicePreference === 'tablet'
                    ? 'آيباد'
                    : devicePreference === 'desktop'
                      ? 'كمبيوتر'
                      : 'الجهاز'}
              </span>
            </button>

            <div className="md:hidden">
              <PWAInstallButton compact />
            </div>

            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label="تبديل المظهر"
              className="min-h-[40px] min-w-[40px] md:min-h-[44px] md:min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={onOpenAiTutor}
              className="hidden md:flex px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 rounded-lg shadow-sm transition-colors items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>المعلم الذكي السريع ⚡</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
