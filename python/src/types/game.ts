export interface SkinDef {
  id: string;
  name: string;
  colors: string[];
  glow: string;
  eyeAccent: string;
}

export interface SnakeSnapshot {
  id: string;
  name: string;
  skinId: string;
  isBot: boolean;
  isSelf: boolean;
  mass: number;
  radius: number;
  angle: number;
  boost: boolean;
  pts: [number, number][];
}

export interface OrbSnapshot {
  id: number;
  x: number;
  y: number;
  r: number;
  c: string;
  m: number; // 1 if mega orb
  l: number; // 1 if loot orb
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  mass: number;
  isBot: boolean;
  isSelf: boolean;
}

export interface RadarBlip {
  id: string;
  x: number;
  y: number;
  r: number;
  self?: boolean;
  bot?: boolean;
  orb?: boolean;
}

export interface SelfSnapshot {
  id: string;
  x: number;
  y: number;
  mass: number;
  radius: number;
  length: number;
  zoom: number;
  tier: string;
  kills: number;
  alive: boolean;
  boost: boolean;
  rank: number;
  totalSnakes: number;
  hiddenMicroCount: number;
  minVisibleRadius: number;
  ate?: number;
  ateMega?: boolean;
}

export interface PythonStateSnapshot {
  worldRadius: number;
  hideRatio: number;
  fadeStartRatio: number;
  self: SelfSnapshot;
  snakes: SnakeSnapshot[];
  orbs: OrbSnapshot[];
  leaderboard: LeaderboardEntry[];
  radar: RadarBlip[];
}

export interface DeathSummary {
  finalMass: number;
  peakTier: string;
  kills: number;
  survivalSec: number;
  killedBy: string;
  hiddenMicroCount: number;
}

export interface ArenaInfo {
  worldRadius: number;
  hideRatio: number;
  fadeStartRatio: number;
  onlineHumans: number;
  npcCount: number;
  topMass: number;
  user?: { id: number; username: string | null } | null;
}
