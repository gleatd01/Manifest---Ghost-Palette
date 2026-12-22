import { BigramDrill, KeyStat, TypingTip } from '../types/typing';

export const TYPING_TIPS: TypingTip[] = [
  {
    id: 'tip_bumps',
    category: 'fingers',
    title: 'Find the Home-Row Bumps (F & J)',
    shortCoach: 'Feel the tiny raised ridges on F and J with your pointer fingers!',
    details: 'You never have to look down to find your place! Let your left fingers rest on A-S-D-F and right fingers on J-K-L-; with thumbs lightly hovering over Space.',
    drillHint: 'Close your eyes for 3 seconds and gently slide your pointers until you feel F and J.'
  },
  {
    id: 'tip_eyes_up',
    category: 'eyes',
    title: 'Eyes Up on the Story!',
    shortCoach: 'Trust your fingers—peek at the colorful on-screen keyboard instead of looking down.',
    details: 'Looking down breaks your rhythm and slows your brain down. Checking the highlighted guide keyboard keeps your neck happy and builds real muscle memory.',
    drillHint: 'Try typing one whole sentence without looking at your hands!'
  },
  {
    id: 'tip_shift',
    category: 'fingers',
    title: 'Opposite-Hand Shift Rule',
    shortCoach: 'Use the Shift key on the OPPOSITE hand from the letter you need!',
    details: 'Need a capital A (left hand)? Hold Right Shift with your right pinky! Need a capital H (right hand)? Hold Left Shift with your left pinky. It is twice as fast and avoids awkward twisting.',
    drillHint: 'Watch the pulsing "HOLD SHIFT" glow on the keyboard to train the opposite pinky.'
  },
  {
    id: 'tip_accuracy',
    category: 'accuracy',
    title: 'Accuracy Before Speed',
    shortCoach: 'Aim for 95%+ green letters first—speed follows automatically!',
    details: 'Going too fast and fixing lots of red mistakes actually makes you slower. Calm, accurate typing teaches your hands the right path every single time.',
    drillHint: 'Slow down by 10% whenever you hit two tricky keys in a row.'
  },
  {
    id: 'tip_rhythm',
    category: 'rhythm',
    title: 'Even Drumbeat Rhythm',
    shortCoach: 'Tap keys at a smooth, steady beat—like gentle raindrops.',
    details: 'Fast-fast-pause-fast creates stress. Try turning on the optional Metronome in Key Setup so every letter lands at an even, happy rhythm.',
    drillHint: 'Say the word softly in your head while tapping evenly.'
  },
  {
    id: 'tip_look_ahead',
    category: 'eyes',
    title: 'Read One Word Ahead',
    shortCoach: 'Let your eyes peek at the next word while your fingers finish this one.',
    details: 'Strong typists read ahead just like great piano players! Looking ahead helps your hands flow across spaces without stopping between words.',
    drillHint: 'Notice the glowing golden pill—and softly scan the word right after it.'
  },
  {
    id: 'tip_posture',
    category: 'posture',
    title: 'Tall Back & Floating Wrists',
    shortCoach: 'Sit tall, feet supported, elbows bent softly, wrists hovering lightly.',
    details: 'Keep your shoulders relaxed and your wrists floating gently off the desk edge—never pressed flat. Curve your fingers like you are holding a soft peach.',
    drillHint: 'Check your shoulders right now: drop them down and smile!'
  },
  {
    id: 'tip_bounce',
    category: 'fingers',
    title: 'Bounce Back Home',
    shortCoach: 'After reaching the top or bottom row, spring gently back to Home Row.',
    details: 'Every key lives just one quick step away from Home Row. Returning home right after a reach keeps you from getting lost on the keyboard.',
    drillHint: 'Tap gently—keys work with a feather touch, not a stomp!'
  },
  {
    id: 'tip_bigrams',
    category: 'speed',
    title: 'Master Common Letter Teams',
    shortCoach: 'Practice famous letter pairs like "th", "in", "er", and "ing".',
    details: 'Over half of English words reuse the same short letter teams. When your fingers memorize "the" and "ing" as one smooth combo, your speed leaps forward!',
    drillHint: 'Visit the Speed Drills tab for short letter-team races.'
  },
  {
    id: 'tip_stretch',
    category: 'posture',
    title: '10-Minute Finger Stretch Break',
    shortCoach: 'Shake out your hands and roll your shoulders every 10 minutes.',
    details: 'Short, happy practice sessions (10–15 minutes a day) build typing skill way faster than one long tired session!',
    drillHint: 'Open palms wide for 3 seconds, wiggle fingers like raindrops, then jump back in!'
  }
];

