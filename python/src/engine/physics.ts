// Exact mirror of backend/services/pythonGame.js physics & quantization formulas
// for 60fps CS 1.6-style client-side prediction and input-sequence replay.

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

export function getSizeTier(mass: number): string {
  if (mass < 80) return 'Hatchling';
  if (mass < 250) return 'Viper';
  if (mass < 750) return 'Boa';
  if (mass < 2200) return 'Anaconda';
  if (mass < 6500) return 'Titan Python';
  if (mass < 18000) return 'Sky Wyrm';
  if (mass < 50000) return 'World Serpent';
  return 'Cosmic Leviathan';
}

export function normalizeAngle(a: number): number {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function encodeAngleByte(rad: number): number {
  return Math.round(((normalizeAngle(rad) + Math.PI) / (Math.PI * 2)) * 255) & 0xff;
}

export function decodeAngleByte(byte: number): number {
  return (byte / 255) * (Math.PI * 2) - Math.PI;
}

export function stepHeadPoint(
  x: number,
  y: number,
  angle: number,
  mass: number,
  radius: number,
  targetAngle: number,
  boost: boolean,
  dt: number
): { x: number; y: number; angle: number } {
  const diff = normalizeAngle(targetAngle - angle);
  const maxTurn = calcTurnRate(mass) * dt;
  const nextAngle =
    Math.abs(diff) <= maxTurn
      ? normalizeAngle(targetAngle)
      : normalizeAngle(angle + Math.sign(diff) * maxTurn);
  const activeBoost = boost && mass > 22;
  const speed = calcSpeed(radius, activeBoost);
  return {
    x: x + Math.cos(nextAngle) * speed * dt,
    y: y + Math.sin(nextAngle) * speed * dt,
    angle: nextAngle
  };
}
