import { Unit } from '../../types/curriculum';
import { PREP1_UNITS } from './prep1Expanded';
import { PREP2_UNITS } from './prep2Expanded';
import { PREP3_UNITS } from './prep3Expanded';

export const PREP_UNITS: Record<string, Unit[]> = {
  'prep-1': PREP1_UNITS,
  'prep-2': PREP2_UNITS,
  'prep-3': PREP3_UNITS
};
