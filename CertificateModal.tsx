import React, { useState } from 'react';
import { Award, Printer, X, Check, Star } from 'lucide-react';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  gradeName: string;
  score: number;
  total: number;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  isOpen,
  onClose,
  gradeName,
  score,
  total
}) => {
  if (!isOpen) return null;

  const [studentName, setStudentName] = useState<string>('طالب متميز');
  const percentage = Math.round((score / total) * 100);

  const getTier = () => {
    if (percentage >= 90) return 'امتياز مع مرتبة الشرف الأولى 🌟';
    if (percentage >= 80) return 'جيد جداً مرتفع 🎖️';
    if (percentage >= 65) return 'جيد مبارك 👏';
    return 'شهادة مشاركة وتشجيع 📚';
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[94dvh] overflow-y-auto print:max-h-none print:p-0 print:border-none print:shadow-none">
        
        {/* Modal Controls (Hidden in print) */}
        <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 print:hidden bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">اسم الطالب:</label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="flex-1 min-w-0 min-h-[40px] px-3 py-1 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-base sm:text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
              placeholder="اكتب اسمك هنا"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              className="min-h-[40px] px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Canvas */}
        <div className="p-4 sm:p-10 relative bg-gradient-to-b from-amber-50/40 via-white to-amber-50/30 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-center border-4 sm:border-8 border-double border-amber-600/40 m-2 sm:m-4 rounded-2xl">
          
          {/* Top Crest */}
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 rounded-full bg-amber-500/10 border-2 border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Award className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>

          <span className="text-[11px] sm:text-xs tracking-wide text-amber-700 dark:text-amber-400 font-bold block mb-1">
            جمهورية مصر العربية · وزارة التربية والتعليم
          </span>

          <h2 className="text-lg sm:text-3xl font-black text-slate-900 dark:text-white tracking-wide mb-2">
            شهادة تفوق وتقدير في الدراسات الاجتماعية
          </h2>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 sm:mb-6">
            تُمنح هذه الشهادة تقديراً للتميز الدراسي في اختبارات المنهج المصري القومي
          </p>

          {/* Student Name */}
          <div className="my-4 sm:my-6 py-2 border-b-2 border-dashed border-amber-500/50 max-w-md mx-auto">
            <span className="text-xs text-slate-400 block mb-1">تشهد المنصة بأن الطالب / الطالبة:</span>
            <span className="text-xl sm:text-3xl font-black text-amber-700 dark:text-amber-300">
              {studentName}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-lg mx-auto leading-relaxed mb-5 sm:mb-6">
            قد اجتاز بنجاح وتفوق اختبارات منهج <strong className="text-slate-900 dark:text-white">{gradeName}</strong> بنسبة إتقان بلغت (<strong className="text-amber-600 dark:text-amber-400 tabular-nums">{percentage}%</strong>) وحصل على تقدير:
          </p>

          <div className="inline-block px-4 sm:px-5 py-2 bg-amber-500/15 border border-amber-500/40 rounded-xl text-amber-800 dark:text-amber-200 font-black text-sm sm:text-lg mb-6 sm:mb-8">
            {getTier()}
          </div>

          {/* Footer of the certificate */}
          <div className="grid grid-cols-2 gap-4 pt-4 sm:pt-6 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
            <div className="text-right">
              <span className="block font-bold text-slate-800 dark:text-slate-200">التاريخ:</span>
              <span>{new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
            <div className="text-left">
              <span className="block font-bold text-slate-800 dark:text-slate-200">ختم الاعتماد:</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">منصة TPSS للدراسات</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
