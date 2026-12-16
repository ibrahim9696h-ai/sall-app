import React from 'react';
import { GradeInfo } from '../types/curriculum';
import { CheckCircle2 } from 'lucide-react';

interface GradeSelectorProps {
  grades: GradeInfo[];
  selectedGradeId: string;
  onSelectGrade: (id: string) => void;
}

export const GradeSelector: React.FC<GradeSelectorProps> = ({
  grades,
  selectedGradeId,
  onSelectGrade
}) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            الصفوف والمراحل الدراسية
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            اختر الصف الدراسي لاستعراض الدروس والاختبارات
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold shrink-0 tabular-nums">
          {grades.length} صفوف
        </div>
      </div>

      {/* Mobile Compact 3-Column Quick Tap Grid (All 9 grades fit cleanly on phone without scrolling) */}
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        {grades.map((grade) => {
          const isSelected = grade.id === selectedGradeId;
          const shortGradeLabel = grade.name
            .replace('الصف ', '')
            .replace('الابتدائي', 'ابتدائي')
            .replace('الإعدادي', 'إعدادي')
            .replace('الثانوي', 'ثانوي');

          return (
            <button
              key={grade.id}
              onClick={() => onSelectGrade(grade.id)}
              className={`min-h-[56px] p-2 rounded-xl text-center transition-all border flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-[0.98] ${
                isSelected
                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm font-bold'
                  : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <span className={`text-[10px] leading-none ${isSelected ? 'text-amber-100' : 'text-slate-400 dark:text-slate-400'}`}>
                {grade.stage === 'primary' ? 'ابتدائي' : grade.stage === 'preparatory' ? 'إعدادي' : 'ثانوي'}
              </span>
              <span className="text-xs font-bold leading-tight line-clamp-2">
                {shortGradeLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tablet & Desktop Detailed Grade Cards */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {grades.map((grade) => {
          const isSelected = grade.id === selectedGradeId;

          return (
            <button
              key={grade.id}
              onClick={() => onSelectGrade(grade.id)}
              className={`p-4 rounded-xl text-right transition-all border relative flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/10 dark:bg-amber-500/15 border-amber-500 dark:border-amber-400 shadow-sm'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1 text-[11px]">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    {grade.stageName}
                  </span>
                  <span className="font-bold text-slate-500 dark:text-slate-400">
                    {grade.badge || 'المنهج القومي'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <h3 className={`text-base font-bold ${
                    isSelected
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-900 dark:text-white'
                  }`}>
                    {grade.name}
                  </h3>
                  {isSelected && (
                    <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                  {grade.summary}
                </p>
              </div>

              <div className="pt-2.5 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate max-w-[170px]">{grade.subjectTitle}</span>
                <span className={`font-semibold shrink-0 ${isSelected ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300'}`}>
                  {isSelected ? 'الصف الحالي' : 'فتح المنهج'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
