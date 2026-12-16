import { Unit } from '../types/curriculum';
import { GRADES_LIST } from './gradesList';

const gradeCache = new Map<string, Unit[]>();
const inflightLoads = new Map<string, Promise<Unit[]>>();

async function importGradeModule(gradeId: string): Promise<Unit[]> {
  switch (gradeId) {
    case 'grade-4': {
      const mod = await import('./grades/grade4Units');
      return mod.GRADE4_UNITS;
    }
    case 'grade-5': {
      const mod = await import('./grades/grade5Units');
      return mod.GRADE5_UNITS;
    }
    case 'grade-6': {
      const mod = await import('./grades/grade6Units');
      return mod.GRADE6_UNITS;
    }
    case 'prep-1': {
      const mod = await import('./grades/prep1Expanded');
      return mod.PREP1_UNITS;
    }
    case 'prep-2': {
      const mod = await import('./grades/prep2Expanded');
      return mod.PREP2_UNITS;
    }
    case 'prep-3': {
      const mod = await import('./grades/prep3Expanded');
      return mod.PREP3_UNITS;
    }
    case 'sec-1': {
      const mod = await import('./grades/sec1Expanded');
      return mod.SEC1_UNITS;
    }
    case 'sec-2': {
      const mod = await import('./grades/sec2Expanded');
      return mod.SEC2_UNITS;
    }
    case 'sec-3': {
      const mod = await import('./grades/sec3Expanded');
      return mod.SEC3_UNITS;
    }
    default: {
      const mod = await import('./grades/grade4Units');
      return mod.GRADE4_UNITS;
    }
  }
}

export function getCachedGradeUnits(gradeId: string): Unit[] | undefined {
  return gradeCache.get(gradeId);
}

export async function loadGradeUnits(gradeId: string): Promise<Unit[]> {
  const cached = gradeCache.get(gradeId);
  if (cached) return cached;

  const existingPromise = inflightLoads.get(gradeId);
  if (existingPromise) return existingPromise;

  const loadPromise = importGradeModule(gradeId)
    .then((units) => {
      gradeCache.set(gradeId, units);
      inflightLoads.delete(gradeId);
      return units;
    })
    .catch((err) => {
      inflightLoads.delete(gradeId);
      throw err;
    });

  inflightLoads.set(gradeId, loadPromise);
  return loadPromise;
}

export async function loadAllUnitsMap(): Promise<Record<string, Unit[]>> {
  const entries = await Promise.all(
    GRADES_LIST.map(async (grade) => {
      const units = await loadGradeUnits(grade.id);
      return [grade.id, units] as const;
    })
  );
  return Object.fromEntries(entries);
}