export const BIGRAM_DRILLS: BigramDrill[] = [
  {
    id: 'drill_th_the',
    title: 'Team TH & THE Turbo',
    focus: 'th • he • the',
    description: 'The #1 most common word team in English stories!',
    text: 'the path with that thick thread the other three moths then they both there',
    targetWpm: 16
  },
  {
    id: 'drill_ing_in',
    title: 'Jumping ING Combos',
    focus: 'an • in • ing',
    description: 'Boost action words that end in -ing.',
    text: 'singing running jumping swinging reading winning ringing shining smiling typing',
    targetWpm: 16
  },
  {
    id: 'drill_sh_ch_wh',
    title: 'Whispering Sounds',
    focus: 'sh • ch • wh',
    description: 'Smooth consonant pairs used in almost every comic bubble!',
    text: 'shell fish rush chip chat lunch whale wheel white shine chair which splash',
    targetWpm: 15
  },
  {
    id: 'drill_er_re_ar',
    title: 'Sparkling ER & AR',
    focus: 'er • re • ar',
    description: 'Classic adventure words with rolling vowel-R flows.',
    text: 'river star park bear tree green water reader smart cheer after great garden',
    targetWpm: 17
  },
  {
    id: 'drill_shift_champs',
    title: 'Opposite-Shift Champs',
    focus: 'Capitals & ! ?',
    description: 'Practice holding the opposite pinky Shift for crisp capitals!',
    text: 'Alice Bob Sam Zoe! Max and Nia? Leo Fox, Mia Bear, Pip Owl! Yes, We Can!',
    targetWpm: 15
  }
];

const WORD_BANK: Record<string, string[]> = {
  a: ['ant', 'apple', 'away', 'acorn'],
  b: ['bear', 'boat', 'bird', 'blue'],
  c: ['cat', 'cloud', 'camp', 'cake'],
  d: ['dog', 'duck', 'dash', 'door'],
  e: ['elf', 'echo', 'ever', 'east'],
  f: ['fox', 'frog', 'fast', 'flag'],
  g: ['glad', 'glow', 'green', 'gift'],
  h: ['hat', 'hill', 'home', 'hop'],
  i: ['ink', 'ice', 'inch', 'item'],
  j: ['jam', 'jump', 'joy', 'jay'],
  k: ['kite', 'king', 'key', 'kind'],
  l: ['lion', 'leaf', 'lake', 'lamp'],
  m: ['moon', 'mouse', 'mint', 'map'],
  n: ['nest', 'nice', 'new', 'note'],
  o: ['owl', 'oak', 'open', 'orange'],
  p: ['pear', 'pine', 'play', 'park'],
  q: ['quiz', 'quick', 'quilt', 'queen'],
  r: ['rain', 'red', 'race', 'road'],
  s: ['sun', 'star', 'soft', 'song'],
  t: ['tree', 'tale', 'time', 'trail'],
  u: ['up', 'under', 'unit', 'use'],
  v: ['van', 'vine', 'very', 'voice'],
  w: ['wind', 'wolf', 'warm', 'wave'],
  x: ['fox', 'box', 'six', 'mix'],
  y: ['yay', 'yarn', 'yellow', 'you'],
  z: ['zip', 'zoo', 'zoom', 'buzz']
};

export function buildWeakKeyDrill(keyStats: Record<string, KeyStat>): {
  title: string;
  focusKeys: string[];
  text: string;
} {
  const scored = Object.entries(keyStats)
    .filter(([ch, st]) => /^[a-z]$/.test(ch) && st.hits + st.misses >= 2)
    .map(([ch, st]) => {
      const total = st.hits + st.misses;
      const acc = st.hits / total;
      const avgMs = st.hits > 0 ? st.totalMs / st.hits : 800;
      const weakness = (1 - acc) * 100 + Math.min(40, avgMs / 30);
      return { ch, weakness };
    })
    .sort((a, b) => b.weakness - a.weakness);

  const focusKeys = scored.length > 0
    ? scored.slice(0, 4).map((s) => s.ch)
    : ['q', 'z', 'x', 'p'];

  const words: string[] = [];
  for (let round = 0; round < 3; round++) {
    for (const k of focusKeys) {
      const pool = WORD_BANK[k] || ['play'];
      words.push(pool[(round + k.charCodeAt(0)) % pool.length]);
    }
  }

  return {
    title: `Smart Drill: ${focusKeys.map((k) => k.toUpperCase()).join(' ')}`,
    focusKeys,
    text: words.join(' ')
  };
}
