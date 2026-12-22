import { ComicStripDef } from '../types/typing';

// 6 colorful 4-panel age 7-8 comic strips using 100% original / public-domain-inspired characters.
// Every bubble uses clean typable ASCII punctuation.
export const COMIC_STRIPS: ComicStripDef[] = [
  {
    id: 'comic_nemo_cloud_train',
    title: "Little Nemo's Cloud Train",
    subtitle: 'Wholesome Dreamland Adventure',
    source: 'Inspired by Winsor McCay (1905, Public Domain)',
    stage: 3,
    targetWpm: 14,
    accentColor: '#38bdf8',
    panels: [
      {
        id: 'n1',
        sceneKey: 'cloud_station',
        speaker: 'Nemo',
        caption: 'Up above the sleepy town...',
        sfxText: 'CHOO!',
        bubbleText: 'Look! A golden train is gliding on the soft clouds!',
        bgFrom: '#0ea5e9',
        bgTo: '#bae6fd'
      },
      {
        id: 'n2',
        sceneKey: 'cloud_ticket',
        speaker: 'Conductor',
        bubbleText: 'All aboard! Your ticket is one big smile today.',
        sfxText: 'DING!',
        bgFrom: '#6366f1',
        bgTo: '#c4b5fd'
      },
      {
        id: 'n3',
        sceneKey: 'cloud_stars',
        speaker: 'Nemo',
        bubbleText: 'We just zoomed past a rainbow ring of stars!',
        sfxText: 'WHOOSH!',
        bgFrom: '#3b82f6',
        bgTo: '#fde68a'
      },
      {
        id: 'n4',
        sceneKey: 'cloud_home',
        speaker: 'Nemo',
        caption: 'Next morning...',
        bubbleText: 'Best dream trip ever! Time for warm pancakes.',
        sfxText: 'YUM!',
        bgFrom: '#f59e0b',
        bgTo: '#fef3c7'
      }
    ]
  },
  {
    id: 'comic_peter_carrot',
    title: 'Peter Rabbit & the Giant Carrot',
    subtitle: 'Garden Mystery Laughs',
    source: 'Inspired by Beatrix Potter (1902, Public Domain)',
    stage: 4,
    targetWpm: 15,
    accentColor: '#f97316',
    panels: [
      {
        id: 'p1',
        sceneKey: 'garden_gate',
        speaker: 'Peter',
        caption: 'Early Saturday morning...',
        bubbleText: 'Wait a second! That carrot is taller than me!',
        sfxText: 'GASP!',
        bgFrom: '#22c55e',
        bgTo: '#bbf7d0'
      },
      {
        id: 'p2',
        sceneKey: 'garden_pull',
        speaker: 'Benjamin',
        bubbleText: 'Grab my paws, Peter! Let us pull together on three.',
        sfxText: 'HEAVE!',
        bgFrom: '#16a34a',
        bgTo: '#dcfce7'
      },
      {
        id: 'p3',
        sceneKey: 'garden_pop',
        speaker: 'Peter',
        bubbleText: 'Pop! Out it flew right into our little red wagon.',
        sfxText: 'BOING!',
        bgFrom: '#facc15',
        bgTo: '#fef9c3'
      },
      {
        id: 'p4',
        sceneKey: 'garden_soup',
        speaker: 'Mom Rabbit',
        bubbleText: 'Hooray! Now we can share giant carrot soup with all!',
        sfxText: 'SLURP!',
        bgFrom: '#fb923c',
        bgTo: '#ffedd5'
      }
    ]
  },
  {
    id: 'comic_tortoise_rocket',
    title: 'Tortoise vs. Rocket Hare',
    subtitle: 'Funny Race Rematch',
    source: 'Inspired by Aesop (1919, Public Domain)',
    stage: 5,
    targetWpm: 15,
    accentColor: '#10b981',
    panels: [
      {
        id: 't1',
        sceneKey: 'race_start',
        speaker: 'Hare',
        caption: 'Meadow Track Rematch!',
        bubbleText: 'Check out my shiny new turbo sneakers, Tortoise!',
        sfxText: 'BLING!',
        bgFrom: '#38bdf8',
        bgTo: '#e0f2fe'
      },
      {
        id: 't2',
        sceneKey: 'race_tie',
        speaker: 'Tortoise',
        bubbleText: 'Steady steps work for me. Ready, set, go!',
        sfxText: 'TAP!',
        bgFrom: '#34d399',
        bgTo: '#d1fae5'
      },
      {
        id: 't3',
        sceneKey: 'race_laces',
        speaker: 'Hare',
        bubbleText: 'Uh oh! I forgot to tie my super-fast shoelaces!',
        sfxText: 'TRIP!',
        bgFrom: '#f87171',
        bgTo: '#fee2e2'
      },
      {
        id: 't4',
        sceneKey: 'race_finish',
        speaker: 'Tortoise',
        bubbleText: 'Good race, friend! Want to walk home together?',
        sfxText: 'YAY!',
        bgFrom: '#fbbf24',
        bgTo: '#fef3c7'
      }
    ]
  },
  {
    id: 'comic_sprout_bots',
    title: 'Captain Sprout & the Key Bots',
    subtitle: 'Home-Row Hero Squad',
    source: 'Original Typing Quest Comic',
    stage: 6,
    targetWpm: 16,
    accentColor: '#8b5cf6',
    panels: [
      {
        id: 's1',
        sceneKey: 'bot_lab',
        speaker: 'Bot-F',
        caption: 'Secret Keyboard Treehouse',
        bubbleText: 'Beep! The Spacebar bridge ran out of typing energy!',
        sfxText: 'BEEP!',
        bgFrom: '#6366f1',
        bgTo: '#e0e7ff'
      },
      {
        id: 's2',
        sceneKey: 'bot_bump',
        speaker: 'Capt. Sprout',
        bubbleText: 'Find the magic bumps on F and J! Charge up now!',
        sfxText: 'ZAP!',
        bgFrom: '#8b5cf6',
        bgTo: '#ede9fe'
      },
      {
        id: 's3',
        sceneKey: 'bot_bridge',
        speaker: 'Bot-J',
        bubbleText: 'Whoa! Keeping our eyes up made the rainbow bridge glow!',
        sfxText: 'SPARK!',
        bgFrom: '#06b6d4',
        bgTo: '#cffafe'
      },
      {
        id: 's4',
        sceneKey: 'bot_cheer',
        speaker: 'Capt. Sprout',
        bubbleText: 'Great job, team! Every smooth key press saves the day.',
        sfxText: 'POW!',
        bgFrom: '#22c55e',
        bgTo: '#dcfce7'
      }
    ]
  },
  {
    id: 'comic_barnaby_pancakes',
    title: "Barnaby Bear's Campfire Pancakes",
    subtitle: 'Backwoods Breakfast Comedy',
    source: 'Original Typing Quest Comic',
    stage: 7,
    targetWpm: 17,
    accentColor: '#f59e0b',
    panels: [
      {
        id: 'b1',
        sceneKey: 'camp_mix',
        speaker: 'Barnaby',
        caption: 'Sunny Pine Creek Camp',
        bubbleText: 'Today I will flip the tallest blueberry pancake ever!',
        sfxText: 'MIX!',
        bgFrom: '#f59e0b',
        bgTo: '#fef3c7'
      },
      {
        id: 'b2',
        sceneKey: 'camp_flip',
        speaker: 'Chipmunk',
        bubbleText: 'Watch out, Barnaby! That pancake just touched a pine!',
        sfxText: 'FLOP!',
        bgFrom: '#0ea5e9',
        bgTo: '#e0f2fe'
      },
      {
        id: 'b3',
        sceneKey: 'camp_catch',
        speaker: 'Barnaby',
        bubbleText: 'Got it! Nice catch right on the camping skillet!',
        sfxText: 'TADA!',
        bgFrom: '#10b981',
        bgTo: '#d1fae5'
      },
      {
        id: 'b4',
        sceneKey: 'camp_eat',
        speaker: 'Chipmunk',
        bubbleText: 'Add warm maple syrup and pass the berries, please!',
        sfxText: 'MUNCH!',
        bgFrom: '#ec4899',
        bgTo: '#fce7f3'
      }
    ]
  },
  {
    id: 'comic_pip_code',
    title: "Pip the Owlet's Secret Code",
    subtitle: 'Treehouse Detective Mystery',
    source: 'Original Typing Quest Comic',
    stage: 8,
    targetWpm: 18,
    accentColor: '#ec4899',
    panels: [
      {
        id: 'o1',
        sceneKey: 'owl_map',
        speaker: 'Pip',
        caption: 'Moonbeam Hollow Club',
        bubbleText: 'Who found this shiny map near the old oak door?',
        sfxText: 'HOOT!',
        bgFrom: '#1e3a8a',
        bgTo: '#93c5fd'
      },
      {
        id: 'o2',
        sceneKey: 'owl_clue',
        speaker: 'Mina Fox',
        bubbleText: 'It says, "Tap 3 stars and turn the brass key!"',
        sfxText: 'CLICK!',
        bgFrom: '#7c3aed',
        bgTo: '#ddd6fe'
      },
      {
        id: 'o3',
        sceneKey: 'owl_door',
        speaker: 'Pip',
        bubbleText: 'Look inside the hollow tree! A box of golden books!',
        sfxText: 'CREAK!',
        bgFrom: '#059669',
        bgTo: '#a7f3d0'
      },
      {
        id: 'o4',
        sceneKey: 'owl_party',
        speaker: 'Mina Fox',
        bubbleText: 'Best treasure ever! Let us read a funny story first.',
        sfxText: 'CHEER!',
        bgFrom: '#d97706',
        bgTo: '#fde68a'
      }
    ]
  }
];
