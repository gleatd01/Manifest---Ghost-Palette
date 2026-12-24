import k2Raw from './grades_k_2.json';
import g35Raw from './grades_3_5.json';
import g68Raw from './grades_6_8.json';
import g912Raw from './grades_9_12.json';
import { GradeBand, GradeMathData, MathBandFile } from '../types/math';

const bandFiles: MathBandFile[] = [
  k2Raw as unknown as MathBandFile,
  g35Raw as unknown as MathBandFile,
  g68Raw as unknown as MathBandFile,
  g912Raw as unknown as MathBandFile,
];

export const ALL_GRADES: GradeMathData[] = bandFiles
  .flatMap((file) => file.grades)
  .sort((a, b) => a.gradeNumber - b.gradeNumber);

export const BAND_META: { id: GradeBand; title: string; subtitle: string; badge: string }[] = [
  {
    id: 'K-2',
    title: 'Primary Foundations (K–2)',
    subtitle: 'Counting, Shapes, Place Value, Coins & Early Operations',
    badge: 'Grades K–2'
  },
  {
    id: '3-5',
    title: 'Elementary Mastery (3–5)',
    subtitle: 'Multiplication, Fractions, Decimals, Angles, Volume & PEMDAS',
    badge: 'Grades 3–5'
  },
  {
    id: '6-8',
    title: 'Middle School Bridge (6–8)',
    subtitle: 'Ratios, Percents, Negative Numbers, Linear Equations & Pythagoras',
    badge: 'Grades 6–8'
  },
  {
    id: '9-12',
    title: 'High School Honors (9–12)',
    subtitle: 'Algebra I & II, Geometry Proofs, Trig, Pre-Calc, Stats & Calculus',
    badge: 'Grades 9–12'
  }
];

export function getGradeById(id: string): GradeMathData | undefined {
  return ALL_GRADES.find((g) => g.id === id);
}
