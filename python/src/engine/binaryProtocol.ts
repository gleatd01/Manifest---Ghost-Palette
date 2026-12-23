// Dial-up-grade little-endian binary protocol codec matching backend/services/pythonGame.js.
import { decodeAngleByte, encodeAngleByte } from './physics';

export const SKIN_IDS = [
  'emerald',
  'coral',
  'cosmic',
  'gold',
  'cyber',
  'candy',
  'aurora',
  'magma',
  'rainbow',
  'amethyst'
] as const;

export interface BinaryAddedSnake {
  netId: number;
  skinId: string;
  isBot: boolean;
  isSelf: boolean;
  boost: boolean;
  angle: number;
  mass: number;
  radius: number;
  name: string;
  pts: [number, number][];
}

export interface BinaryUpdatedSnake {
  netId: number;
  headX: number;
  headY: number;
  angle: number;
  boost: boolean;
  mass: number;
}

export interface BinaryOrbAdd {
  id: number;
  x: number;
  y: number;
  r: number;
  colorIdx: number;
  mega: boolean;
  loot: boolean;
}

export interface BinaryLeaderboardEntry {
  netId: number;
  mass: number;
  isBot: boolean;
  isSelf: boolean;
  name: string;
}

export interface BinaryRadarBlip {
  x: number;
  y: number;
  r: number;
  self: boolean;
  bot: boolean;
  orb: boolean;
}

export interface DecodedBinaryFrame {
  version: number;
  byteLength: number;
  selfAlive: boolean;
  selfBoost: boolean;
  ateMega: boolean;
  orbsReset: boolean;
  snakesReset: boolean;
  hasMeta: boolean;
  ackSeq: number;
  selfNetId: number;
  selfHeadX: number;
  selfHeadY: number;
  selfAngle: number;
  ateCount: number;
  selfMass: number;
  selfRadius: number;
  selfZoom: number;
  selfKills: number;
  selfRank: number;
  totalSnakes: number;
  hiddenMicroCount: number;
  selfLength: number;
  minVisibleRadius: number;
  removedSnakes: number[];
  addedSnakes: BinaryAddedSnake[];
  updatedSnakes: BinaryUpdatedSnake[];
  removedOrbs: number[];
  addedOrbs: BinaryOrbAdd[];
  leaderboard?: BinaryLeaderboardEntry[];
  radar?: BinaryRadarBlip[];
}

const textDecoder = new TextDecoder('utf-8');

export function encodeBinaryInput(seq: number, angle: number, boost: boolean): Uint8Array {
  const buf = new Uint8Array(4);
  const view = new DataView(buf.buffer);
  view.setUint16(0, seq & 0xffff, true);
  buf[2] = encodeAngleByte(angle);
  buf[3] = boost ? 1 : 0;
  return buf;
}

