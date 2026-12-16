import { Unit } from '../types/curriculum';
import { GRADE4_UNITS } from './grades/grade4Units';
import { GRADE5_UNITS } from './grades/grade5Units';
import { GRADE6_UNITS } from './grades/grade6Units';
import { PREP_UNITS } from './grades/prepCurriculum';
import { SECONDARY_UNITS } from './grades/secondaryCurriculum';

export { OFFICIAL_MOE_LIBRARY_URL, GRADES_LIST } from './gradesList';

export const UNITS_DATA: Record<string, Unit[]> = {
  'grade-4': GRADE4_UNITS,
  'grade-5': GRADE5_UNITS,
  'grade-6': GRADE6_UNITS,
  ...PREP_UNITS,
  ...SECONDARY_UNITS
};

export { ASSESSMENT_EXAMS, EXAM_CAPSULES } from './examsAndCapsules';
