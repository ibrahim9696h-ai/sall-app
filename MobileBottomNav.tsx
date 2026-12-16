import React from 'react';
import { BookOpen, Award, FileText, MapPin, Sparkles } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: 'lessons' | 'quizzes' | 'revision' | 'maps';
  setActiveTab: (tab: 'lessons' | 'quizzes' | 'revision' | 'maps') => void;
  onOpenAiTutor: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenAiTutor,
}) => {
  const items: {
    id: 'lessons' | 'quizzes' | 'revision' | 'maps';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'lessons', label: 'الدروس', icon: BookOpen },
    { id: 'quizzes', label: 'الاختبارات', icon: Award },
    { id: 'revision', label: 'المراجعة', icon: FileText },
    { id: 'maps', label: 'الخرائط', icon: MapPin },
  ];

  const handleSelectTab = (tab: 'lessons' | 'quizzes' | 'revision' | 'maps') => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav
      aria-label="التنقل السفلي للهاتف"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe print:hidden"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] w-full rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-amber-600 dark:text-amber-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'scale-105' : ''}`} />
              <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          onClick={onOpenAiTutor}
          className="flex flex-col items-center justify-center min-h-[44px] w-full rounded-xl text-amber-700 dark:text-amber-300 font-bold cursor-pointer"
        >
          <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">
            المعلم
          </span>
        </button>
      </div>
    </nav>
  );
};
