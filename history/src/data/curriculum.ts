import k2Data from './grades_k_2.json';
import g35Data from './grades_3_5.json';
import g68Data from './grades_6_8.json';
import g912Data from './grades_9_12.json';
import type { GradeBandFile, GradeLevelData } from '../types/history';

const BAND_FILES: GradeBandFile[] = [
  k2Data as GradeBandFile,
  g35Data as GradeBandFile,
  g68Data as GradeBandFile,
  g912Data as GradeBandFile,
];

export const ALL_GRADES: GradeLevelData[] = BAND_FILES
  .flatMap((file) => file.grades)
  .sort((a, b) => a.gradeNumber - b.gradeNumber);

export function getGradeByNumber(gradeNumber: number): GradeLevelData | undefined {
  return ALL_GRADES.find((g) => g.gradeNumber === gradeNumber);
}

export function getGradeById(id: string): GradeLevelData | undefined {
  return ALL_GRADES.find((g) => g.id === id);
}

export const BAND_META = [
  { band: 'K-2' as const, title: 'Early Explorers (K–2)', subtitle: 'Symbols, Holidays & Community', color: '#38bdf8' },
  { band: '3-5' as const, title: 'Founding Builders (3–5)', subtitle: 'Colonies, Revolution & Civics', color: '#22c55e' },
  { band: '6-8' as const, title: 'Nation Shapers (6–8)', subtitle: 'Expansion, Civil War & Reconstruction', color: '#f97316' },
  { band: '9-12' as const, title: 'Policy Scholars (9–12)', subtitle: 'Industry, Global Policy & Modern Era', color: '#ec4899' },
];
