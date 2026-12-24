export interface CreationMoral {
  dayLabel: string;
  reference: string;
  verse: string;
  moralTitle: string;
  moral: string;
}

export const CREATION_MORALS: CreationMoral[] = [
  {
    dayLabel: 'Day 1 · Let There Be Light',
    reference: 'Genesis 1:3 (KJV)',
    verse: 'And God said, Let there be light: and there was light.',
    moralTitle: 'Light Overcomes Darkness',
    moral: 'Just as God spoke light into an empty void, even a small spark of kindness and truth pushes back darkness.'
  },
  {
    dayLabel: 'Day 2 · The Heavens Declare',
    reference: 'Psalms 19:1 (KJV)',
    verse: 'The heavens declare the glory of God; and the firmament sheweth his handywork.',
    moralTitle: 'Wonder & Humility',
    moral: 'No matter how vast your star empire grows, the beauty of creation reminds us to stay humble and grateful.'
  },
  {
    dayLabel: 'Day 3 · Faithful Stewardship',
    reference: 'Genesis 2:15 (KJV)',
    verse: 'And the LORD God took the man, and put him into the garden of Eden to dress it and to keep it.',
    moralTitle: 'Tend & Share What You Are Given',
    moral: 'Greatness is not hoarding everything for one planet—feed your neighboring worlds and care for every realm entrusted to you.'
  },
  {
    dayLabel: 'Day 4 · Sun, Moon & Stars',
    reference: 'Genesis 1:16 (KJV)',
    verse: 'And God made two great lights; the greater light to rule the day, and the lesser light to rule the night: he made the stars also.',
    moralTitle: 'Purpose in Every Orbit',
    moral: 'Big stars and small moons both have a purpose. Every world—and every person—shines in the place God designed.'
  },
  {
    dayLabel: 'Day 5 · Shining in Darkness',
    reference: 'John 1:5 (KJV)',
    verse: 'And the light shineth in darkness; and the darkness comprehended it not.',
    moralTitle: 'Perseverance Under Pressure',
    moral: 'When rival empires launch comets your way, stay steady, rebuild, and keep shining.'
  },
  {
    dayLabel: 'Day 6 · Very Good',
    reference: 'Genesis 1:31 (KJV)',
    verse: 'And God saw every thing that he had made, and, behold, it was very good. And the evening and the morning were the sixth day.',
    moralTitle: 'Excellence with Joy',
    moral: 'Do your work wholeheartedly and celebrate good craftsmanship, knowing every good gift comes from above.'
  }
];

export function getSectorMoral(sector: number): CreationMoral {
  const idx = Math.max(0, (sector - 1) % CREATION_MORALS.length);
  return CREATION_MORALS[idx];
}
