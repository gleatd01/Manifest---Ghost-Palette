import { SkinDef } from '../types/game';

export const SKINS: SkinDef[] = [
  { id: 'emerald',  name: 'Emerald Viper',  colors: ['#10b981', '#34d399', '#059669'], glow: '#34d399', eyeAccent: '#fef08a' },
  { id: 'coral',    name: 'Coral Cobra',    colors: ['#fb7185', '#f43f5e', '#fda4af'], glow: '#fb7185', eyeAccent: '#fde047' },
  { id: 'cosmic',   name: 'Cosmic Python',  colors: ['#6366f1', '#a855f7', '#38bdf8'], glow: '#a855f7', eyeAccent: '#ffffff' },
  { id: 'gold',     name: 'Sun-Scale Boa',  colors: ['#f59e0b', '#fde047', '#d97706'], glow: '#fbbf24', eyeAccent: '#ffffff' },
  { id: 'cyber',    name: 'Cyber Mamba',    colors: ['#06b6d4', '#22d3ee', '#0f766e'], glow: '#22d3ee', eyeAccent: '#f43f5e' },
  { id: 'candy',    name: 'Berry Stripe',   colors: ['#ec4899', '#f9a8d4', '#8b5cf6'], glow: '#f472b6', eyeAccent: '#fef9c3' },
  { id: 'aurora',   name: 'Aurora Wyrm',    colors: ['#2dd4bf', '#38bdf8', '#a3e635'], glow: '#2dd4bf', eyeAccent: '#ffffff' },
  { id: 'magma',    name: 'Magma Fang',     colors: ['#ef4444', '#f97316', '#facc15'], glow: '#fb923c', eyeAccent: '#fef08a' },
  { id: 'rainbow',  name: 'Prism Coil',     colors: ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'], glow: '#facc15', eyeAccent: '#ffffff' },
  { id: 'amethyst', name: 'Amethyst Boa',   colors: ['#9333ea', '#c084fc', '#e879f9'], glow: '#c084fc', eyeAccent: '#fde047' }
];

export const SKIN_MAP: Record<string, SkinDef> = Object.fromEntries(SKINS.map((s) => [s.id, s]));

export function getSkin(id: string): SkinDef {
  return SKIN_MAP[id] || SKINS[0];
}
