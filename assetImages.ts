/**
 * Centralized Optimized Asset Images for TPSS Platform
 * WebP compressed assets bundled cleanly in Vite dev and production builds.
 */
import logoWebp from './optimized/logo.webp';
import grade6Webp from './optimized/grade6.webp';
import secondaryWebp from './optimized/secondary.webp';

export const ASSET_IMAGES = {
  logo: logoWebp,
  hero: logoWebp,
  grade6: grade6Webp,
  quiz: logoWebp,
  secondary: secondaryWebp,
  // Reliable public fallback URLs
  fallbackLogo: '/logo.jpg',
  fallbackHero: '/hero.jpg',
  fallbackGrade6: '/grade6.jpg',
  fallbackQuiz: '/quiz.jpg',
  fallbackSecondary: '/secondary.jpg',
};

export default ASSET_IMAGES;
