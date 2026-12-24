import {
  DiagramSpec,
  GeneratedProblem,
  GradeMathData,
  SkillGeneratorId,
  SkillTemplate,
} from '../types/math';

let problemSeq = 1;

function randInt(min: number, max: number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFrac(num: number, den: number): string {
  if (den === 0) return '0';
  const sign = (num < 0) !== (den < 0) ? -1 : 1;
  const an = Math.abs(num);
  const ad = Math.abs(den);
  const g = gcd(an, ad);
  const rn = (an / g) * sign;
  const rd = ad / g;
  return rd === 1 ? `${rn}` : `${rn}/${rd}`;
}

function signedTerm(coeff: number, varPart = ''): string {
  if (coeff === 0) return '';
  const sign = coeff > 0 ? ' + ' : ' - ';
  const abs = Math.abs(coeff);
  if (!varPart) return `${sign}${abs}`;
  return `${sign}${abs === 1 ? '' : abs}${varPart}`;
}

function makeNumericOptions(
  correct: number,
  candidates: number[],
  opts?: { suffix?: string; prefix?: string; nonNegative?: boolean; decimals?: number }
): { options: string[]; correctIndex: number; correctAnswer: string } {
  const prefix = opts?.prefix ?? '';
  const suffix = opts?.suffix ?? '';
  const decimals = opts?.decimals ?? 0;
  const fmt = (n: number) => `${prefix}${decimals > 0 ? n.toFixed(decimals) : String(n)}${suffix}`;

  const correctStr = fmt(correct);
  const pool = new Set<string>([correctStr]);
  for (const c of candidates) {
    if (!Number.isFinite(c)) continue;
    if (opts?.nonNegative && c < 0) continue;
    const s = fmt(c);
    if (!pool.has(s)) pool.add(s);
    if (pool.size >= 4) break;
  }
  let step = decimals > 0 ? Math.pow(10, -decimals) : 1;
  let offset = 1;
  while (pool.size < 4) {
    const up = correct + offset * step;
    const down = correct - offset * step;
    if (!pool.has(fmt(up))) pool.add(fmt(up));
    if (pool.size < 4 && (!opts?.nonNegative || down >= 0) && !pool.has(fmt(down))) {
      pool.add(fmt(down));
    }
    offset++;
  }

  const options = shuffle(Array.from(pool).slice(0, 4));
  return { options, correctIndex: options.indexOf(correctStr), correctAnswer: correctStr };
}

function makeStringOptions(
  correct: string,
  candidates: string[]
): { options: string[]; correctIndex: number; correctAnswer: string } {
  const pool = new Set<string>([correct]);
  for (const c of candidates) {
    const trimmed = c.trim();
    if (trimmed && !pool.has(trimmed)) pool.add(trimmed);
    if (pool.size >= 4) break;
  }
  let fallback = 1;
  while (pool.size < 4) {
    pool.add(`${correct} (${fallback++})`);
  }
  const options = shuffle(Array.from(pool).slice(0, 4));
  return { options, correctIndex: options.indexOf(correct), correctAnswer: correct };
}

interface BuiltParts {
  prompt: string;
  equationDisplay?: string;
  diagram?: DiagramSpec;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  hintSteps: string[];
  explanation: string;
}

type GeneratorFn = (params: Record<string, number | boolean | string>) => BuiltParts;

function pNum(params: Record<string, number | boolean | string>, key: string, fallback: number): number {
  const v = params[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function formatComplex(re: number, im: number): string {
  if (im === 0) return `${re}`;
  if (re === 0) return im === 1 ? 'i' : im === -1 ? '-i' : `${im}i`;
  const sign = im > 0 ? ' + ' : ' - ';
  const absIm = Math.abs(im);
  return `${re}${sign}${absIm === 1 ? '' : absIm}i`;
}

function comb(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 1; i <= Math.min(r, n - r); i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

const GENERATORS: Record<SkillGeneratorId, GeneratorFn> = {
  // ======================== K-2 ========================
  count_objects: (params) => {
    const count = randInt(pNum(params, 'min', 3), pNum(params, 'max', 12));
    const themes = [
      { name: 'golden stars', emoji: '★', color: '#f59e0b' },
      { name: 'blue gems', emoji: '◆', color: '#38bdf8' },
      { name: 'green clovers', emoji: '♣', color: '#10b981' },
      { name: 'crimson hearts', emoji: '♥', color: '#f43f5e' },
    ];
    const theme = pick(themes);
    const mc = makeNumericOptions(count, [count - 1, count + 1, count + 2, count - 2], { nonNegative: true });
    return {
      prompt: `How many ${theme.name} are shown in the picture?`,
      diagram: { kind: 'count_stars', count, color: theme.color, emoji: theme.emoji },
      ...mc,
      hintSteps: [
        'Point to each shape one at a time from left to right.',
        `Count the top row first, then keep counting down to find the total of ${count}.`,
      ],
      explanation: `Counting every item once gives ${count} ${theme.name} in total.`,
    };
  },

  compare_numbers: (params) => {
    const min = pNum(params, 'min', 1);
    const max = pNum(params, 'max', 20);
    const askGreatest = Math.random() < 0.5;
    const nums = new Set<number>();
    while (nums.size < 4) nums.add(randInt(min, max));
    const arr = Array.from(nums);
    const target = askGreatest ? Math.max(...arr) : Math.min(...arr);
    const options = shuffle(arr.map(String));
    const correctAnswer = String(target);
    return {
      prompt: askGreatest
        ? 'Which number is the GREATEST (biggest)?'
        : 'Which number is the SMALLEST (least)?',
      equationDisplay: arr.join('   ·   '),
      options,
      correctIndex: options.indexOf(correctAnswer),
      correctAnswer,
      hintSteps: [
        'Picture these numbers in order along a number line from smallest to largest.',
        askGreatest
          ? 'The greatest number sits farthest to the right.'
          : 'The smallest number sits farthest to the left.',
      ],
      explanation: `Ordered from least to greatest: ${[...arr].sort((a, b) => a - b).join(' < ')}. So ${target} is the ${askGreatest ? 'greatest' : 'smallest'}.`,
    };
  },

  identify_shape: () => {
    const shapes: {
      shape: 'circle' | 'triangle' | 'square' | 'rectangle' | 'pentagon' | 'hexagon';
      label: string;
      sides: string;
    }[] = [
      { shape: 'circle', label: 'Circle', sides: '0 straight sides (perfectly round)' },
      { shape: 'triangle', label: 'Triangle', sides: '3 straight sides and 3 corners' },
      { shape: 'square', label: 'Square', sides: '4 equal straight sides and 4 square corners' },
      { shape: 'rectangle', label: 'Rectangle', sides: '4 straight sides with 2 long and 2 short opposite sides' },
      { shape: 'pentagon', label: 'Pentagon', sides: '5 straight sides and 5 corners' },
      { shape: 'hexagon', label: 'Hexagon', sides: '6 straight sides and 6 corners' },
    ];
    const target = pick(shapes);
    const distractors = shuffle(shapes.filter((s) => s.label !== target.label)).slice(0, 3).map((s) => s.label);
    const mc = makeStringOptions(target.label, distractors);
    return {
      prompt: 'Look closely at the picture. What is the name of this 2D shape?',
      diagram: { kind: 'shape', shape: target.shape },
      ...mc,
      hintSteps: [
        'Count how many straight edges or corners the shape has.',
        `This shape has ${target.sides}.`,
      ],
      explanation: `A ${target.label} has ${target.sides}.`,
    };
  },

  add_basic: (params) => {
    const min = pNum(params, 'min', 1);
    const max = pNum(params, 'max', 5);
    const a = randInt(min, max);
    const b = randInt(min, max);
    const ans = a + b;
    const mc = makeNumericOptions(ans, [ans + 1, ans - 1, ans + 2, Math.abs(a - b)], { nonNegative: true });
    return {
      prompt: 'Find the sum by adding the two numbers together:',
      equationDisplay: `${a} + ${b} = ?`,
      ...mc,
      hintSteps: [
        `Start at ${Math.max(a, b)} in your head.`,
        `Count forward ${Math.min(a, b)} more steps to reach the answer.`,
      ],
      explanation: `Starting at ${a} and adding ${b} gives ${a} + ${b} = ${ans}.`,
    };
  },

  sub_basic: (params) => {
    const min = pNum(params, 'min', 8);
    const max = pNum(params, 'max', 20);
    const total = randInt(min, max);
    const take = randInt(2, total - 1);
    const ans = total - take;
    const mc = makeNumericOptions(ans, [ans + 1, ans - 1, ans + 2, total + take], { nonNegative: true });
    return {
      prompt: 'Subtract to find how many are left:',
      equationDisplay: `${total} - ${take} = ?`,
      ...mc,
      hintSteps: [
        `Start at ${total} and count backward ${take} steps.`,
        `You can check your answer because (? + ${take}) must equal ${total}.`,
      ],
      explanation: `${total} - ${take} = ${ans} (check: ${ans} + ${take} = ${total}).`,
    };
  },

  missing_addend: (params) => {
    const maxSum = pNum(params, 'maxSum', 18);
    const total = randInt(7, maxSum);
    const known = randInt(2, total - 2);
    const missing = total - known;
    const mc = makeNumericOptions(missing, [missing + 1, missing - 1, missing + 2, total + known], { nonNegative: true });
    return {
      prompt: 'What mystery number makes this equation true?',
      equationDisplay: `${known} + ? = ${total}`,
      ...mc,
      hintSteps: [
        `Start at ${known} and count up until you reach ${total}.`,
        `Subtracting works too: ${total} - ${known}.`,
      ],
      explanation: `Since ${total} - ${known} = ${missing}, we get ${known} + ${missing} = ${total}.`,
    };
  },

  place_value: () => {
    const tens = randInt(1, 9);
    const ones = randInt(0, 9);
    const num = tens * 10 + ones;
    const askTens = Math.random() < 0.5;
    if (askTens) {
      const mc = makeNumericOptions(tens, [ones, tens + 1, tens * 10, tens - 1], { nonNegative: true });
      return {
        prompt: `In the number ${num}, how many TENS are there?`,
        equationDisplay: `${num} = [ ? ] tens + ${ones} ones`,
        ...mc,
        hintSteps: [
          'In a two-digit number, the digit on the left tells the number of tens.',
          `Break ${num} into ${tens * 10} + ${ones}.`,
        ],
        explanation: `${num} equals ${tens} tens (${tens * 10}) plus ${ones} ones, so there are ${tens} tens.`,
      };
    }
    const mc = makeNumericOptions(num, [ones * 10 + tens, num + 10, num - 1, tens + ones], { nonNegative: true });
    return {
      prompt: `What number is built from ${tens} tens and ${ones} ones?`,
      equationDisplay: `${tens} tens + ${ones} ones = ?`,
      ...mc,
      hintSteps: [
        `${tens} tens is worth ${tens * 10}.`,
        `Now add ${ones} ones: ${tens * 10} + ${ones}.`,
      ],
      explanation: `${tens} tens (${tens * 10}) + ${ones} ones (${ones}) = ${num}.`,
    };
  },

  word_add_sub: (params) => {
    const max = pNum(params, 'max', 15);
    const isAdd = Math.random() < 0.5;
    const items = pick(['apples', 'stickers', 'marbles', 'shells', 'pencils']);
    const name = pick(['Noah', 'Hannah', 'Eli', 'Ruth', 'Caleb', 'Lydia']);
    if (isAdd) {
      const a = randInt(4, Math.floor(max * 0.6));
      const b = randInt(3, Math.floor(max * 0.6));
      const ans = a + b;
      const mc = makeNumericOptions(ans, [ans + 1, ans - 1, Math.abs(a - b), ans + 2], { nonNegative: true });
      return {
        prompt: `${name} collected ${a} ${items} in the morning and found ${b} more ${items} in the afternoon. How many ${items} does ${name} have altogether?`,
        ...mc,
        hintSteps: [
          `"Altogether" tells us to combine both amounts by adding.`,
          `Solve ${a} + ${b}.`,
        ],
        explanation: `${a} + ${b} = ${ans} ${items} altogether.`,
      };
    }
    const start = randInt(9, max);
    const gave = randInt(2, start - 2);
    const ans = start - gave;
    const mc = makeNumericOptions(ans, [ans + 1, ans - 1, start + gave, ans + 2], { nonNegative: true });
    return {
      prompt: `${name} had ${start} ${items} in a basket and shared ${gave} ${items} with a friend. How many ${items} are left?`,
      ...mc,
      hintSteps: [
        `"Shared" and "are left" tell us to subtract from the starting total.`,
        `Solve ${start} - ${gave}.`,
      ],
      explanation: `${start} - ${gave} = ${ans} ${items} remaining.`,
    };
  },

  two_digit_add_sub: (params) => {
    const min = pNum(params, 'min', 14);
    const max = pNum(params, 'max', 85);
    const isAdd = Math.random() < 0.5;
    if (isAdd) {
      const a = randInt(min, 55);
      const b = randInt(12, Math.min(43, max - a));
      const ans = a + b;
      const mc = makeNumericOptions(ans, [ans + 10, ans - 10, ans + 1, ans - 2], { nonNegative: true });
      return {
        prompt: 'Add these two-digit numbers carefully:',
        equationDisplay: `${a} + ${b} = ?`,
        ...mc,
        hintSteps: [
          `Add the tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10} = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}.`,
          `Add the ones: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}, then combine both sums.`,
        ],
        explanation: `${a} + ${b} = ${ans}.`,
      };
    }
    const a = randInt(40, max);
    const b = randInt(12, a - 10);
    const ans = a - b;
    const mc = makeNumericOptions(ans, [ans + 10, ans - 10, ans + 1, ans - 1], { nonNegative: true });
    return {
      prompt: 'Subtract these two-digit numbers:',
      equationDisplay: `${a} - ${b} = ?`,
      ...mc,
      hintSteps: [
        `Subtract the tens first: ${a} - ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}.`,
        `Now subtract the remaining ${b % 10} ones.`,
      ],
      explanation: `${a} - ${b} = ${ans} (check: ${ans} + ${b} = ${a}).`,
    };
  },

  skip_count: () => {
    const step = pick([2, 3, 4, 5, 10]);
    const start = randInt(1, 5) * step;
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const ans = start + 4 * step;
    const mc = makeNumericOptions(ans, [ans + step, ans - step, ans + 1, ans + 2], { nonNegative: true });
    return {
      prompt: 'Look at the skip-counting pattern. What number comes next?',
      equationDisplay: `${seq.join(',  ')},  ?`,
      ...mc,
      hintSteps: [
        `Find the jump between neighboring numbers: ${seq[1]} - ${seq[0]} = +${step}.`,
        `Add ${step} to the last shown number (${seq[3]}).`,
      ],
      explanation: `Each step increases by ${step}, so ${seq[3]} + ${step} = ${ans}.`,
    };
  },

  coin_value: () => {
    const q = randInt(1, 2);
    const d = randInt(1, 3);
    const n = randInt(0, 2);
    const p = randInt(1, 4);
    const total = q * 25 + d * 10 + n * 5 + p;
    const parts: string[] = [];
    if (q) parts.push(`${q} ${q === 1 ? 'quarter' : 'quarters'}`);
    if (d) parts.push(`${d} ${d === 1 ? 'dime' : 'dimes'}`);
    if (n) parts.push(`${n} ${n === 1 ? 'nickel' : 'nickels'}`);
    if (p) parts.push(`${p} ${p === 1 ? 'penny' : 'pennies'}`);
    const mc = makeNumericOptions(total, [total + 5, total - 5, total + 10, total - 10], { suffix: '¢', nonNegative: true });
    return {
      prompt: `How much money is ${parts.join(', ')} worth altogether?`,
      ...mc,
      hintSteps: [
        `Quarter = 25¢, Dime = 10¢, Nickel = 5¢, Penny = 1¢.`,
        `Compute (${q}×25) + (${d}×10) + (${n}×5) + (${p}×1).`,
      ],
      explanation: `${q * 25}¢ + ${d * 10}¢ + ${n * 5}¢ + ${p}¢ = ${total}¢.`,
    };
  },

  equal_groups: (params) => {
    const rows = randInt(2, pNum(params, 'maxRows', 5));
    const cols = randInt(2, pNum(params, 'maxCols', 6));
    const total = rows * cols;
    const obj = pick(['chairs', 'flower pots', 'books', 'cupcakes']);
    const mc = makeNumericOptions(total, [rows + cols, total + cols, total - cols, total + rows], { nonNegative: true });
    return {
      prompt: `A garden has ${rows} equal rows with ${cols} ${obj} in each row. How many ${obj} are there in total?`,
      equationDisplay: `${Array(rows).fill(cols).join(' + ')} = ?`,
      ...mc,
      hintSteps: [
        `Skip-count by ${cols} exactly ${rows} times.`,
        `Or multiply ${rows} × ${cols}.`,
      ],
      explanation: `${rows} groups of ${cols} equals ${total} ${obj}.`,
    };
  },

  // ======================== 3-5 ========================
  mul_facts: (params) => {
    const a = randInt(pNum(params, 'min', 2), pNum(params, 'max', 12));
    const b = randInt(pNum(params, 'min', 2), pNum(params, 'max', 12));
    const ans = a * b;
    const mc = makeNumericOptions(ans, [ans + a, ans - a, ans + b, a + b], { nonNegative: true });
    return {
      prompt: 'Find the product:',
      equationDisplay: `${a} × ${b} = ?`,
      ...mc,
      hintSteps: [
        `Think of ${a} equal groups of ${b}.`,
        `You can split ${a} × ${b} into smaller known facts, like (${a - 1} × ${b}) + ${b}.`,
      ],
      explanation: `${a} × ${b} = ${ans}.`,
    };
  },

  div_facts: (params) => {
    const d = randInt(pNum(params, 'min', 2), pNum(params, 'max', 12));
    const q = randInt(pNum(params, 'min', 2), pNum(params, 'max', 12));
    const dividend = d * q;
    const mc = makeNumericOptions(q, [q + 1, q - 1, q + 2, d === q ? q + 3 : d], { nonNegative: true });
    return {
      prompt: 'Divide evenly to find the quotient:',
      equationDisplay: `${dividend} ÷ ${d} = ?`,
      ...mc,
      hintSteps: [
        `Flip division into a multiplication puzzle: ${d} × ? = ${dividend}.`,
        `Count how many groups of ${d} fit into ${dividend}.`,
      ],
      explanation: `Because ${d} × ${q} = ${dividend}, we have ${dividend} ÷ ${d} = ${q}.`,
    };
  },

  fraction_visual: (params) => {
    const den = randInt(3, pNum(params, 'maxDenom', 8));
    const num = randInt(1, den - 1);
    const ans = `${num}/${den}`;
    const mc = makeStringOptions(ans, [
      `${den - num}/${den}`,
      `${num}/${den + 1}`,
      `${Math.min(den, num + 1)}/${den}`,
      `${den}/${num}`,
    ]);
    return {
      prompt: 'What fraction of the bar is shaded blue?',
      diagram: { kind: 'fraction_bar', numerator: num, denominator: den },
      ...mc,
      hintSteps: [
        'Count ALL equal sections in the bar for the denominator (bottom number).',
        'Count only the SHADED blue sections for the numerator (top number).',
      ],
      explanation: `There are ${den} equal parts in total and ${num} shaded parts, giving ${num}/${den}.`,
    };
  },

  rect_area_perimeter: (params) => {
    const l = randInt(pNum(params, 'min', 3), pNum(params, 'max', 12));
    const w = randInt(pNum(params, 'min', 3), pNum(params, 'max', 12));
    const askArea = Math.random() < 0.5;
    if (askArea) {
      const area = l * w;
      const perim = 2 * (l + w);
      const mc = makeNumericOptions(area, [perim, l + w, area + l, area - w], { suffix: ' sq units', nonNegative: true });
      return {
        prompt: `A rectangle is ${l} units long and ${w} units wide. What is its AREA?`,
        equationDisplay: `Length = ${l},  Width = ${w}`,
        ...mc,
        hintSteps: [
          'Area measures the inside surface: Area = Length × Width.',
          `Multiply ${l} × ${w}.`,
        ],
        explanation: `Area = ${l} × ${w} = ${area} square units.`,
      };
    }
    const perim = 2 * (l + w);
    const area = l * w;
    const mc = makeNumericOptions(perim, [area, l + w, perim + 2, perim - 2], { suffix: ' units', nonNegative: true });
    return {
      prompt: `A rectangle is ${l} units long and ${w} units wide. What is its PERIMETER?`,
      equationDisplay: `Length = ${l},  Width = ${w}`,
      ...mc,
      hintSteps: [
        'Perimeter adds all 4 outer sides: L + W + L + W.',
        `Compute 2 × (${l} + ${w}) = 2 × ${l + w}.`,
      ],
      explanation: `Perimeter = ${l} + ${w} + ${l} + ${w} = ${perim} units.`,
    };
  },

  multi_digit_mul: (params) => {
    const a = randInt(pNum(params, 'minA', 12), pNum(params, 'maxA', 49));
    const b = randInt(pNum(params, 'minB', 3), pNum(params, 'maxB', 9));
    const ans = a * b;
    const tens = Math.floor(a / 10) * 10;
    const ones = a % 10;
    const mc = makeNumericOptions(ans, [ans + b, ans - b, ans + 10, tens * b + ones], { nonNegative: true });
    return {
      prompt: 'Multiply using partial products or standard multiplication:',
      equationDisplay: `${a} × ${b} = ?`,
      ...mc,
      hintSteps: [
        `Split ${a} into ${tens} + ${ones}.`,
        `Compute (${tens} × ${b}) + (${ones} × ${b}) = ${tens * b} + ${ones * b}.`,
      ],
      explanation: `(${tens} × ${b}) + (${ones} × ${b}) = ${tens * b} + ${ones * b} = ${ans}.`,
    };
  },

  clean_division: (params) => {
    const d = randInt(pNum(params, 'minDivisor', 3), pNum(params, 'maxDivisor', 9));
    const q = randInt(pNum(params, 'minQuot', 12), pNum(params, 'maxQuot', 45));
    const dividend = d * q;
    const mc = makeNumericOptions(q, [q + 1, q - 1, q + 10, q - 2], { nonNegative: true });
    return {
      prompt: 'Find the exact quotient:',
      equationDisplay: `${dividend} ÷ ${d} = ?`,
      ...mc,
      hintSteps: [
        `Break ${dividend} into a friendly multiple of ${d * 10} plus the remainder.`,
        `Check which option multiplied by ${d} gives ${dividend}.`,
      ],
      explanation: `${d} × ${q} = ${dividend}, so ${dividend} ÷ ${d} = ${q}.`,
    };
  },

  equiv_fraction: (params) => {
    const basePairs = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]];
    const [n, d] = pick(basePairs);
    const scale = randInt(2, pNum(params, 'maxScale', 5));
    const bigD = d * scale;
    const bigN = n * scale;
    const mc = makeNumericOptions(bigN, [n + scale, bigN + 1, bigN - 1, n * (scale + 1)], { nonNegative: true });
    return {
      prompt: 'Find the missing numerator that makes these two fractions equivalent:',
      equationDisplay: `${n}/${d} = ?/${bigD}`,
      ...mc,
      hintSteps: [
        `Compare the denominators: ${d} was multiplied by ${scale} to get ${bigD}.`,
        `Multiply the numerator ${n} by the exact same factor (${scale}).`,
      ],
      explanation: `Multiplying top and bottom by ${scale} gives (${n}×${scale})/(${d}×${scale}) = ${bigN}/${bigD}.`,
    };
  },

  angle_type: () => {
    const kinds = [
      { label: 'Acute Angle', deg: pick([25, 35, 45, 60, 75]), rule: 'less than 90°' },
      { label: 'Right Angle', deg: 90, rule: 'exactly 90°' },
      { label: 'Obtuse Angle', deg: pick([110, 125, 135, 150, 160]), rule: 'greater than 90° and less than 180°' },
      { label: 'Straight Angle', deg: 180, rule: 'exactly 180° (a straight line)' },
    ];
    const target = pick(kinds);
    const mc = makeStringOptions(
      target.label,
      kinds.filter((k) => k.label !== target.label).map((k) => k.label)
    );
    return {
      prompt: `An angle measures ${target.deg}°. How is this angle classified?`,
      diagram: { kind: 'angle', degrees: target.deg },
      ...mc,
      hintSteps: [
        'Compare the measure to a 90° square corner and a 180° flat line.',
        `${target.deg}° is ${target.rule}.`,
      ],
      explanation: `An angle measuring ${target.deg}° is ${target.rule}, so it is a ${target.label}.`,
    };
  },

  decimal_ops: (params) => {
    const maxW = pNum(params, 'maxWhole', 12);
    const isAdd = Math.random() < 0.5;
    const aCents = randInt(125, maxW * 100);
    const bCents = randInt(105, isAdd ? maxW * 100 : aCents - 55);
    const a = aCents / 100;
    const b = bCents / 100;
    const ans = (isAdd ? aCents + bCents : aCents - bCents) / 100;
    const mc = makeNumericOptions(ans, [ans + 0.1, ans - 0.1, ans + 1, ans - 0.05], { decimals: 2, nonNegative: true });
    return {
      prompt: isAdd ? 'Add the decimals carefully:' : 'Subtract the decimals carefully:',
      equationDisplay: `${a.toFixed(2)} ${isAdd ? '+' : '-'} ${b.toFixed(2)} = ?`,
      ...mc,
      hintSteps: [
        'Line up the decimal points vertically before computing.',
        'Compute hundredths first, then tenths, then whole numbers.',
      ],
      explanation: `${a.toFixed(2)} ${isAdd ? '+' : '-'} ${b.toFixed(2)} = ${ans.toFixed(2)}.`,
    };
  },

  fraction_add_unlike: () => {
    const pairs: [number, number, number, number][] = [
      [1, 2, 1, 3], [1, 2, 1, 4], [1, 3, 1, 4], [2, 3, 1, 6], [1, 4, 3, 8],
      [1, 2, 2, 5], [1, 3, 1, 6], [3, 4, 1, 6], [2, 5, 1, 10], [1, 6, 1, 4],
    ];
    const [n1, d1, n2, d2] = pick(pairs);
    const lcm = (d1 * d2) / gcd(d1, d2);
    const numSum = n1 * (lcm / d1) + n2 * (lcm / d2);
    const ans = formatFrac(numSum, lcm);
    const mc = makeStringOptions(ans, [
      `${n1 + n2}/${d1 + d2}`,
      formatFrac(numSum + 1, lcm),
      formatFrac(Math.max(1, numSum - 1), lcm),
      formatFrac(numSum, lcm + 2),
    ]);
    return {
      prompt: 'Add the fractions and simplify to lowest terms:',
      equationDisplay: `${n1}/${d1} + ${n2}/${d2} = ?`,
      ...mc,
      hintSteps: [
        `Find the least common denominator of ${d1} and ${d2}, which is ${lcm}.`,
        `Rewrite as ${n1 * (lcm / d1)}/${lcm} + ${n2 * (lcm / d2)}/${lcm} and add the numerators.`,
      ],
      explanation: `${n1}/${d1} + ${n2}/${d2} = ${n1 * (lcm / d1)}/${lcm} + ${n2 * (lcm / d2)}/${lcm} = ${numSum}/${lcm} = ${ans}.`,
    };
  },

  prism_volume: (params) => {
    const min = pNum(params, 'min', 2);
    const max = pNum(params, 'max', 9);
    const l = randInt(min, max);
    const w = randInt(min, max);
    const h = randInt(min, max);
    const vol = l * w * h;
    const mc = makeNumericOptions(vol, [l + w + h, l * w + h, vol + l * w, 2 * (l * w + w * h + l * h)], {
      suffix: ' cubic units',
      nonNegative: true,
    });
    return {
      prompt: `A rectangular storage box has length ${l}, width ${w}, and height ${h}. What is its VOLUME?`,
      equationDisplay: `V = ${l} × ${w} × ${h}`,
      ...mc,
      hintSteps: [
        `First find the area of the bottom layer: ${l} × ${w} = ${l * w}.`,
        `Multiply the bottom layer (${l * w}) by the height (${h}).`,
      ],
      explanation: `Volume = L × W × H = ${l} × ${w} × ${h} = ${vol} cubic units.`,
    };
  },

  order_of_ops: () => {
    const a = randInt(2, 9);
    const b = randInt(2, 6);
    const c = randInt(2, 7);
    const d = randInt(1, 5);
    const variant = randInt(0, 1);
    if (variant === 0) {
      const ans = a + b * c;
      const wrongLeft = (a + b) * c;
      const mc = makeNumericOptions(ans, [wrongLeft, ans + b, ans - c, a + b + c], { nonNegative: true });
      return {
        prompt: 'Evaluate using the Order of Operations (PEMDAS):',
        equationDisplay: `${a} + ${b} × ${c} = ?`,
        ...mc,
        hintSteps: [
          'Multiply BEFORE adding.',
          `Compute ${b} × ${c} = ${b * c}, then add ${a}.`,
        ],
        explanation: `First multiply: ${b} × ${c} = ${b * c}. Then add: ${a} + ${b * c} = ${ans}.`,
      };
    }
    const ans = (a + b) * c - d;
    const noParen = a + b * c - d;
    const mc = makeNumericOptions(ans, [noParen, ans + d, (a + b) * (c - 1), ans + c], { nonNegative: true });
    return {
      prompt: 'Evaluate using the Order of Operations (PEMDAS):',
      equationDisplay: `(${a} + ${b}) × ${c} - ${d} = ?`,
      ...mc,
      hintSteps: [
        `Evaluate inside parentheses first: ${a} + ${b} = ${a + b}.`,
        `Multiply by ${c} to get ${(a + b) * c}, then subtract ${d}.`,
      ],
      explanation: `(${a} + ${b}) × ${c} - ${d} = ${a + b} × ${c} - ${d} = ${(a + b) * c} - ${d} = ${ans}.`,
    };
  },

  // ======================== 6-8 ========================
  ratio_unit_rate: (params) => {
    const unit = randInt(4, pNum(params, 'maxUnit', 15));
    const qty1 = randInt(3, 6);
    const qty2 = randInt(qty1 + 2, qty1 + 5);
    const total1 = unit * qty1;
    const ans = unit * qty2;
    const mc = makeNumericOptions(ans, [unit, total1 + qty2, ans + unit, ans - unit], { prefix: '$', nonNegative: true });
    return {
      prompt: `At a constant rate, ${qty1} notebooks cost $${total1}. At this same unit price, how much do ${qty2} notebooks cost?`,
      ...mc,
      hintSteps: [
        `Find the unit price for 1 notebook: $${total1} ÷ ${qty1} = $${unit}.`,
        `Multiply the unit price ($${unit}) by ${qty2}.`,
      ],
      explanation: `Each notebook costs $${total1} ÷ ${qty1} = $${unit}. Therefore ${qty2} notebooks cost ${qty2} × $${unit} = $${ans}.`,
    };
  },

  percent_of: () => {
    const pct = pick([10, 15, 20, 25, 30, 40, 50, 75]);
    const base = pick([40, 60, 80, 100, 120, 160, 200, 240]);
    const ans = (pct * base) / 100;
    const mc = makeNumericOptions(ans, [base - ans, ans + 10, ans / 2, pct + base / 10], { nonNegative: true });
    return {
      prompt: `What is ${pct}% of ${base}?`,
      equationDisplay: `${pct}% × ${base} = ?`,
      ...mc,
      hintSteps: [
        `Rewrite ${pct}% as the decimal ${(pct / 100).toFixed(2)} (or ${pct}/100).`,
        `Multiply ${(pct / 100).toFixed(2)} × ${base}.`,
      ],
      explanation: `${pct}% of ${base} = (${pct}/100) × ${base} = ${ans}.`,
    };
  },

  coord_quadrant: (params) => {
    const maxAbs = pNum(params, 'maxAbs', 12);
    const xSign = pick([-1, 1]);
    const ySign = pick([-1, 1]);
    const x = xSign * randInt(1, maxAbs);
    const y = ySign * randInt(1, maxAbs);
    const quad =
      x > 0 && y > 0 ? 'Quadrant I' :
      x < 0 && y > 0 ? 'Quadrant II' :
      x < 0 && y < 0 ? 'Quadrant III' : 'Quadrant IV';
    const mc = makeStringOptions(quad, ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV']);
    return {
      prompt: `In which quadrant of the coordinate plane does the point (${x}, ${y}) lie?`,
      equationDisplay: `P = (${x}, ${y})`,
      ...mc,
      hintSteps: [
        `x = ${x} moves ${x > 0 ? 'right (+)' : 'left (-)'} from the origin.`,
        `y = ${y} moves ${y > 0 ? 'up (+)' : 'down (-)'} from the origin.`,
      ],
      explanation: `Because x is ${x > 0 ? 'positive' : 'negative'} and y is ${y > 0 ? 'positive' : 'negative'}, (${x}, ${y}) lies in ${quad}.`,
    };
  },

  eval_expr: (params) => {
    const x = randInt(2, pNum(params, 'maxVal', 9));
    const a = randInt(2, 6);
    const b = randInt(1, 9);
    const isSub = Math.random() < 0.5;
    const ans = isSub ? a * x - b : a * x + b;
    const expr = isSub ? `${a}x - ${b}` : `${a}x + ${b}`;
    const mc = makeNumericOptions(ans, [a + x + b, isSub ? a * x + b : a * x - b, ans + a, ans - 2]);
    return {
      prompt: `Evaluate the algebraic expression when x = ${x}:`,
      equationDisplay: `${expr}   (for x = ${x})`,
      ...mc,
      hintSteps: [
        `Substitute ${x} in place of x: ${a}(${x}) ${isSub ? '-' : '+'} ${b}.`,
        `Multiply ${a} × ${x} = ${a * x} first, then ${isSub ? `subtract ${b}` : `add ${b}`}.`,
      ],
      explanation: `${a}(${x}) ${isSub ? '-' : '+'} ${b} = ${a * x} ${isSub ? '-' : '+'} ${b} = ${ans}.`,
    };
  },

  proportion_solve: (params) => {
    const a = randInt(2, 7);
    const b = randInt(2, 8);
    const k = randInt(2, pNum(params, 'maxScale', 6));
    const c = a * k;
    const x = b * k;
    const mc = makeNumericOptions(x, [x + b, x - b, a * b, b + k], { nonNegative: true });
    return {
      prompt: 'Solve the proportion for x:',
      equationDisplay: `${a} / ${b} = ${c} / x`,
      ...mc,
      hintSteps: [
        `Notice how ${a} scales to ${c}: ${a} × ${k} = ${c}.`,
        `Scale ${b} by the same factor (${k}), or cross-multiply ${a}x = ${b * c}.`,
      ],
      explanation: `Cross-multiplying gives ${a}x = ${b * c}, so x = ${b * c} ÷ ${a} = ${x}.`,
    };
  },

  signed_int_ops: (params) => {
    const maxAbs = pNum(params, 'maxAbs', 15);
    const mode = randInt(0, 2);
    if (mode === 0) {
      const a = -randInt(2, maxAbs);
      const b = -randInt(2, maxAbs);
      const ans = a - b;
      const mc = makeNumericOptions(ans, [a + b, -(a - b), ans + 2, ans - 2]);
      return {
        prompt: 'Evaluate this signed integer expression:',
        equationDisplay: `${a} - (${b}) = ?`,
        ...mc,
        hintSteps: [
          `Subtracting a negative is the same as adding: ${a} - (${b}) = ${a} + ${Math.abs(b)}.`,
          `Move ${Math.abs(b)} units right from ${a} on the number line.`,
        ],
        explanation: `${a} - (${b}) = ${a} + ${Math.abs(b)} = ${ans}.`,
      };
    }
    if (mode === 1) {
      const a = -randInt(2, 9);
      const b = -randInt(2, 9);
      const ans = a * b;
      const mc = makeNumericOptions(ans, [-ans, a + b, ans + Math.abs(a), -ans - Math.abs(b)]);
      return {
        prompt: 'Multiply the signed integers:',
        equationDisplay: `(${a}) × (${b}) = ?`,
        ...mc,
        hintSteps: [
          'A negative number times a negative number produces a POSITIVE product.',
          `Multiply ${Math.abs(a)} × ${Math.abs(b)}.`,
        ],
        explanation: `Two negatives multiply to a positive: (${a}) × (${b}) = ${ans}.`,
      };
    }
    const a = -randInt(4, maxAbs);
    const b = randInt(2, maxAbs);
    const ans = a + b;
    const mc = makeNumericOptions(ans, [Math.abs(a) + b, -Math.abs(ans) - 2, ans + 2, ans - 2]);
    return {
      prompt: 'Add the signed integers:',
      equationDisplay: `${a} + ${b} = ?`,
      ...mc,
      hintSteps: [
        `Start at ${a} on the number line and move ${b} steps to the right.`,
        `Since signs differ, subtract magnitudes and keep the sign of the larger magnitude.`,
      ],
      explanation: `${a} + ${b} = ${ans}.`,
    };
  },

  two_step_linear: (params) => {
    const a = randInt(2, pNum(params, 'maxCoeff', 9));
    const x = randInt(-6, 9);
    const b = randInt(1, 14) * pick([-1, 1]);
    const c = a * x + b;
    const eq = `${a}x${signedTerm(b)} = ${c}`;
    const mc = makeNumericOptions(x, [x + 1, x - 1, -x, x + 2]);
    return {
      prompt: 'Solve the two-step linear equation for x:',
      equationDisplay: eq,
      ...mc,
      hintSteps: [
        `${b > 0 ? `Subtract ${b}` : `Add ${Math.abs(b)}`} on both sides to get ${a}x = ${c - b}.`,
        `Divide both sides by ${a}: x = ${c - b} ÷ ${a}.`,
      ],
      explanation: `${a}x = ${c - b}, so x = (${c - b}) / ${a} = ${x}.`,
    };
  },

  circle_measure: (params) => {
    const r = randInt(2, pNum(params, 'maxRadius', 11));
    const askArea = Math.random() < 0.5;
    if (askArea) {
      const areaCoeff = r * r;
      const mc = makeNumericOptions(areaCoeff, [2 * r, r, areaCoeff + r, (r + 1) * (r + 1)], {
        suffix: 'π',
        nonNegative: true,
      });
      return {
        prompt: `A circle has radius r = ${r}. What is its exact AREA in terms of π?`,
        equationDisplay: `r = ${r},   A = πr²`,
        ...mc,
        hintSteps: [
          'Use the circle area formula A = πr².',
          `Square the radius first: ${r}² = ${areaCoeff}.`,
        ],
        explanation: `A = π(${r})² = ${areaCoeff}π square units.`,
      };
    }
    const circCoeff = 2 * r;
    const mc = makeNumericOptions(circCoeff, [r * r, r, circCoeff + 2, 4 * r], {
      suffix: 'π',
      nonNegative: true,
    });
    return {
      prompt: `A circle has radius r = ${r}. What is its exact CIRCUMFERENCE in terms of π?`,
      equationDisplay: `r = ${r},   C = 2πr`,
      ...mc,
      hintSteps: [
        'Use the circumference formula C = 2πr.',
        `Double the radius: 2 × ${r} = ${circCoeff}.`,
      ],
      explanation: `C = 2π(${r}) = ${circCoeff}π units.`,
    };
  },

  slope_two_points: (params) => {
    const maxC = pNum(params, 'maxCoord', 9);
    const dx = pick([1, 2, 3, 4]);
    const m = pick([-3, -2, -1, 1, 2, 3, 4]);
    const x1 = randInt(-maxC + 4, maxC - 4);
    const y1 = randInt(-5, 5);
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    const mc = makeNumericOptions(m, [-m, m + 1, m - 1, dx]);
    return {
      prompt: `Find the slope m of the line passing through (${x1}, ${y1}) and (${x2}, ${y2}):`,
      equationDisplay: `m = (y₂ - y₁) / (x₂ - x₁)`,
      ...mc,
      hintSteps: [
        `Find the rise: y₂ - y₁ = ${y2} - (${y1}) = ${y2 - y1}.`,
        `Find the run: x₂ - x₁ = ${x2} - (${x1}) = ${dx}, then divide rise by run.`,
      ],
      explanation: `m = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / ${dx} = ${m}.`,
    };
  },

  exponent_laws: (params) => {
    const level = pNum(params, 'level', 1);
    const base = pick(['x', 'a', 'm', 'y']);
    const rule = level >= 2 ? randInt(0, 3) : randInt(0, 2);
    if (rule === 0) {
      const p = randInt(2, 7);
      const q = randInt(2, 6);
      const ansExp = p + q;
      const ans = `${base}^${ansExp}`;
      const mc = makeStringOptions(ans, [`${base}^${p * q}`, `${base}^${Math.abs(p - q) + 1}`, `${base}^${ansExp + 1}`]);
      return {
        prompt: 'Simplify using the Product Rule of Exponents:',
        equationDisplay: `${base}^${p} · ${base}^${q} = ?`,
        ...mc,
        hintSteps: [
          'When multiplying matching bases, ADD the exponents.',
          `Compute ${p} + ${q}.`,
        ],
        explanation: `${base}^${p} · ${base}^${q} = ${base}^(${p}+${q}) = ${ans}.`,
      };
    }
    if (rule === 1) {
      const q = randInt(2, 5);
      const diff = randInt(2, 6);
      const p = q + diff;
      const ans = `${base}^${diff}`;
      const mc = makeStringOptions(ans, [`${base}^${p + q}`, `${base}^${diff + 1}`, `${base}^${p * q}`]);
      return {
        prompt: 'Simplify using the Quotient Rule of Exponents:',
        equationDisplay: `${base}^${p} ÷ ${base}^${q} = ?`,
        ...mc,
        hintSteps: [
          'When dividing matching bases, SUBTRACT the bottom exponent from the top exponent.',
          `Compute ${p} - ${q}.`,
        ],
        explanation: `${base}^${p} ÷ ${base}^${q} = ${base}^(${p}-${q}) = ${ans}.`,
      };
    }
    if (rule === 2) {
      const p = randInt(2, 5);
      const q = randInt(2, 4);
      const prod = p * q;
      const ans = `${base}^${prod}`;
      const mc = makeStringOptions(ans, [`${base}^${p + q}`, `${base}^${prod + p}`, `${base}^${prod - 1}`]);
      return {
        prompt: 'Simplify using the Power-of-a-Power Rule:',
        equationDisplay: `(${base}^${p})^${q} = ?`,
        ...mc,
        hintSteps: [
          'When raising a power to another power, MULTIPLY the exponents.',
          `Compute ${p} × ${q}.`,
        ],
        explanation: `(${base}^${p})^${q} = ${base}^(${p}×${q}) = ${ans}.`,
      };
    }
    // Level 2: negative & combined exponents
    const p = randInt(3, 8);
    const q = randInt(2, p - 1);
    const r = randInt(2, 3);
    const ansExp = p * r - q;
    const ans = `${base}^${ansExp}`;
    const mc = makeStringOptions(ans, [`${base}^${p + r - q}`, `${base}^${p * r + q}`, `${base}^${ansExp + 2}`]);
    return {
      prompt: 'Simplify the rational exponential expression:',
      equationDisplay: `(${base}^${p})^${r} ÷ ${base}^${q} = ?`,
      ...mc,
      hintSteps: [
        `First apply the power rule: (${base}^${p})^${r} = ${base}^${p * r}.`,
        `Now divide by ${base}^${q} by subtracting exponents: ${p * r} - ${q}.`,
      ],
      explanation: `(${base}^${p})^${r} ÷ ${base}^${q} = ${base}^${p * r} ÷ ${base}^${q} = ${ans}.`,
    };
  },

  pythagorean_triple: (params) => {
    const triples: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
    const [ba, bb, bc] = pick(triples);
    const k = randInt(1, pNum(params, 'maxScale', 2));
    const a = ba * k;
    const b = bb * k;
    const c = bc * k;
    const findHyp = Math.random() < 0.6;
    if (findHyp) {
      const mc = makeNumericOptions(c, [a + b, c + 1, c - 1, c + 2], { nonNegative: true });
      return {
        prompt: `A right triangle has legs a = ${a} and b = ${b}. Find the length of the hypotenuse c:`,
        diagram: { kind: 'right_triangle', a, b, c, unknown: 'c' },
        ...mc,
        hintSteps: [
          `Substitute into a² + b² = c²: ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}.`,
          `Take the square root of ${c * c}.`,
        ],
        explanation: `c = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${c * c} = ${c}.`,
      };
    }
    const mc = makeNumericOptions(b, [c - a, b + 1, b - 1, c + a], { nonNegative: true });
    return {
      prompt: `A right triangle has one leg a = ${a} and hypotenuse c = ${c}. Find the missing leg b:`,
      diagram: { kind: 'right_triangle', a, b, c, unknown: 'b' },
      ...mc,
      hintSteps: [
        `Rearrange a² + b² = c² to b² = c² - a² = ${c * c} - ${a * a} = ${b * b}.`,
        `Take the square root of ${b * b}.`,
      ],
      explanation: `b = √(${c}² - ${a}²) = √(${c * c} - ${a * a}) = √${b * b} = ${b}.`,
    };
  },

  linear_system: (params) => {
    const maxS = pNum(params, 'maxSol', 7);
    const x = randInt(1, maxS);
    const y = randInt(1, maxS);
    const sum = x + y;
    const diff = x - y;
    const askX = Math.random() < 0.5;
    const target = askX ? x : y;
    const mc = makeNumericOptions(target, [askX ? y : x, target + 1, target - 1, sum]);
    return {
      prompt: `Solve this 2×2 system of linear equations. What is the value of ${askX ? 'x' : 'y'}?`,
      equationDisplay: `x + y = ${sum}   and   x - y = ${diff}`,
      ...mc,
      hintSteps: [
        `Add the two equations together to eliminate y: 2x = ${sum} + (${diff}) = ${2 * x}.`,
        `So x = ${x}. Plug x = ${x} into x + y = ${sum} to find y = ${y}.`,
      ],
      explanation: `Adding gives 2x = ${2 * x} → x = ${x}. Then ${x} + y = ${sum} → y = ${y}. Therefore ${askX ? 'x' : 'y'} = ${target}.`,
    };
  },

  // ======================== 9-12 ========================
  quadratic_roots: (params) => {
    const maxR = pNum(params, 'maxRoot', 8);
    let r1 = randInt(-maxR, maxR);
    let r2 = randInt(-maxR, maxR);
    while (r1 === 0) r1 = randInt(1, maxR);
    while (r2 === 0 || r2 === r1) r2 = randInt(-maxR, maxR);
    const lo = Math.min(r1, r2);
    const hi = Math.max(r1, r2);
    const b = -(lo + hi);
    const c = lo * hi;
    const eq = `x²${signedTerm(b, 'x')}${signedTerm(c)} = 0`;
    const ans = `x = ${lo} or x = ${hi}`;
    const mc = makeStringOptions(ans, [
      `x = ${-hi} or x = ${-lo}`,
      `x = ${lo} or x = ${-hi}`,
      `x = ${lo + 1} or x = ${hi - 1}`,
      `x = ${-lo} or x = ${hi}`,
    ]);
    return {
      prompt: 'Factor and solve the quadratic equation for its real roots:',
      equationDisplay: eq,
      ...mc,
      hintSteps: [
        `Find two numbers that multiply to ${c} and add to ${b}.`,
        `Factor as (x${signedTerm(-lo)})(x${signedTerm(-hi)}) = 0 and set each factor to 0.`,
      ],
      explanation: `${eq} factors as (x${signedTerm(-lo)})(x${signedTerm(-hi)}) = 0, yielding x = ${lo} or x = ${hi}.`,
    };
  },

  quadratic_vertex: (params) => {
    const maxH = pNum(params, 'maxH', 6);
    const a = pick([1, 2, -1]);
    const h = randInt(-maxH, maxH) || 2;
    const k = randInt(-8, 8);
    const b = -2 * a * h;
    const c = a * h * h + k;
    const lead = a === 1 ? 'x²' : a === -1 ? '-x²' : `${a}x²`;
    const eq = `f(x) = ${lead}${signedTerm(b, 'x')}${signedTerm(c)}`;
    const ans = `(${h}, ${k})`;
    const mc = makeStringOptions(ans, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`, `(${h}, ${c})`]);
    return {
      prompt: 'Find the exact vertex (h, k) of the parabola:',
      equationDisplay: eq,
      ...mc,
      hintSteps: [
        `Use h = -b / (2a) = ${-b} / (${2 * a}) = ${h}.`,
        `Evaluate k = f(${h}) to find the y-coordinate of the vertex.`,
      ],
      explanation: `h = -(${b})/(2·${a}) = ${h}, and f(${h}) = ${k}. Thus the vertex is (${h}, ${k}).`,
    };
  },

  linear_inequality: () => {
    const a = -randInt(2, 6);
    const sol = randInt(-5, 6);
    const b = randInt(1, 10);
    const rhs = a * sol + b;
    const sym = pick(['≤', '≥', '<', '>']);
    const flipped: Record<string, string> = { '≤': '≥', '≥': '≤', '<': '>', '>': '<' };
    const ans = `x ${flipped[sym]} ${sol}`;
    const mc = makeStringOptions(ans, [
      `x ${sym} ${sol}`,
      `x ${flipped[sym]} ${-sol}`,
      `x ${sym} ${sol + 1}`,
      `x ${flipped[sym]} ${sol + 2}`,
    ]);
    return {
      prompt: 'Solve the linear inequality (watch the sign rule!):',
      equationDisplay: `${a}x + ${b} ${sym} ${rhs}`,
      ...mc,
      hintSteps: [
        `Subtract ${b} from both sides: ${a}x ${sym} ${rhs - b}.`,
        `Divide both sides by ${a} AND FLIP the inequality symbol because ${a} is negative.`,
      ],
      explanation: `${a}x ${sym} ${rhs - b}. Dividing by ${a} reverses the inequality to ${ans}.`,
    };
  },

  midpoint_distance: (params) => {
    const maxC = pNum(params, 'maxCoord', 8);
    const askDist = Math.random() < 0.5;
    if (askDist) {
      const [dx, dy, d] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10]]);
      const x1 = randInt(-4, 4);
      const y1 = randInt(-4, 4);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const mc = makeNumericOptions(d, [dx + dy, d + 2, d - 1, dx * dy], { nonNegative: true });
      return {
        prompt: `Find the exact distance between A(${x1}, ${y1}) and B(${x2}, ${y2}):`,
        equationDisplay: `d = √((x₂ - x₁)² + (y₂ - y₁)²)`,
        ...mc,
        hintSteps: [
          `Δx = ${x2} - (${x1}) = ${dx}, and Δy = ${y2} - (${y1}) = ${dy}.`,
          `Compute √(${dx}² + ${dy}²) = √(${dx * dx} + ${dy * dy}) = √${d * d}.`,
        ],
        explanation: `d = √(${dx}² + ${dy}²) = √${d * d} = ${d}.`,
      };
    }
    const x1 = randInt(-maxC, maxC);
    const y1 = randInt(-maxC, maxC);
    const mx = randInt(-5, 5);
    const my = randInt(-5, 5);
    const x2 = 2 * mx - x1;
    const y2 = 2 * my - y1;
    const ans = `(${mx}, ${my})`;
    const mc = makeStringOptions(ans, [`(${mx + 1}, ${my})`, `(${mx}, ${my - 1})`, `(${my}, ${mx})`, `(${x1 + x2}, ${y1 + y2})`]);
    return {
      prompt: `Find the midpoint M of the segment joining A(${x1}, ${y1}) and B(${x2}, ${y2}):`,
      equationDisplay: `M = ((x₁ + x₂)/2, (y₁ + y₂)/2)`,
      ...mc,
      hintSteps: [
        `Average the x-coordinates: (${x1} + ${x2}) / 2 = ${mx}.`,
        `Average the y-coordinates: (${y1} + ${y2}) / 2 = ${my}.`,
      ],
      explanation: `M = ((${x1}+${x2})/2, (${y1}+${y2})/2) = (${mx}, ${my}).`,
    };
  },

  triangle_angle_proof: () => {
    const mode = randInt(0, 1);
    const a = randInt(32, 74);
    const b = randInt(32, 74);
    const c = 180 - a - b;
    if (mode === 0) {
      const mc = makeNumericOptions(c, [180 - a, a + b, c + 10, c - 10], { suffix: '°', nonNegative: true });
      return {
        prompt: `In ΔABC, m∠A = ${a}° and m∠B = ${b}°. By the Triangle Angle-Sum Theorem, what is m∠C?`,
        equationDisplay: `m∠A + m∠B + m∠C = 180°`,
        ...mc,
        hintSteps: [
          `Add the two known interior angles: ${a}° + ${b}° = ${a + b}°.`,
          `Subtract from 180°: 180° - ${a + b}°.`,
        ],
        explanation: `Interior angles of every Euclidean triangle sum to 180°: 180° - (${a}° + ${b}°) = ${c}°.`,
      };
    }
    const ext = a + b;
    const mc = makeNumericOptions(ext, [c, 180 - a, Math.abs(a - b), ext + 10], { suffix: '°', nonNegative: true });
    return {
      prompt: `A triangle has two remote interior angles measuring ${a}° and ${b}°. By the Exterior Angle Theorem, what is the measure of the exterior angle at the third vertex?`,
      equationDisplay: `Exterior Angle = Remote₁ + Remote₂`,
      ...mc,
      hintSteps: [
        'An exterior angle of a triangle equals the sum of its two non-adjacent (remote) interior angles.',
        `Add ${a}° + ${b}°.`,
      ],
      explanation: `By the Exterior Angle Theorem, the exterior angle equals ${a}° + ${b}° = ${ext}° (supplementary to the third interior angle ${c}°).`,
    };
  },

  geometry_congruence_proof: () => {
    const scenarios = [
      {
        given: 'In ΔABC and ΔDEF: AB ≅ DE, ∠B ≅ ∠E, and BC ≅ EF.',
        correct: 'SAS (Side-Angle-Side)',
        distractors: ['ASA (Angle-Side-Angle)', 'SSS (Side-Side-Side)', 'Not enough information (SSA)'],
        hint1: 'Notice that ∠B is the INCLUDED angle directly between sides AB and BC.',
        hint2: 'Two pairs of congruent sides with the congruent angle between them proves SAS.',
        exp: 'Two sides and the included angle between them match, proving ΔABC ≅ ΔDEF by SAS.',
      },
      {
        given: 'In ΔPQR and ΔXYZ: ∠P ≅ ∠X, PQ ≅ XY, and ∠Q ≅ ∠Y.',
        correct: 'ASA (Angle-Side-Angle)',
        distractors: ['SAS (Side-Angle-Side)', 'SSS (Side-Side-Side)', 'HL (Hypotenuse-Leg)'],
        hint1: 'Side PQ sits directly BETWEEN angles ∠P and ∠Q.',
        hint2: 'Two angles and their included side match.',
        exp: 'Side PQ is included between ∠P and ∠Q, so ΔPQR ≅ ΔXYZ by ASA.',
      },
      {
        given: 'In right triangles ΔLMN and ΔRST (right angles at M and S): hypotenuse LN ≅ RT and leg LM ≅ RS.',
        correct: 'HL (Hypotenuse-Leg)',
        distractors: ['AAA (Angle-Angle-Angle)', 'SAS (Side-Angle-Side)', 'ASA (Angle-Side-Angle)'],
        hint1: 'Both triangles are right triangles with congruent hypotenuses and one matching leg.',
        hint2: 'Right triangles have a special postulate using the Hypotenuse and one Leg.',
        exp: 'Congruent hypotenuses and one pair of congruent legs in right triangles prove congruence by HL.',
      },
      {
        given: 'In ΔABC and ΔDEF: ∠A ≅ ∠D, ∠B ≅ ∠E, and ∠C ≅ ∠F (no side lengths given).',
        correct: 'Similar only — NOT enough to prove congruence (AAA)',
        distractors: ['SSS (Side-Side-Side)', 'ASA (Angle-Side-Angle)', 'SAS (Side-Angle-Side)'],
        hint1: 'Knowing all three angles guarantees the same shape, but what about size?',
        hint2: 'A small triangle and a giant scaled copy share identical angles.',
        exp: 'AAA proves similarity (same shape) but cannot guarantee equal side lengths, so congruence is not proven.',
      },
    ];
    const s = pick(scenarios);
    const mc = makeStringOptions(s.correct, s.distractors);
    return {
      prompt: `${s.given} Which theorem or conclusion validly completes the congruence proof?`,
      ...mc,
      hintSteps: [s.hint1, s.hint2],
      explanation: s.exp,
    };
  },

  right_trig_ratio: () => {
    const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]);
    const fn = pick(['sinA', 'cosA', 'tanA'] as const);
    const label = fn === 'sinA' ? 'sin(A)' : fn === 'cosA' ? 'cos(A)' : 'tan(A)';
    const ans =
      fn === 'sinA' ? formatFrac(a, c) :
      fn === 'cosA' ? formatFrac(b, c) :
      formatFrac(a, b);
    const mc = makeStringOptions(ans, [
      formatFrac(b, c),
      formatFrac(a, c),
      formatFrac(a, b),
      formatFrac(b, a),
      formatFrac(c, a),
    ]);
    return {
      prompt: `In right triangle ΔABC (right angle at C), the side opposite ∠A is a = ${a}, the adjacent leg is b = ${b}, and the hypotenuse is c = ${c}. Find the exact value of ${label}:`,
      diagram: { kind: 'right_triangle', a, b, c, unknown: fn },
      ...mc,
      hintSteps: [
        'Remember SOH-CAH-TOA: sin = Opp/Hyp, cos = Adj/Hyp, tan = Opp/Adj.',
        `For ∠A: Opposite = ${a}, Adjacent = ${b}, Hypotenuse = ${c}.`,
      ],
      explanation: `${label} = ${ans} (Opp = ${a}, Adj = ${b}, Hyp = ${c}).`,
    };
  },

  complex_ops: (params) => {
    const maxA = pNum(params, 'maxAbs', 6);
    const mode = randInt(0, 1);
    const a = randInt(-maxA, maxA) || 2;
    const b = randInt(-maxA, maxA) || 3;
    const c = randInt(-maxA, maxA) || -2;
    const d = randInt(-maxA, maxA) || 4;
    if (mode === 0) {
      const re = a + c;
      const im = b + d;
      const ans = formatComplex(re, im);
      const mc = makeStringOptions(ans, [
        formatComplex(a - c, b - d),
        formatComplex(re + 1, im),
        formatComplex(re, im - 2),
        formatComplex(im, re),
      ]);
      return {
        prompt: 'Add the complex numbers and write the result in a + bi form:',
        equationDisplay: `(${formatComplex(a, b)}) + (${formatComplex(c, d)})`,
        ...mc,
        hintSteps: [
          `Add the real parts: ${a} + (${c}) = ${re}.`,
          `Add the imaginary coefficients: ${b} + (${d}) = ${im}.`,
        ],
        explanation: `(${a} + ${c}) + (${b} + ${d})i = ${ans}.`,
      };
    }
    const ma = randInt(1, 4);
    const mb = randInt(1, 4) * pick([-1, 1]);
    const mcVal = randInt(1, 4);
    const md = randInt(1, 4) * pick([-1, 1]);
    const re = ma * mcVal - mb * md;
    const im = ma * md + mb * mcVal;
    const ans = formatComplex(re, im);
    const mc = makeStringOptions(ans, [
      formatComplex(ma * mcVal + mb * md, im),
      formatComplex(re, -im),
      formatComplex(re + 2, im),
      formatComplex(ma * mcVal, mb * md),
    ]);
    return {
      prompt: 'Multiply the complex numbers (remember i² = -1):',
      equationDisplay: `(${formatComplex(ma, mb)})(${formatComplex(mcVal, md)})`,
      ...mc,
      hintSteps: [
        `FOIL: (${ma}·${mcVal}) + (${ma}·${md} + ${mb}·${mcVal})i + (${mb * md})i².`,
        `Replace i² with -1 so (${mb * md})i² becomes ${-mb * md}.`,
      ],
      explanation: `Real part = ${ma * mcVal} - (${mb * md}) = ${re}; imaginary part = ${ma * md} + ${mb * mcVal} = ${im}, giving ${ans}.`,
    };
  },

  log_eval: () => {
    const base = pick([2, 3, 4, 5, 10]);
    const exp = base === 10 ? randInt(1, 4) : base === 2 ? randInt(2, 6) : randInt(2, 3);
    const val = Math.pow(base, exp);
    const mc = makeNumericOptions(exp, [exp + 1, exp - 1, base, Math.round(val / base)], { nonNegative: true });
    return {
      prompt: 'Evaluate the logarithm:',
      equationDisplay: `log_${base}(${val}) = ?`,
      ...mc,
      hintSteps: [
        `Rewrite as an exponential question: ${base}^? = ${val}.`,
        `Count how many times ${base} multiplies by itself to make ${val}.`,
      ],
      explanation: `Because ${base}^${exp} = ${val}, we have log_${base}(${val}) = ${exp}.`,
    };
  },

  unit_circle_exact: () => {
    const table = [
      { expr: 'sin(π/6)', deg: '30°', ans: '1/2', alts: ['√3/2', '√2/2', '0', '1'] },
      { expr: 'cos(π/6)', deg: '30°', ans: '√3/2', alts: ['1/2', '√2/2', '0', '-√3/2'] },
      { expr: 'sin(π/4)', deg: '45°', ans: '√2/2', alts: ['1/2', '√3/2', '1', '0'] },
      { expr: 'cos(π/3)', deg: '60°', ans: '1/2', alts: ['√3/2', '√2/2', '-1/2', '1'] },
      { expr: 'sin(π/3)', deg: '60°', ans: '√3/2', alts: ['1/2', '√2/2', '1', '√3'] },
      { expr: 'tan(π/4)', deg: '45°', ans: '1', alts: ['0', '√2/2', '√3', '1/2'] },
      { expr: 'cos(π)', deg: '180°', ans: '-1', alts: ['1', '0', '-1/2', '1/2'] },
      { expr: 'sin(3π/2)', deg: '270°', ans: '-1', alts: ['1', '0', '-√2/2', '1/2'] },
    ];
    const item = pick(table);
    const mc = makeStringOptions(item.ans, item.alts);
    return {
      prompt: `Find the exact trigonometric value on the unit circle:`,
      equationDisplay: `${item.expr} = ?`,
      ...mc,
      hintSteps: [
        `Convert the angle to degrees if helpful: this angle corresponds to ${item.deg}.`,
        'On the unit circle, cos(θ) is the x-coordinate and sin(θ) is the y-coordinate.',
      ],
      explanation: `At ${item.deg}, the exact unit-circle value of ${item.expr} is ${item.ans}.`,
    };
  },

  radian_degree: () => {
    const pairs = [
      { deg: '30°', rad: 'π/6' },
      { deg: '45°', rad: 'π/4' },
      { deg: '60°', rad: 'π/3' },
      { deg: '90°', rad: 'π/2' },
      { deg: '120°', rad: '2π/3' },
      { deg: '135°', rad: '3π/4' },
      { deg: '150°', rad: '5π/6' },
      { deg: '180°', rad: 'π' },
      { deg: '270°', rad: '3π/2' },
    ];
    const target = pick(pairs);
    const toRad = Math.random() < 0.5;
    if (toRad) {
      const mc = makeStringOptions(target.rad, shuffle(pairs.filter((p) => p.rad !== target.rad)).map((p) => p.rad));
      return {
        prompt: `Convert ${target.deg} to exact radians:`,
        equationDisplay: `${target.deg} × (π / 180°) = ?`,
        ...mc,
        hintSteps: [
          'Multiply degrees by π/180° and reduce the fraction.',
          `Remember 180° = π radians.`,
        ],
        explanation: `${target.deg} × (π / 180°) simplifies to ${target.rad} radians.`,
      };
    }
    const mc = makeStringOptions(target.deg, shuffle(pairs.filter((p) => p.deg !== target.deg)).map((p) => p.deg));
    return {
      prompt: `Convert ${target.rad} radians to degrees:`,
      equationDisplay: `${target.rad} × (180° / π) = ?`,
      ...mc,
      hintSteps: [
        'Substitute 180° in place of π.',
        'Simplify the resulting arithmetic.',
      ],
      explanation: `Replacing π with 180° gives ${target.rad} = ${target.deg}.`,
    };
  },

  seq_or_comp: () => {
    const isSeq = Math.random() < 0.5;
    if (isSeq) {
      const a1 = randInt(2, 9);
      const d = randInt(3, 8);
      const n = randInt(6, 11);
      const an = a1 + (n - 1) * d;
      const mc = makeNumericOptions(an, [a1 + n * d, an + d, an - d, a1 * n], { nonNegative: true });
      return {
        prompt: `An arithmetic sequence starts with a₁ = ${a1} and common difference d = ${d}. What is the ${n}th term a_${n}?`,
        equationDisplay: `aₙ = a₁ + (n - 1)d`,
        ...mc,
        hintSteps: [
          `Substitute a₁ = ${a1}, d = ${d}, and n = ${n}.`,
          `Compute ${a1} + (${n} - 1) × ${d} = ${a1} + ${(n - 1) * d}.`,
        ],
        explanation: `a_${n} = ${a1} + (${n - 1})(${d}) = ${a1} + ${(n - 1) * d} = ${an}.`,
      };
    }
    const m = randInt(2, 4);
    const b = randInt(1, 5);
    const x = randInt(2, 5);
    const gx = x + b;
    const fgx = m * gx - 1;
    const mc = makeNumericOptions(fgx, [m * x - 1 + b, fgx + m, fgx - 1, gx * gx], { nonNegative: true });
    return {
      prompt: `Let f(x) = ${m}x - 1 and g(x) = x + ${b}. Evaluate the composite function f(g(${x})):`,
      equationDisplay: `f(g(${x})) = ?`,
      ...mc,
      hintSteps: [
        `Evaluate the inner function first: g(${x}) = ${x} + ${b} = ${gx}.`,
        `Plug ${gx} into f: f(${gx}) = ${m}(${gx}) - 1.`,
      ],
      explanation: `g(${x}) = ${gx}, so f(g(${x})) = f(${gx}) = ${m}(${gx}) - 1 = ${fgx}.`,
    };
  },

  stats_mean_median: () => {
    const askMean = Math.random() < 0.5;
    if (askMean) {
      const avg = randInt(8, 22);
      const d1 = randInt(1, 5);
      const d2 = randInt(1, 5);
      const data = shuffle([avg - d1, avg - d2, avg, avg + d1, avg + d2]);
      const mc = makeNumericOptions(avg, [avg + 1, avg - 1, avg + 2, Math.max(...data)], { nonNegative: true });
      return {
        prompt: `Find the arithmetic MEAN (average) of this data set:`,
        equationDisplay: `{ ${data.join(', ')} }`,
        ...mc,
        hintSteps: [
          `Add all 5 values together: sum = ${avg * 5}.`,
          `Divide the sum (${avg * 5}) by 5.`,
        ],
        explanation: `The sum of the 5 values is ${avg * 5}, and ${avg * 5} ÷ 5 = ${avg}.`,
      };
    }
    const sorted = [randInt(3, 8), randInt(9, 14), randInt(15, 21), randInt(22, 28), randInt(29, 36)];
    const shown = shuffle([...sorted]);
    const med = sorted[2];
    const mc = makeNumericOptions(med, [sorted[1], sorted[3], Math.round(sorted.reduce((a, b) => a + b, 0) / 5) + 1, sorted[0]], { nonNegative: true });
    return {
      prompt: 'Find the MEDIAN of this data set:',
      equationDisplay: `{ ${shown.join(', ')} }`,
      ...mc,
      hintSteps: [
        `Sort the numbers from least to greatest: ${sorted.join(', ')}.`,
        'Pick the exact middle (3rd) value.',
      ],
      explanation: `Sorted in order: ${sorted.join(', ')}. The middle value is ${med}.`,
    };
  },

  probability_comb: () => {
    const isComb = Math.random() < 0.55;
    if (isComb) {
      const n = randInt(5, 8);
      const r = randInt(2, 3);
      const ans = comb(n, r);
      const perm = r === 2 ? n * (n - 1) : n * (n - 1) * (n - 2);
      const mc = makeNumericOptions(ans, [perm, ans + n, Math.max(1, ans - r), n * r], { nonNegative: true });
      return {
        prompt: `How many different ${r}-student committees can be chosen from ${n} volunteers (order does not matter)?`,
        equationDisplay: `C(${n}, ${r}) = ${n}! / (${r}!(${n - r})!)`,
        ...mc,
        hintSteps: [
          `Because order does not matter, use combinations C(${n}, ${r}).`,
          `Divide the ordered count (${perm}) by ${r}! (${r === 2 ? 2 : 6}).`,
        ],
        explanation: `C(${n}, ${r}) = ${perm} / ${r === 2 ? 2 : 6} = ${ans} committees.`,
      };
    }
    const red = randInt(2, 5);
    const blue = randInt(3, 6);
    const green = randInt(1, 4);
    const total = red + blue + green;
    const ans = formatFrac(red, total);
    const mc = makeStringOptions(ans, [
      formatFrac(blue, total),
      formatFrac(red, blue + green),
      formatFrac(red + 1, total),
      formatFrac(green, total),
    ]);
    return {
      prompt: `A bag holds ${red} red, ${blue} blue, and ${green} green marbles. What is the exact probability of drawing a RED marble on one random pick?`,
      ...mc,
      hintSteps: [
        `Find the total number of marbles: ${red} + ${blue} + ${green} = ${total}.`,
        `Write favorable / total = ${red}/${total} and reduce if possible.`,
      ],
      explanation: `There are ${red} red marbles out of ${total} total, so P(red) = ${red}/${total} = ${ans}.`,
    };
  },

  limit_eval: (params) => {
    const a = randInt(2, pNum(params, 'maxA', 7));
    const ans = 2 * a;
    const mc = makeNumericOptions(ans, [0, a, a * a, ans + 2], { nonNegative: true });
    return {
      prompt: 'Evaluate the algebraic limit by factoring to remove the 0/0 hole:',
      equationDisplay: `lim (x → ${a})  (x² - ${a * a}) / (x - ${a})`,
      ...mc,
      hintSteps: [
        `Factor the difference of squares: x² - ${a * a} = (x - ${a})(x + ${a}).`,
        `Cancel (x - ${a}) for x ≠ ${a}, then plug x = ${a} into (x + ${a}).`,
      ],
      explanation: `(x² - ${a * a})/(x - ${a}) simplifies to (x + ${a}) for x ≠ ${a}. As x → ${a}, the limit is ${a} + ${a} = ${ans}.`,
    };
  },

  derivative_power: () => {
    const c = randInt(2, 5);
    const n = randInt(2, 4);
    const b = randInt(1, 6);
    const x0 = randInt(1, 3);
    const slope = c * n * Math.pow(x0, n - 1) + b;
    const mc = makeNumericOptions(slope, [
      c * Math.pow(x0, n) + b * x0,
      c * n * Math.pow(x0, n - 1),
      slope + b,
      slope - c,
    ], { nonNegative: true });
    return {
      prompt: `Let f(x) = ${c}x^${n} + ${b}x. Find the exact derivative value f'(${x0}):`,
      equationDisplay: `f(x) = ${c}x^${n} + ${b}x   →   f'(${x0}) = ?`,
      ...mc,
      hintSteps: [
        `Apply the Power Rule: f'(x) = ${c * n}x^${n - 1} + ${b}.`,
        `Substitute x = ${x0} into f'(x).`,
      ],
      explanation: `f'(x) = ${c * n}x^${n - 1} + ${b}. Evaluating at x = ${x0} gives ${c * n}(${x0}^${n - 1}) + ${b} = ${slope}.`,
    };
  },

  definite_integral: () => {
    const variant = randInt(0, 1);
    if (variant === 0) {
      const k = randInt(1, 4);
      const b = randInt(2, 4);
      const ans = k * b * b * b;
      const mc = makeNumericOptions(ans, [3 * k * b * b, k * b * b, ans + k * b, 2 * ans], { nonNegative: true });
      return {
        prompt: `Evaluate the exact definite integral from 0 to ${b}:`,
        equationDisplay: `∫₀^${b} ${3 * k}x² dx = ?`,
        ...mc,
        hintSteps: [
          `Find an antiderivative of ${3 * k}x²: F(x) = ${k}x³.`,
          `Compute F(${b}) - F(0) = ${k}(${b}³) - 0.`,
        ],
        explanation: `An antiderivative is F(x) = ${k}x³. By the Fundamental Theorem of Calculus, F(${b}) - F(0) = ${k}(${b * b * b}) - 0 = ${ans}.`,
      };
    }
    const m = randInt(1, 4);
    const c = randInt(1, 5);
    const b = randInt(2, 5);
    const ans = m * b * b + c * b;
    const mc = makeNumericOptions(ans, [2 * m * b + c, m * b * b, ans + c, ans - b], { nonNegative: true });
    return {
      prompt: `Evaluate the exact definite integral from 0 to ${b}:`,
      equationDisplay: `∫₀^${b} (${2 * m}x + ${c}) dx = ?`,
      ...mc,
      hintSteps: [
        `Find an antiderivative: F(x) = ${m === 1 ? '' : m}x² + ${c}x.`,
        `Evaluate F(${b}) - F(0) = ${m}(${b}²) + ${c}(${b}).`,
      ],
      explanation: `F(x) = ${m === 1 ? '' : m}x² + ${c}x, so F(${b}) - F(0) = ${m * b * b} + ${c * b} = ${ans}.`,
    };
  },
};

export function generateProblemFromSkill(skill: SkillTemplate): GeneratedProblem {
  const fn = GENERATORS[skill.generator];
  const built = fn(skill.params || {});
  return {
    uid: `prob_${skill.id}_${Date.now()}_${problemSeq++}`,
    skillId: skill.id,
    domain: skill.domain,
    skillLabel: skill.label,
    ...built,
  };
}

export function generateGradeSet(grade: GradeMathData, count: number): GeneratedProblem[] {
  const skills = grade.skills;
  const order: SkillTemplate[] = [];
  while (order.length < count) {
    order.push(...shuffle([...skills]));
  }
  return order.slice(0, count).map((skill) => generateProblemFromSkill(skill));
}
