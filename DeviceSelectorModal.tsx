import React from 'react';
import phoneImg from '../assets/optimized/device_phone.webp';
import ipadImg from '../assets/optimized/device_ipad.webp';
import computerImg from '../assets/optimized/device_computer.webp';
import { Smartphone, Tablet, Monitor, CheckCircle2 } from 'lucide-react';

export type DevicePreference = 'phone' | 'tablet' | 'desktop';

interface DeviceSelectorModalProps {
  isOpen: boolean;
  currentDevice: DevicePreference | null;
  onSelectDevice: (device: DevicePreference) => void;
  onClose?: () => void;
}

const DEVICE_OPTIONS: {
  id: DevicePreference;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'phone',
    title: 'تليفون (موبايل)',
    subtitle: 'أزرار كبيرة مريحة للمس وشريط تنقل سفلي سريع بيد واحدة.',
    badge: 'شاشة صغيرة',
    image: phoneImg,
    Icon: Smartphone,
  },
  {
    id: 'tablet',
    title: 'آيباد / تابلت',
    subtitle: 'عرض متوازن ومريح للقراءة والامتحانات والكتابة باللمس.',
    badge: 'شاشة متوسطة',
    image: ipadImg,
    Icon: Tablet,
  },
  {
    id: 'desktop',
    title: 'كمبيوتر / لاب توب',
    subtitle: 'عرض كامل واسع يجمع قائمة الدروس والشرح والخرائط معاً.',
    badge: 'شاشة واسعة',
    image: computerImg,
    Icon: Monitor,
  },
];

export const DeviceSelectorModal: React.FC<DeviceSelectorModalProps> = ({
  isOpen,
  currentDevice,
  onSelectDevice,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-selector-title"
    >
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
        {/* Top Header */}
        <div className="px-5 py-4 sm:px-7 sm:py-5 bg-gradient-to-l from-amber-50 to-white dark:from-slate-800 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block mb-0.5">
              أهلاً بك في المنصة التكنولوجية للدراسات الاجتماعية
            </span>
            <h2
              id="device-selector-title"
              className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white"
            >
              ما الجهاز الذي تستخدمه الآن؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              اختر جهازك لنضبط لك واجهة المنصة وحجم القراءة بأفضل شكل مريح
            </p>
          </div>
          {currentDevice && onClose && (
            <button
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer shrink-0"
            >
              إغلاق
            </button>
          )}
        </div>

        {/* 3 Visual Device Cards */}
        <div className="p-4 sm:p-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
          {DEVICE_OPTIONS.map(({ id, title, subtitle, badge, image, Icon }) => {
            const isSelected = currentDevice === id;

            return (
              <button
                key={id}
                onClick={() => onSelectDevice(id)}
                className={`group text-right rounded-2xl border-2 overflow-hidden transition-all flex sm:flex-col items-center sm:items-stretch cursor-pointer active:scale-[0.99] ${
                  isSelected
                    ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/30 shadow-md ring-2 ring-amber-500/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-amber-500 hover:shadow-md'
                }`}
              >
                {/* Device Illustration */}
                <div className="w-28 sm:w-full aspect-[4/3] bg-amber-50/60 dark:bg-slate-800 shrink-0 overflow-hidden relative">
                  <img
                    src={image}
                    alt={title}
                    width={480}
                    height={360}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {isSelected && (
                    <div className="absolute top-2 left-2 bg-amber-600 text-white rounded-full p-1 shadow">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}
                </div>

                {/* Device Details */}
                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{badge}</span>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {subtitle}
                    </p>
                  </div>

                  <span
                    className={`mt-1 inline-flex items-center justify-center min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      isSelected
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 group-hover:bg-amber-600 group-hover:text-white'
                    }`}
                  >
                    {isSelected ? 'الجهاز المختار ✓' : `اختيار ${title.split(' ')[0]}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DeviceSelectorModal;
