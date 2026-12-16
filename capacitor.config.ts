import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tpss.socialstudies',
  appName: 'صل',
  webDir: 'dist',
  android: {
    // ممنوع http غير المشفّر؛ سيرفر الذكاء الاصطناعي لازم يكون https
    allowMixedContent: false,
  },
};

export default config;
