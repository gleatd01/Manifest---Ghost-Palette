export type GradeBand = 'K-2' | '3-5' | '6-8' | '9-12';

export type ChallengeKind =
  | 'visual_match'
  | 'multiple_choice'
  | 'true_false'
  | 'timeline_order'
  | 'cause_effect';

export type SymbolIconId =
  | 'flag'
  | 'eagle'
  | 'bell'
  | 'statue'
  | 'ship'
  | 'scroll'
  | 'capitol'
  | 'wagon'
  | 'train'
  | 'scales'
  | 'rocket'
  | 'globe'
  | 'compass';

export interface ScriptureMoral {
  reference: string;
  verse: string;
  moralTitle: string;
  moral: string;
}

export interface FactCard {
  year: string;
  title: string;
  fact: string;
  symbol: SymbolIconId;
}

export interface TimelineItem {
  id: string;
  label: string;
  year: number;
}

export interface HistoryChallenge {
  id: string;
  kind: ChallengeKind;
  prompt: string;
  /** Optional visual emblem shown for K-2 symbol challenges or milestone cards */
  symbol?: SymbolIconId;
  /** For multiple_choice, visual_match, true_false, cause_effect */
  options?: string[];
  correctIndex?: number;
  /** For timeline_order: items in scrambled display order; correct order is ascending by year */
  timelineItems?: TimelineItem[];
  hint: string;
  explanation: string;
  /** Whether this question is included in the gated Grade Mastery Boss exam */
  bossExam?: boolean;
}

export interface GradeLevelData {
  id: string;
  gradeNumber: number; // 0 = K, 1..12 = Grades 1..12
  shortLabel: string;  // "K", "1", ... "12"
  label: string;       // "Kindergarten", "1st Grade", ... "12th Grade"
  band: GradeBand;
  eraTitle: string;
  readingLevel: string;
  accentColor: string;
  symbol: SymbolIconId;
  bossName: string;
  bossTitle: string;
  bossGreeting: string;
  passThresholdPct: number;
  scripture: ScriptureMoral;
  factCards: FactCard[];
  challenges: HistoryChallenge[];
}

export interface GradeBandFile {
  band: GradeBand;
  schemaVersion: number;
  contentPolicy: string;
  grades: GradeLevelData[];
}

export interface PlayerProgress {
  /** Highest unlocked gradeNumber (0 = Kindergarten .. 12 = 12th Grade) */
  unlockedGrade: number;
  /** Map of gradeId -> best star rating (1..3) */
  gradeStars: Record<string, number>;
  /** Map of gradeId -> best boss mastery percentage */
  gradeBestPct: Record<string, number>;
  /** Map of gradeId -> whether study/practice round was completed */
  practiceDone: Record<string, boolean>;
  graduated: boolean;
  readAloud: boolean;
  soundEnabled: boolean;
}
