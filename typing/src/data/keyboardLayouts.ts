import { FingerId, KeyDef, KeyboardLayoutId } from '../types/typing';

export interface FingerMeta {
  name: string;
  shortName: string;
  hand: 'left' | 'right' | 'both';
  bg: string;
  border: string;
  text: string;
  dot: string;
}

export const FINGER_META: Record<FingerId, FingerMeta> = {
  L_PINKY:  { name: 'Left Pinky',  shortName: 'L Pinky',  hand: 'left',  bg: '#fecdd3', border: '#e11d48', text: '#881337', dot: '#f43f5e' },
  L_RING:   { name: 'Left Ring',   shortName: 'L Ring',   hand: 'left',  bg: '#fed7aa', border: '#ea580c', text: '#7c2d12', dot: '#f97316' },
  L_MIDDLE: { name: 'Left Middle', shortName: 'L Mid',    hand: 'left',  bg: '#fef08a', border: '#ca8a04', text: '#713f12', dot: '#eab308' },
  L_INDEX:  { name: 'Left Index',  shortName: 'L Index',  hand: 'left',  bg: '#bbf7d0', border: '#16a34a', text: '#14532d', dot: '#22c55e' },
  THUMB:    { name: 'Thumbs',      shortName: 'Thumb',    hand: 'both',  bg: '#e2e8f0', border: '#475569', text: '#0f172a', dot: '#64748b' },
  R_INDEX:  { name: 'Right Index', shortName: 'R Index',  hand: 'right', bg: '#a5f3fc', border: '#0891b2', text: '#164e63', dot: '#06b6d4' },
  R_MIDDLE: { name: 'Right Middle',shortName: 'R Mid',    hand: 'right', bg: '#bfdbfe', border: '#2563eb', text: '#1e3a8a', dot: '#3b82f6' },
  R_RING:   { name: 'Right Ring',  shortName: 'R Ring',   hand: 'right', bg: '#ddd6fe', border: '#7c3aed', text: '#4c1d95', dot: '#8b5cf6' },
  R_PINKY:  { name: 'Right Pinky', shortName: 'R Pinky',  hand: 'right', bg: '#fbcfe8', border: '#db2777', text: '#831843', dot: '#ec4899' }
};

export interface LayoutDef {
  id: KeyboardLayoutId;
  name: string;
  description: string;
  homeLeftChar: string;
  homeRightChar: string;
  rows: KeyDef[][];
}

const k = (
  code: string,
  label: string,
  finger: FingerId,
  opts: Partial<Omit<KeyDef, 'code' | 'label' | 'finger'>> = {}
): KeyDef => ({ code, label, finger, ...opts });

function makeStandardRows(
  numPairs: [string, string][],
  topRow: [string, string?][],
  homeRow: [string, string?][],
  bottomRow: [string, string?][],
  homeLeftIdx: number,
  homeRightIdx: number
): KeyDef[][] {
  const numFingers: FingerId[] = [
    'L_PINKY', 'L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX', 'L_INDEX',
    'R_INDEX', 'R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY', 'R_PINKY', 'R_PINKY'
  ];
  const row1: KeyDef[] = [
    ...numPairs.map(([label, shiftLabel], i) =>
      k(`Num${i}`, label, numFingers[i] || 'R_PINKY', { shiftLabel })
    ),
    k('Backspace', 'Bksp', 'R_PINKY', { width: 1.85, isSpecial: 'backspace' })
  ];

  const alphaFingers: FingerId[] = [
    'L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX', 'L_INDEX',
    'R_INDEX', 'R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY', 'R_PINKY', 'R_PINKY', 'R_PINKY'
  ];

  const row2: KeyDef[] = [
    k('Tab', 'Tab', 'L_PINKY', { width: 1.45, isSpecial: 'tab' }),
    ...topRow.map(([label, shiftLabel], i) =>
      k(`Top${i}`, label, alphaFingers[i] || 'R_PINKY', { shiftLabel })
    )
  ];

  const row3: KeyDef[] = [
    k('CapsLock', 'Caps', 'L_PINKY', { width: 1.72, isSpecial: 'caps' }),
    ...homeRow.map(([label, shiftLabel], i) =>
      k(`Home${i}`, label, alphaFingers[i] || 'R_PINKY', {
        shiftLabel,
        isHomeBump: i === homeLeftIdx || i === homeRightIdx
      })
    ),
    k('Enter', 'Enter', 'R_PINKY', { width: 2.05, isSpecial: 'enter' })
  ];

  const row4: KeyDef[] = [
    k('ShiftLeft', 'Shift', 'L_PINKY', { width: 2.15, isShift: 'left' }),
    ...bottomRow.map(([label, shiftLabel], i) =>
      k(`Bot${i}`, label, alphaFingers[i] || 'R_PINKY', { shiftLabel })
    ),
    k('ShiftRight', 'Shift', 'R_PINKY', { width: 2.45, isShift: 'right' })
  ];

  const row5: KeyDef[] = [
    k('Space', 'Space', 'THUMB', { width: 6.4, isSpecial: 'space' })
  ];

  return [row1, row2, row3, row4, row5];
}