export function decodeBinaryFrame(raw: ArrayBuffer | Uint8Array): DecodedBinaryFrame {
  const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let off = 0;

  const version = view.getUint8(off); off += 1;
  const flags = view.getUint8(off); off += 1;
  const selfAlive = (flags & 1) !== 0;
  const selfBoost = (flags & 2) !== 0;
  const ateMega = (flags & 4) !== 0;
  const orbsReset = (flags & 8) !== 0;
  const snakesReset = (flags & 16) !== 0;
  const hasMeta = (flags & 32) !== 0;

  const ackSeq = view.getUint16(off, true); off += 2;
  const selfNetId = view.getUint16(off, true); off += 2;
  const selfHeadX = view.getInt16(off, true); off += 2;
  const selfHeadY = view.getInt16(off, true); off += 2;
  const selfAngle = decodeAngleByte(view.getUint8(off)); off += 1;
  const ateCount = view.getUint8(off); off += 1;
  const selfMass = view.getUint32(off, true); off += 4;
  const selfRadius = view.getUint16(off, true) / 10; off += 2;
  const selfZoom = view.getUint16(off, true) / 10000; off += 2;
  const selfKills = view.getUint16(off, true); off += 2;
  const selfRank = view.getUint16(off, true); off += 2;
  const totalSnakes = view.getUint16(off, true); off += 2;
  const hiddenMicroCount = view.getUint16(off, true); off += 2;
  const selfLength = view.getUint16(off, true); off += 2;
  const minVisibleRadius = view.getUint16(off, true) / 10; off += 2;

  // Removed snakes
  const rmSnakeCount = view.getUint8(off); off += 1;
  const removedSnakes: number[] = new Array(rmSnakeCount);
  for (let i = 0; i < rmSnakeCount; i++) {
    removedSnakes[i] = view.getUint16(off, true);
    off += 2;
  }

  // Added snakes (full metadata + initial 12-point spine)
  const addSnakeCount = view.getUint8(off); off += 1;
  const addedSnakes: BinaryAddedSnake[] = new Array(addSnakeCount);
  for (let i = 0; i < addSnakeCount; i++) {
    const netId = view.getUint16(off, true); off += 2;
    const skinIdx = view.getUint8(off); off += 1;
    const sFlags = view.getUint8(off); off += 1;
    const angle = decodeAngleByte(view.getUint8(off)); off += 1;
    const mass = view.getUint32(off, true); off += 4;
    const radius = view.getUint16(off, true) / 10; off += 2;
    const nameLen = view.getUint8(off); off += 1;
    const name = textDecoder.decode(bytes.subarray(off, off + nameLen));
    off += nameLen;
    const ptCount = view.getUint8(off); off += 1;
    const pts: [number, number][] = new Array(ptCount);
    for (let p = 0; p < ptCount; p++) {
      const px = view.getInt16(off, true); off += 2;
      const py = view.getInt16(off, true); off += 2;
      pts[p] = [px, py];
    }
    addedSnakes[i] = {
      netId,
      skinId: SKIN_IDS[skinIdx] || 'emerald',
      isBot: (sFlags & 1) !== 0,
      isSelf: (sFlags & 2) !== 0,
      boost: (sFlags & 4) !== 0,
      angle,
      mass,
      radius,
      name,
      pts
    };
  }

  // Updated snakes (12 bytes each: head-only delta)
  const updSnakeCount = view.getUint8(off); off += 1;
  const updatedSnakes: BinaryUpdatedSnake[] = new Array(updSnakeCount);
  for (let i = 0; i < updSnakeCount; i++) {
    const netId = view.getUint16(off, true); off += 2;
    const headX = view.getInt16(off, true); off += 2;
    const headY = view.getInt16(off, true); off += 2;
    const angle = decodeAngleByte(view.getUint8(off)); off += 1;
    const uFlags = view.getUint8(off); off += 1;
    const mass = view.getUint32(off, true); off += 4;
    updatedSnakes[i] = {
      netId,
      headX,
      headY,
      angle,
      boost: (uFlags & 1) !== 0,
      mass
    };
  }

  // Removed orbs
  const rmOrbCount = view.getUint16(off, true); off += 2;
  const removedOrbs: number[] = new Array(rmOrbCount);
  for (let i = 0; i < rmOrbCount; i++) {
    removedOrbs[i] = view.getUint32(off, true);
    off += 4;
  }

  // Added orbs
  const addOrbCount = view.getUint16(off, true); off += 2;
  const addedOrbs: BinaryOrbAdd[] = new Array(addOrbCount);
  for (let i = 0; i < addOrbCount; i++) {
    const id = view.getUint32(off, true); off += 4;
    const x = view.getInt16(off, true); off += 2;
    const y = view.getInt16(off, true); off += 2;
    const r = view.getUint16(off, true) / 10; off += 2;
    const packed = view.getUint8(off); off += 1;
    addedOrbs[i] = {
      id,
      x,
      y,
      r,
      colorIdx: packed & 0x0f,
      mega: (packed & 16) !== 0,
      loot: (packed & 32) !== 0
    };
  }

  let leaderboard: BinaryLeaderboardEntry[] | undefined;
  let radar: BinaryRadarBlip[] | undefined;
  if (hasMeta) {
    const lbCount = view.getUint8(off); off += 1;
    leaderboard = new Array(lbCount);
    for (let i = 0; i < lbCount; i++) {
      const netId = view.getUint16(off, true); off += 2;
      const mass = view.getUint32(off, true); off += 4;
      const lbFlags = view.getUint8(off); off += 1;
      const nameLen = view.getUint8(off); off += 1;
      const name = textDecoder.decode(bytes.subarray(off, off + nameLen));
      off += nameLen;
      leaderboard[i] = {
        netId,
        mass,
        isBot: (lbFlags & 1) !== 0,
        isSelf: (lbFlags & 2) !== 0,
        name
      };
    }

    const radarCount = view.getUint16(off, true); off += 2;
    radar = new Array(radarCount);
    for (let i = 0; i < radarCount; i++) {
      const x = view.getInt16(off, true); off += 2;
      const y = view.getInt16(off, true); off += 2;
      const r = view.getUint8(off) * 2; off += 1;
      const bFlags = view.getUint8(off); off += 1;
      radar[i] = {
        x,
        y,
        r,
        self: (bFlags & 1) !== 0,
        bot: (bFlags & 2) !== 0,
        orb: (bFlags & 4) !== 0
      };
    }
  }

  return {
    version,
    byteLength: bytes.byteLength,
    selfAlive,
    selfBoost,
    ateMega,
    orbsReset,
    snakesReset,
    hasMeta,
    ackSeq,
    selfNetId,
    selfHeadX,
    selfHeadY,
    selfAngle,
    ateCount,
    selfMass,
    selfRadius,
    selfZoom,
    selfKills,
    selfRank,
    totalSnakes,
    hiddenMicroCount,
    selfLength,
    minVisibleRadius,
    removedSnakes,
    addedSnakes,
    updatedSnakes,
    removedOrbs,
    addedOrbs,
    leaderboard,
    radar
  };
}
