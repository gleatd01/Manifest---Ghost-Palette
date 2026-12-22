export type KeyboardLayoutId = 'qwerty_us' | 'qwerty_uk' | 'dvorak' | 'colemak';

export type InputMode = 'both' | 'physical' | 'touch';

export type MistakeMode = 'stop_and_fix' | 'keep_flowing';

export type MascotId = 'owlet' | 'fox' | 'turtle' | 'bunny';

export type FingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'THUMB'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export interface KeyDef {
  code: string;
  label: string;
  shiftLabel?: string;
  finger: FingerId;
  width?: number;
  isHomeBump?: boolean;
  isShift?: 'left' | 'right';
  isSpecial?: 'backspace' | 'tab' | 'caps' | 'enter' | 'space';
}

export interface TypingConfig {
  configured: boolean;
  childName: string;
  mascot: MascotId;
  layout: KeyboardLayoutId;
  inputMode: InputMode;
  mistakeMode: MistakeMode;
  targetWpm: number;
  showFingerColors: boolean;
  showHandsGuide: boolean;
  showNextKeyGlow: boolean;
  requireShift: boolean;
  sfx: boolean;
  metronomeBpm: number;
  readAloud: boolean;
  autoSentenceCaseOcr: boolean;
}

export interface KeyStat {
  hits: number;
  misses: number;
  totalMs: number;
}

export interface ItemResult {
  stars: 0 | 1 | 2 | 3;
  bestWpm: number;
  bestAccuracy: number;
  completions: number;
  lastPlayedAt: string;
}

export interface TypingProgress {
  config: TypingConfig;
  keyStats: Record<string, KeyStat>;
  results: Record<string, ItemResult>;
  totalCharsTyped: number;
  totalMinutes: number;
  streakDays: number;
  lastActiveDate?: string;
  unlockedBadges: string[];
}

export interface StoryDef {
  id: string;
  title: string;
  source: string;
  stage: number;
  stageName: string;
  focusKeys: string;
  targetWpm: number;
  ageNote: string;
  tip: string;
  pages: string[];
  coverColor: string;
  emoji: string;
}

export interface ComicPanelDef {
  id: string;
  sceneKey: string;
  speaker: string;
  caption?: string;
  sfxText?: string;
  bubbleText: string;
  bgFrom: string;
  bgTo: string;
}

export type ComicSeriesCategory = 'superhero' | 'cosmic' | 'classic';

export interface ComicStripDef {
  id: string;
  title: string;
  subtitle: string;
  source: string;
  stage: number;
  targetWpm: number;
  panels: ComicPanelDef[];
  accentColor: string;
  series: string;
  issueNumber: number;
  category: ComicSeriesCategory;
  heroEmoji: string;
}

export interface OcrWordBox {
  text: string;
  startIdx: number;
  endIdx: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OcrComicItem {
  id: string;
  title: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  text: string;
  words: OcrWordBox[];
  createdAt: string;
}

export interface TypingTip {
  id: string;
  category: 'posture' | 'fingers' | 'rhythm' | 'accuracy' | 'speed' | 'eyes';
  title: string;
  shortCoach: string;
  details: string;
  drillHint: string;
}

export interface BigramDrill {
  id: string;
  title: string;
  focus: string;
  description: string;
  text: string;
  targetWpm: number;
}
