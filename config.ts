// عنوان سيرفر الذكاء الاصطناعي (Gemini).
// في الويب العادي يُترك فارغاً (نفس النطاق). في تطبيق الأندرويد يُحدَّد وقت البناء
// عبر المتغير VITE_API_BASE_URL (مثال: https://tpss-api.onrender.com).
const base = ((import.meta as any).env?.VITE_API_BASE_URL ?? '') as string;

export const API_BASE_URL = base.replace(/\/+$/, '');

export const apiUrl = (path: string) => `${API_BASE_URL}${path}`;