const US_NUM: [string, string][] = [
  ['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'],
  ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+']
];

const UK_NUM: [string, string][] = [
  ['`', '|'], ['1', '!'], ['2', '"'], ['3', '#'], ['4', '$'], ['5', '%'],
  ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+']
];

const QWERTY_TOP: [string, string?][] = [
  ['q'], ['w'], ['e'], ['r'], ['t'], ['y'], ['u'], ['i'], ['o'], ['p'],
  ['[', '{'], [']', '}'], ['\\', '|']
];

const QWERTY_HOME: [string, string?][] = [
  ['a'], ['s'], ['d'], ['f'], ['g'], ['h'], ['j'], ['k'], ['l'],
  [';', ':'], ["'", '"']
];

const QWERTY_BOTTOM: [string, string?][] = [
  ['z'], ['x'], ['c'], ['v'], ['b'], ['n'], ['m'],
  [',', '<'], ['.', '>'], ['/', '?']
];

const DVORAK_NUM: [string, string][] = [
  ['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'],
  ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['[', '{'], [']', '}']
];

const DVORAK_TOP: [string, string?][] = [
  ["'", '"'], [',', '<'], ['.', '>'], ['p'], ['y'], ['f'], ['g'], ['c'], ['r'], ['l'],
  ['/', '?'], ['=', '+'], ['\\', '|']
];

const DVORAK_HOME: [string, string?][] = [
  ['a'], ['o'], ['e'], ['u'], ['i'], ['d'], ['h'], ['t'], ['n'], ['s'], ['-', '_']
];

const DVORAK_BOTTOM: [string, string?][] = [
  [';', ':'], ['q'], ['j'], ['k'], ['x'], ['b'], ['m'], ['w'], ['v'], ['z']
];

const COLEMAK_TOP: [string, string?][] = [
  ['q'], ['w'], ['f'], ['p'], ['g'], ['j'], ['l'], ['u'], ['y'], [';', ':'],
  ['[', '{'], [']', '}'], ['\\', '|']
];

const COLEMAK_HOME: [string, string?][] = [
  ['a'], ['r'], ['s'], ['t'], ['d'], ['h'], ['n'], ['e'], ['i'], ['o'], ["'", '"']
];

const COLEMAK_BOTTOM: [string, string?][] = [
  ['z'], ['x'], ['c'], ['v'], ['b'], ['k'], ['m'],
  [',', '<'], ['.', '>'], ['/', '?']
];

export const KEYBOARD_LAYOUTS: Record<KeyboardLayoutId, LayoutDef> = {
  qwerty_us: {
    id: 'qwerty_us',
    name: 'US QWERTY',
    description: 'Most common keyboard in U.S. schools and laptops.',
    homeLeftChar: 'f',
    homeRightChar: 'j',
    rows: makeStandardRows(US_NUM, QWERTY_TOP, QWERTY_HOME, QWERTY_BOTTOM, 3, 6)
  },
  qwerty_uk: {
    id: 'qwerty_uk',
    name: 'UK QWERTY',
    description: 'British school layout with swapped quotes and @.',
    homeLeftChar: 'f',
    homeRightChar: 'j',
    rows: makeStandardRows(
      UK_NUM,
      QWERTY_TOP,
      [['a'], ['s'], ['d'], ['f'], ['g'], ['h'], ['j'], ['k'], ['l'], [';', ':'], ["'", '@']],
      QWERTY_BOTTOM,
      3,
      6
    )
  },
  dvorak: {
    id: 'dvorak',
    name: 'Dvorak',
    description: 'Comfort layout putting vowels on the left home row.',
    homeLeftChar: 'u',
    homeRightChar: 'h',
    rows: makeStandardRows(DVORAK_NUM, DVORAK_TOP, DVORAK_HOME, DVORAK_BOTTOM, 3, 6)
  },
  colemak: {
    id: 'colemak',
    name: 'Colemak',
    description: 'Modern gentle-reach layout keeping Z/X/C/V shortcuts.',
    homeLeftChar: 't',
    homeRightChar: 'n',
    rows: makeStandardRows(US_NUM, COLEMAK_TOP, COLEMAK_HOME, COLEMAK_BOTTOM, 3, 6)
  }
};

