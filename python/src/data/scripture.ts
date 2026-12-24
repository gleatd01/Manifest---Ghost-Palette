export interface ArenaMoral {
  reference: string;
  verse: string;
  title: string;
  moral: string;
}

export const ARENA_MORALS: ArenaMoral[] = [
  {
    reference: 'Matthew 10:16 (KJV)',
    verse: 'Behold, I send you forth as sheep in the midst of wolves: be ye therefore wise as serpents, and harmless as doves.',
    title: 'Wisdom With Gentleness',
    moral: 'Stay sharp and alert in every challenge while keeping a kind, gentle heart toward everyone around you.'
  },
  {
    reference: 'Proverbs 16:18 (KJV)',
    verse: 'Pride goeth before destruction, and an haughty spirit before a fall.',
    title: 'Stay Humble When You Grow Big',
    moral: 'Getting huge makes it tempting to rush recklessly—humility and watchfulness keep you standing strong.'
  },
  {
    reference: 'Matthew 23:12 (KJV)',
    verse: 'And whosoever shall exalt himself shall be abased; and he that shall humble himself shall be exalted.',
    title: 'Never Look Down on the Small',
    moral: 'Even when tiny snakes vanish beneath your scales, remember that every small person has real worth.'
  },
  {
    reference: 'Proverbs 25:28 (KJV)',
    verse: 'He that hath no rule over his own spirit is like a city that is broken down, and without walls.',
    title: 'Master Self-Control',
    moral: 'Knowing when NOT to boost into a risky trap is the secret to lasting growth—both in the arena and in life.'
  },
  {
    reference: '1 Corinthians 9:25 (KJV)',
    verse: 'And every man that striveth for the mastery is temperate in all things. Now they do it to obtain a corruptible crown; but we an incorruptible.',
    title: 'Discipline Wins What Lasts',
    moral: 'High scores fade, but building patience, honesty, and self-control earns a crown that lasts forever.'
  },
  {
    reference: 'Philippians 2:3 (KJV)',
    verse: 'Let nothing be done through strife or vainglory; but in lowliness of mind let each esteem other better than themselves.',
    title: 'Play With Good Sportsmanship',
    moral: 'Enjoy friendly competition without bragging or bitterness—treat every opponent with respect.'
  }
];

export function pickRunMoral(finalMass: number, kills: number): ArenaMoral {
  if (finalMass >= 600) {
    return ARENA_MORALS[1]; // Proverbs 16:18 — humility when big
  }
  if (finalMass >= 220) {
    return ARENA_MORALS[2]; // Matthew 23:12 — never look down on the small
  }
  if (kills >= 2) {
    return ARENA_MORALS[4]; // 1 Cor 9:25 — discipline & lasting crown
  }
  const idx = Math.floor(Math.abs(finalMass + kills)) % ARENA_MORALS.length;
  return ARENA_MORALS[idx];
}
