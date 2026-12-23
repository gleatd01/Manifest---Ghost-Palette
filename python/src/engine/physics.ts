// Exact mirror of backend/services/pythonGame.js physics formulas for 60fps client-side prediction.

export function calcRadius(mass: number): number {
  return 11 + Math.pow(Math.max(0, mass - 10), 0.44) * 2.15;
}

export function calcSegmentSpacing(radius: number): number {
  return Math.max(8, radius * 0.56);
}

export function calcSegmentCount(mass: number): number {
  return Math.min(180, Math.round(14 + Math.pow(Math.max(10, mass), 0.42) * 3.8));
}

export function calcCameraZoom(radius: number): number {
  return Math.max(0.06, Math.min(1.15, Math.pow(17 / Math.max(10, radius), 0.78) * 1.05));
}

export function calcSpeed(radius: number, boosting: boolean): number {
  const base = 225 + Math.pow(Math.max(0, radius - 11), 0.52) * 12;
  return boosting ? base * 1.72 : base;
}

export function calcTurnRate(mass: number): number {
  return 5.2 - Math.min(2.0, Math.log10(Math.max(10, mass)) * 0.45);
}

export function normalizeAngle(a: number): number {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}
