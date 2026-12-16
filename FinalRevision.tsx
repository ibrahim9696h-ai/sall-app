import React, { useState } from 'react';
import { ExamNightCapsule } from '../types/curriculum';
import { 
  FileText, 
  Printer, 
  Calendar, 
  Users, 
  HelpCircle, 
  Award, 
  Sparkles, 
  Check, 
  Download 
} from 'lucide-react';

interface FinalRevisionProps {
  capsules: ExamNightCapsule[];
  selectedGradeId: string;
}

export const FinalRevision: React.FC<FinalRevisionProps> = ({
  capsules,
  selectedGradeId
}) => {
  const currentCapsule =
    capsules.find((c) => c.gradeId === selectedGradeId) || capsules[0];

  const [activeSection, setActiveSection] = useState<'qa' | 'figures' | 'dates' | 'rules'>('qa');

  const handlePrint = () => {
    window.print();
  };

  if (!currentCapsule) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-700">
        <p className="text-slate-600 dark:text-slate-300">
          لا توجد كبسولة مراجعة مخصصة لهذا الصف حالياً.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Top Banner with Print Button */}
      <div className="bg-gradient-to-r from-amber-600 to-amber-700 rounded-2xl p-5 sm:p-8 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-white/20 rounded-md mb-2 inline-block">
            {currentCapsule.gradeName}
          </span>
          <h2 className="text-lg sm:text-2xl font-black">
            {currentCapsule.title}
          </h2>
          <p className="text-xs sm:text-sm text-amber-100 mt-1 max-w-xl">
            الملخص المركز الذي لا يخرج عنه امتحان نهاية الفصل الدراسي، مجمع من نماذج الوزارة والامتحانات الرسمية.
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="min-h-[44px] px-4 py-2 bg-white text-amber-800 hover:bg-amber-50 font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer print:hidden"
        >
          <Printer className="w-4 h-4" />
          <span>طباعة المراجعة كملزمة</span>
        </button>
      </div>

      {/* Revision Section Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto no-scrollbar print:hidden">
        <button
          onClick={() => setActiveSection('qa')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 cursor-pointer ${
            activeSection === 'qa'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>بما تفسر وما النتائج</span>
        </button>

        <button
          onClick={() => setActiveSection('figures')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 cursor-pointer ${
            activeSection === 'figures'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>أهم الشخصيات</span>
        </button>

        <button
          onClick={() => setActiveSection('dates')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 cursor-pointer ${
            activeSection === 'dates'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>التواريخ الهامة</span>
        </button>

        <button
          onClick={() => setActiveSection('rules')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 cursor-pointer ${
            activeSection === 'rules'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>القواعد الذهبية</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        
        {/* SECTION 1: Top QA */}
        {(activeSection === 'qa' || typeof window === 'undefined') && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span>أولاً: أسئلة (بما تفسر) المتوقعة في الامتحان</span>
              </h3>
              <div className="space-y-3">
                {currentCapsule.topBamaTofassir.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 text-amber-700 dark:text-amber-400">
                      {idx + 1}. {item.q}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                      <strong>جـ: </strong>{item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <span>ثانياً: أسئلة (ما النتائج المترتبة على)</span>
              </h3>
              <div className="space-y-3">
                {currentCapsule.topMaNataeg.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 text-blue-700 dark:text-blue-400">
                      {idx + 1}. {item.q}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                      <strong>جـ: </strong>{item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: Figures */}
        {activeSection === 'figures' && (
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              شخصيات تاريخية لا يخلو منها الامتحان
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentCapsule.pivotalFigures.map((fig, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-base text-slate-900 dark:text-white">
                      {fig.name}
                    </h4>
                    <span className="text-xs px-2 py-0.5 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 rounded">
                      {fig.title}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {fig.contribution}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 3: Key Dates */}
        {activeSection === 'dates' && (
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              الخط الزمني لأهم الأحداث والمعارك والفتوحات
            </h3>
            <div className="relative border-r-2 border-amber-500/40 pr-6 space-y-6 mr-3">
              {currentCapsule.keyDates.map((item, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -right-[31px] top-1 w-4 h-4 rounded-full bg-amber-600 border-2 border-white dark:border-slate-800"></div>
                  <span className="inline-block px-2.5 py-0.5 bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold text-xs rounded mb-1">
                    {item.year}
                  </span>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {item.event}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 4: Golden Rules */}
        {activeSection === 'rules' && (
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
              نصائح مصححي الامتحانات للحصول على الدرجة النهائية
            </h3>
            <div className="space-y-3">
              {currentCapsule.goldenRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 flex items-start gap-3"
                >
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                    {rule}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