export const LAYOUT_LIST: LayoutDef[] = [
  KEYBOARD_LAYOUTS.qwerty_us,
  KEYBOARD_LAYOUTS.qwerty_uk,
  KEYBOARD_LAYOUTS.dvorak,
  KEYBOARD_LAYOUTS.colemak
];

export interface KeyLookupResult {
  key: KeyDef;
  needsShift: boolean;
  shiftSide: 'left' | 'right' | null;
  finger: FingerId;
  instruction: string;
}

export function findKeyForChar(char: string, layoutId: KeyboardLayoutId): KeyLookupResult | null {
  const layout = KEYBOARD_LAYOUTS[layoutId] || KEYBOARD_LAYOUTS.qwerty_us;
  const allKeys = layout.rows.flat();

  if (char === ' ') {
    const spaceKey = allKeys.find((item) => item.isSpecial === 'space');
    if (!spaceKey) return null;
    return {
      key: spaceKey,
      needsShift: false,
      shiftSide: null,
      finger: 'THUMB',
      instruction: 'Tap Space with either Thumb!'
    };
  }

  if (char === '\n') {
    const enterKey = allKeys.find((item) => item.isSpecial === 'enter');
    if (!enterKey) return null;
    return {
      key: enterKey,
      needsShift: false,
      shiftSide: null,
      finger: 'R_PINKY',
      instruction: 'Right Pinky -> Enter'
    };
  }

  // Exact unshifted match
  const exactLower = allKeys.find((item) => !item.isSpecial && !item.isShift && item.label === char);
  if (exactLower) {
    return {
      key: exactLower,
      needsShift: false,
      shiftSide: null,
      finger: exactLower.finger,
      instruction: `${FINGER_META[exactLower.finger].name} -> ${exactLower.label.toUpperCase()}`
    };
  }

  // Uppercase letter match
  if (/^[A-Z]$/.test(char)) {
    const lower = char.toLowerCase();
    const match = allKeys.find((item) => item.label === lower);
    if (match) {
      const hand = FINGER_META[match.finger].hand;
      // Opposite-hand Shift rule!
      const shiftSide: 'left' | 'right' = hand === 'left' ? 'right' : 'left';
      const shiftFingerName = shiftSide === 'left' ? 'Left Pinky' : 'Right Pinky';
      return {
        key: match,
        needsShift: true,
        shiftSide,
        finger: match.finger,
        instruction: `Hold ${shiftFingerName} (Shift) + ${FINGER_META[match.finger].name} (${char})`
      };
    }
  }

  // Shifted symbol match
  const shiftedMatch = allKeys.find((item) => item.shiftLabel === char);
  if (shiftedMatch) {
    const hand = FINGER_META[shiftedMatch.finger].hand;
    const shiftSide: 'left' | 'right' = hand === 'left' ? 'right' : 'left';
    const shiftFingerName = shiftSide === 'left' ? 'Left Pinky' : 'Right Pinky';
    return {
      key: shiftedMatch,
      needsShift: true,
      shiftSide,
      finger: shiftedMatch.finger,
      instruction: `Hold ${shiftFingerName} (Shift) + ${FINGER_META[shiftedMatch.finger].name} (${char})`
    };
  }

  return null;
}

export function getAllTypingChars(layoutId: KeyboardLayoutId): string[] {
  const layout = KEYBOARD_LAYOUTS[layoutId] || KEYBOARD_LAYOUTS.qwerty_us;
  return layout.rows
    .flat()
    .filter((item) => !item.isSpecial && !item.isShift && item.label.length === 1)
    .map((item) => item.label);
}
