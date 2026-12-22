import { ComicStripDef } from '../types/typing';

// 20 original & public-domain-inspired illustrated comic issues for ages 7-8.
// Every bubble uses clean typable ASCII punctuation (plain ', ", -, !, ?, ., ,).
export const COMIC_STRIPS: ComicStripDef[] = [
  // ======================== CAPTAIN SPROUT SQUAD (4 ISSUES) ========================
  {
    id: 'comic_sprout_bots',
    title: 'Captain Sprout & the Key Bots',
    subtitle: 'Home-Row Hero Squad',
    source: 'Original Typing Quest Series',
    series: 'Captain Sprout Squad',
    issueNumber: 1,
    category: 'superhero',
    heroEmoji: '⚡',
    stage: 6,
    targetWpm: 16,
    accentColor: '#8b5cf6',
    panels: [
      {
        id: 's1',
        sceneKey: 'bot_lab',
        speaker: 'Bot-F',
        caption: 'SECRET KEYBOARD TREEHOUSE',
        sfxText: 'BEEP!',
        bubbleText: 'Beep! The Spacebar bridge ran out of typing energy!',
        bgFrom: '#6366f1',
        bgTo: '#e0e7ff'
      },
      {
        id: 's2',
        sceneKey: 'bot_bump',
        speaker: 'Capt. Sprout',
        sfxText: 'ZAP!',
        bubbleText: 'Find the magic bumps on F and J! Charge up now!',
        bgFrom: '#8b5cf6',
        bgTo: '#ede9fe'
      },
      {
        id: 's3',
        sceneKey: 'bot_bridge',
        speaker: 'Bot-J',
        sfxText: 'SPARK!',
        bubbleText: 'Whoa! Keeping our eyes up made the rainbow bridge glow!',
        bgFrom: '#06b6d4',
        bgTo: '#cffafe'
      },
      {
        id: 's4',
        sceneKey: 'bot_cheer',
        speaker: 'Capt. Sprout',
        sfxText: 'POW!',
        bubbleText: 'Great job, team! Every smooth key press saves the day.',
        bgFrom: '#22c55e',
        bgTo: '#dcfce7'
      }
    ]
  },
  {
    id: 'comic_sprout_2',
    title: "Dr. Jumble's Scrambled City",
    subtitle: 'Signs Gone Haywire!',
    source: 'Original Typing Quest Series',
    series: 'Captain Sprout Squad',
    issueNumber: 2,
    category: 'superhero',
    heroEmoji: '⚡',
    stage: 5,
    targetWpm: 16,
    accentColor: '#f43f5e',
    panels: [
      {
        id: 'sp2_1',
        sceneKey: 'city_alarm',
        speaker: 'Bolt Girl',
        caption: 'STARLIGHT CITY - NOON',
        sfxText: 'WEE-OO!',
        bubbleText: 'Whoa! Dr. Jumble turned the zoo sign into soup words!',
        bgFrom: '#4f46e5',
        bgTo: '#c7d2fe'
      },
      {
        id: 'sp2_2',
        sceneKey: 'villain_ray',
        speaker: 'Dr. Jumble',
        sfxText: 'BZZT!',
        bubbleText: 'Ha! Nobody will find the ice-cream shop now!',
        bgFrom: '#7e22ce',
        bgTo: '#f5d0fe'
      },
      {
        id: 'sp2_3',
        sceneKey: 'city_dash',
        speaker: 'Capt. Sprout',
        sfxText: 'ZOOM!',
        bubbleText: 'Fingers on Home Row, Bolt Girl! Type the signs straight!',
        bgFrom: '#0ea5e9',
        bgTo: '#fef08a'
      },
      {
        id: 'sp2_4',
        sceneKey: 'city_cheer',
        speaker: 'Bolt Girl',
        sfxText: 'TING!',
        bubbleText: 'Fixed! Even the penguins know where the waffles live!',
        bgFrom: '#22c55e',
        bgTo: '#bbf7d0'
      }
    ]
  },
  {
    id: 'comic_sprout_3',
    title: 'Attack of the Sticky-Note Golem',
    subtitle: 'Paper Monster on the Loose!',
    source: 'Original Typing Quest Series',
    series: 'Captain Sprout Squad',
    issueNumber: 3,
    category: 'superhero',
    heroEmoji: '⚡',
    stage: 6,
    targetWpm: 17,
    accentColor: '#eab308',
    panels: [
      {
        id: 'sp3_1',
        sceneKey: 'villain_golem',
        speaker: 'Dash Fox',
        caption: 'DOWNTOWN LIBRARY PLAZA',
        sfxText: 'STOMP!',
        bubbleText: 'A giant monster made of yellow sticky notes just woke up!',
        bgFrom: '#f59e0b',
        bgTo: '#fef9c3'
      },
      {
        id: 'sp3_2',
        sceneKey: 'city_leap',
        speaker: 'Capt. Sprout',
        sfxText: 'WHOOSH!',
        bubbleText: 'Watch out! One hug from that beast will glue your cape!',
        bgFrom: '#ef4444',
        bgTo: '#fed7aa'
      },
      {
        id: 'sp3_3',
        sceneKey: 'villain_peel',
        speaker: 'Bolt Girl',
        sfxText: 'RIP-ZIP!',
        bubbleText: 'Wait! Every note just holds a list of silly chores!',
        bgFrom: '#3b82f6',
        bgTo: '#bae6fd'
      },
      {
        id: 'sp3_4',
        sceneKey: 'city_victory',
        speaker: 'Dash Fox',
        sfxText: 'PLOP!',
        bubbleText: 'We folded him into a neat little origami dinosaur!',
        bgFrom: '#10b981',
        bgTo: '#d1fae5'
      }
    ]
  },
  {
    id: 'comic_sprout_4',
    title: 'Showdown on Skyway Bridge',
    subtitle: '6-Panel Season Finale!',
    source: 'Original Typing Quest Series',
    series: 'Captain Sprout Squad',
    issueNumber: 4,
    category: 'superhero',
    heroEmoji: '⚡',
    stage: 8,
    targetWpm: 19,
    accentColor: '#ec4899',
    panels: [
      {
        id: 'sp4_1',
        sceneKey: 'city_storm',
        speaker: 'Capt. Sprout',
        caption: 'SKYWAY BRIDGE - SUNSET',
        sfxText: 'KRAAK!',
        bubbleText: 'Look up! Dr. Jumble brought his Chaos Ray onto the tower!',
        bgFrom: '#312e81',
        bgTo: '#818cf8'
      },
      {
        id: 'sp4_2',
        sceneKey: 'villain_ray',
        speaker: 'Dr. Jumble',
        sfxText: 'HUMMM!',
        bubbleText: 'One push of this button turns every school bus purple!',
        bgFrom: '#9333ea',
        bgTo: '#f0abfc'
      },
      {
        id: 'sp4_3',
        sceneKey: 'city_dash',
        speaker: 'Dash Fox',
        sfxText: 'SWISH!',
        bubbleText: 'Eyes up, squad! Dash left while I sprint across the rail!',
        bgFrom: '#f97316',
        bgTo: '#fde68a'
      },
      {
        id: 'sp4_4',
        sceneKey: 'city_leap',
        speaker: 'Bolt Girl',
        sfxText: 'ZAP-BOOM!',
        bubbleText: 'Catch my energy spark right on the shiny antenna dish!',
        bgFrom: '#06b6d4',
        bgTo: '#e0f2fe'
      },
      {
        id: 'sp4_5',
        sceneKey: 'city_boom',
        speaker: 'Dr. Jumble',
        sfxText: 'KRAKOOM!',
        bubbleText: 'My ray exploded into giant dancing rainbow fireworks!',
        bgFrom: '#ec4899',
        bgTo: '#fef08a'
      },
      {
        id: 'sp4_6',
        sceneKey: 'city_victory',
        speaker: 'Capt. Sprout',
        caption: 'TO BE CONTINUED...',
        sfxText: 'CHEER!',
        bubbleText: 'No city is too big when true friends type together!',
        bgFrom: '#22c55e',
        bgTo: '#fef9c3'
      }
    ]
  },

  // ======================== SKY-WEB KID (3 ISSUES) ========================
  {
    id: 'comic_skyweb_1',
    title: 'First Swing Over Maple Street',
    subtitle: 'Rooftop Rookie Origin',
    source: 'Original Typing Quest Series',
    series: 'Sky-Web Kid',
    issueNumber: 1,
    category: 'superhero',
    heroEmoji: '🕸️',
    stage: 5,
    targetWpm: 16,
    accentColor: '#0ea5e9',
    panels: [
      {
        id: 'sw1_1',
        sceneKey: 'roof_watch',
        speaker: 'Leo',
        caption: 'MAPLE STREET ROOFTOP',
        sfxText: 'CLICK!',
        bubbleText: 'Grandpa hid a brass grapple watch inside this old chest!',
        bgFrom: '#1d4ed8',
        bgTo: '#93c5fd'
      },
      {
        id: 'sw1_2',
        sceneKey: 'roof_swing',
        speaker: 'Sky-Web Kid',
        sfxText: 'THWIP!',
        bubbleText: 'Wait! That runaway ice-cream truck is rolling downhill!',
        bgFrom: '#0284c7',
        bgTo: '#e0f2fe'
      },
      {
        id: 'sw1_3',
        sceneKey: 'roof_catch',
        speaker: 'Sky-Web Kid',
        sfxText: 'WHOA!',
        bubbleText: 'Vine line locked on the bumper! Time for a soft brake!',
        bgFrom: '#06b6d4',
        bgTo: '#cffafe'
      },
      {
        id: 'sw1_4',
        sceneKey: 'roof_treat',
        speaker: 'Driver',
        sfxText: 'YUM!',
        bubbleText: 'You saved every cone on the block! Pick two scoops, kid!',
        bgFrom: '#f59e0b',
        bgTo: '#fef3c7'
      }
    ]
  },
  {
    id: 'comic_skyweb_2',
    title: 'The Pigeon King of Central Park',
    subtitle: 'Feathered Snack Raid!',
    source: 'Original Typing Quest Series',
    series: 'Sky-Web Kid',
    issueNumber: 2,
    category: 'superhero',
    heroEmoji: '🕸️',
    stage: 7,
    targetWpm: 18,
    accentColor: '#14b8a6',
    panels: [
      {
        id: 'sw2_1',
        sceneKey: 'roof_bird',
        speaker: 'Sky-Web Kid',
        caption: 'CENTRAL PARK FOUNTAIN',
        sfxText: 'FLAP!',
        bubbleText: 'Why is a chubby pigeon wearing a shiny tin-foil crown?',
        bgFrom: '#0d9488',
        bgTo: '#ccfbf1'
      },
      {
        id: 'sw2_2',
        sceneKey: 'roof_swing',
        speaker: 'Pigeon King',
        sfxText: 'COO-HA!',
        bubbleText: 'Hand over three warm pretzels and nobody gets tickled!',
        bgFrom: '#64748b',
        bgTo: '#e2e8f0'
      },
      {
        id: 'sw2_3',
        sceneKey: 'roof_flip',
        speaker: 'Sky-Web Kid',
        sfxText: 'FLIP!',
        bubbleText: 'Hold on, Your Highness! Try these crunchy oat seeds first!',
        bgFrom: '#10b981',
        bgTo: '#dcfce7'
      },
      {
        id: 'sw2_4',
        sceneKey: 'roof_treat',
        speaker: 'Pigeon King',
        sfxText: 'PECK!',
        bubbleText: 'Deal! My flock will guard your rooftop lookout forever!',
        bgFrom: '#fbbf24',
        bgTo: '#fef9c3'
      }
    ]
  },
  {
    id: 'comic_skyweb_3',
    title: 'The Clocktower Freeze-Out',
    subtitle: '6-Panel Winter Showdown!',
    source: 'Original Typing Quest Series',
    series: 'Sky-Web Kid',
    issueNumber: 3,
    category: 'superhero',
    heroEmoji: '🕸️',
    stage: 8,
    targetWpm: 19,
    accentColor: '#38bdf8',
    panels: [
      {
        id: 'sw3_1',
        sceneKey: 'roof_clock',
        speaker: 'Sky-Web Kid',
        caption: 'TOWN HALL CLOCKTOWER',
        sfxText: 'BRRR!',
        bubbleText: 'It is July, so why is the giant clock frozen solid?',
        bgFrom: '#0f172a',
        bgTo: '#38bdf8'
      },
      {
        id: 'sw3_2',
        sceneKey: 'villain_frost',
        speaker: 'Baron Frost',
        sfxText: 'SHING!',
        bubbleText: 'No summer parade today! My snow dial stays at zero!',
        bgFrom: '#0369a1',
        bgTo: '#bae6fd'
      },
      {
        id: 'sw3_3',
        sceneKey: 'roof_swing',
        speaker: 'Sky-Web Kid',
        sfxText: 'THWIP!',
        bubbleText: 'Quick bounce off the brass bell and dodge those icicles!',
        bgFrom: '#2563eb',
        bgTo: '#dbeafe'
      },
      {
        id: 'sw3_4',
        sceneKey: 'roof_solar',
        speaker: 'Sky-Web Kid',
        sfxText: 'GLOW!',
        bubbleText: 'Solar gloves at full heat! Time to melt that giant gear!',
        bgFrom: '#f97316',
        bgTo: '#fef08a'
      },
      {
        id: 'sw3_5',
        sceneKey: 'villain_melt',
        speaker: 'Baron Frost',
        sfxText: 'DRIP!',
        bubbleText: 'Wait! My fancy ice cape turned into a giant puddle!',
        bgFrom: '#06b6d4',
        bgTo: '#e0f2fe'
      },
      {
        id: 'sw3_6',
        sceneKey: 'roof_clock_ok',
        speaker: 'Sky-Web Kid',
        caption: 'BONG! 12:00 PM!',
        sfxText: 'CLANG!',
        bubbleText: 'Right on time! Let the sunny town parade begin!',
        bgFrom: '#22c55e',
        bgTo: '#fef9c3'
      }
    ]
  },

  // ======================== SOLAR KID & STARLIGHT RANGERS (3 ISSUES) ========================
  {
    id: 'comic_solar_1',
    title: 'The Comet That Ate Homework',
    subtitle: 'Cosmic Hero Begins',
    source: 'Original Typing Quest Series',
    series: 'Solar Kid Rangers',
    issueNumber: 1,
    category: 'cosmic',
    heroEmoji: '🚀',
    stage: 4,
    targetWpm: 15,
    accentColor: '#6366f1',
    panels: [
      {
        id: 'so1_1',
        sceneKey: 'space_comet',
        speaker: 'Solar Kid',
        caption: 'BACKYARD SWING SET',
        sfxText: 'FOOM!',
        bubbleText: 'A glowing blue pebble just bounced off the slide!',
        bgFrom: '#1e1b4b',
        bgTo: '#4f46e5'
      },
      {
        id: 'so1_2',
        sceneKey: 'space_pup',
        speaker: 'Nova Pup',
        sfxText: 'BARK!',
        bubbleText: 'Arf! Sorry I chewed a tiny corner of your math page!',
        bgFrom: '#312e81',
        bgTo: '#818cf8'
      },
      {
        id: 'so1_3',
        sceneKey: 'space_float',
        speaker: 'Solar Kid',
        sfxText: 'ZING!',
        bubbleText: 'Did you just giggle and float three feet off the grass?',
        bgFrom: '#0ea5e9',
        bgTo: '#c7d2fe'
      },
      {
        id: 'so1_4',
        sceneKey: 'space_team',
        speaker: 'Solar Kid',
        sfxText: 'SHINE!',
        bubbleText: 'Best cosmic sidekick ever! Let us check the star map.',
        bgFrom: '#f59e0b',
        bgTo: '#fef3c7'
      }
    ]
  },
  {
    id: 'comic_solar_2',
    title: 'Moon-Base Kitten Rescue',
    subtitle: 'Asteroid Bounce Mission',
    source: 'Original Typing Quest Series',
    series: 'Solar Kid Rangers',
    issueNumber: 2,
    category: 'cosmic',
    heroEmoji: '🚀',
    stage: 6,
    targetWpm: 17,
    accentColor: '#a855f7',
    panels: [
      {
        id: 'so2_1',
        sceneKey: 'space_rocket',
        speaker: 'Capt. Nova',
        caption: 'ORBIT OVER MOON-BASE 4',
        sfxText: 'BLAST!',
        bubbleText: 'Three tiny space kittens drifted past the bouncy rings!',
        bgFrom: '#0f172a',
        bgTo: '#6d28d9'
      },
      {
        id: 'so2_2',
        sceneKey: 'space_ast',
        speaker: 'Solar Kid',
        sfxText: 'BOING!',
        bubbleText: 'Easy, jet boots! Grab the ribbon next to that blue rock!',
        bgFrom: '#1e3a8a',
        bgTo: '#60a5fa'
      },
      {
        id: 'so2_3',
        sceneKey: 'space_pup',
        speaker: 'Nova Pup',
        sfxText: 'MEW!',
        bubbleText: 'Got all three! One kitten is hugging my shiny antenna!',
        bgFrom: '#4c1d95',
        bgTo: '#d8b4fe'
      },
      {
        id: 'so2_4',
        sceneKey: 'space_team',
        speaker: 'Capt. Nova',
        sfxText: 'PURR!',
        bubbleText: 'Mission complete! Extra warm star-milk for the crew!',
        bgFrom: '#059669',
        bgTo: '#a7f3d0'
      }
    ]
  },
  {
    id: 'comic_solar_3',
    title: 'Battle of the Gravity Magnet',
    subtitle: '6-Panel Cosmic Crisis!',
    source: 'Original Typing Quest Series',
    series: 'Solar Kid Rangers',
    issueNumber: 3,
    category: 'cosmic',
    heroEmoji: '🚀',
    stage: 9,
    targetWpm: 20,
    accentColor: '#2563eb',
    panels: [
      {
        id: 'so3_1',
        sceneKey: 'space_magnet',
        speaker: 'Capt. Nova',
        caption: 'STARLIGHT ZOO - HIGH ALERT',
        sfxText: 'WOMP!',
        bubbleText: 'Look! Professor Spin flipped the big zoo gravity magnet!',
        bgFrom: '#1e1b4b',
        bgTo: '#3b82f6'
      },
      {
        id: 'so3_2',
        sceneKey: 'space_float',
        speaker: 'Solar Kid',
        sfxText: 'WHOA!',
        bubbleText: 'Two happy elephants are drifting right past the clouds!',
        bgFrom: '#0284c7',
        bgTo: '#bae6fd'
      },
      {
        id: 'so3_3',
        sceneKey: 'villain_ray',
        speaker: 'Prof. Spin',
        sfxText: 'BZOO!',
        bubbleText: 'Spinning giraffes in zero-G are totally hilarious, right?',
        bgFrom: '#6d28d9',
        bgTo: '#e9d5ff'
      },
      {
        id: 'so3_4',
        sceneKey: 'space_rocket',
        speaker: 'Nova Pup',
        sfxText: 'ROAR!',
        bubbleText: 'Hang tight! I will catch the giant plug with my lasso!',
        bgFrom: '#ea580c',
        bgTo: '#fde047'
      },
      {
        id: 'so3_5',
        sceneKey: 'space_ast',
        speaker: 'Solar Kid',
        sfxText: 'CLICK!',
        bubbleText: 'Switch flipped back to gentle landing mode! Down we go!',
        bgFrom: '#0891b2',
        bgTo: '#a5f3fc'
      },
      {
        id: 'so3_6',
        sceneKey: 'space_team',
        speaker: 'Capt. Nova',
        caption: 'MISSION ACCOMPLISHED!',
        sfxText: 'HOORAY!',
        bubbleText: 'Every animal landed softly on the bouncy peanut hay!',
        bgFrom: '#16a34a',
        bgTo: '#fef9c3'
      }
    ]
  },

  // ======================== IRON ACORN: FOREST ARMOR (3 ISSUES) ========================
  {
    id: 'comic_acorn_1',
    title: 'Suit Up in the Oak Workshop',
    subtitle: 'Copper Armor Online!',
    source: 'Original Typing Quest Series',
    series: 'Iron Acorn',
    issueNumber: 1,
    category: 'cosmic',
    heroEmoji: '🛡️',
    stage: 6,
    targetWpm: 17,
    accentColor: '#d97706',
    panels: [
      {
        id: 'ac1_1',
        sceneKey: 'mech_lab',
        speaker: 'Hazel',
        caption: 'HOLLOW OAK GARAGE',
        sfxText: 'CLANK!',
        bubbleText: 'Two bolts left on my gleaming Mark-7 Acorn Jetpack!',
        bgFrom: '#78350f',
        bgTo: '#fde68a'
      },
      {
        id: 'ac1_2',
        sceneKey: 'mech_boot',
        speaker: 'Acorn AI',
        sfxText: 'CHIME!',
        bubbleText: 'Power core at 100%! Wing flaps and headlights ready.',
        bgFrom: '#0284c7',
        bgTo: '#bae6fd'
      },
      {
        id: 'ac1_3',
        sceneKey: 'mech_fly',
        speaker: 'Iron Acorn',
        sfxText: 'VROOOM!',
        bubbleText: 'Higher than the pinecones! Look at that glowing sunset!',
        bgFrom: '#ea580c',
        bgTo: '#fed7aa'
      },
      {
        id: 'ac1_4',
        sceneKey: 'mech_wave',
        speaker: 'Iron Acorn',
        sfxText: 'ZOOM!',
        bubbleText: 'Time to test these thrusters and help the woodland town!',
        bgFrom: '#15803d',
        bgTo: '#bbf7d0'
      }
    ]
  },
  {
    id: 'comic_acorn_2',
    title: 'Timber-Mech vs. the Mudslide',
    subtitle: '60-Second Bridge Rescue',
    source: 'Original Typing Quest Series',
    series: 'Iron Acorn',
    issueNumber: 2,
    category: 'cosmic',
    heroEmoji: '🛡️',
    stage: 7,
    targetWpm: 18,
    accentColor: '#ca8a04',
    panels: [
      {
        id: 'ac2_1',
        sceneKey: 'mech_rain',
        speaker: 'Beaver Mayor',
        caption: 'PINE CREEK BRIDGE',
        sfxText: 'RUMBLE!',
        bubbleText: 'Big rain washed out the wooden trail to the berry barn!',
        bgFrom: '#334155',
        bgTo: '#94a3b8'
      },
      {
        id: 'ac2_2',
        sceneKey: 'mech_fly',
        speaker: 'Iron Acorn',
        sfxText: 'WHOOSH!',
        bubbleText: 'Hold my goggles! Switching suit arms to super-builder mode!',
        bgFrom: '#b45309',
        bgTo: '#fde047'
      },
      {
        id: 'ac2_3',
        sceneKey: 'mech_bridge',
        speaker: 'Iron Acorn',
        sfxText: 'HAM-ZAP!',
        bubbleText: 'Five sturdy cedar beams locked tight in sixty seconds!',
        bgFrom: '#0d9488',
        bgTo: '#99f6e4'
      },
      {
        id: 'ac2_4',
        sceneKey: 'mech_wave',
        speaker: 'Beaver Mayor',
        sfxText: 'BRAVO!',
        bubbleText: 'That bridge is stronger than granite! Thank you, Hazel!',
        bgFrom: '#16a34a',
        bgTo: '#dcfce7'
      }
    ]
  },
  {
    id: 'comic_acorn_3',
    title: 'Thunder-Beetle Sky Race',
    subtitle: '6-Panel Redwood Cup!',
    source: 'Original Typing Quest Series',
    series: 'Iron Acorn',
    issueNumber: 3,
    category: 'cosmic',
    heroEmoji: '🛡️',
    stage: 9,
    targetWpm: 20,
    accentColor: '#f59e0b',
    panels: [
      {
        id: 'ac3_1',
        sceneKey: 'mech_race',
        speaker: 'Announcer',
        caption: 'ANNUAL REDWOOD SKY CUP',
        sfxText: 'HORN!',
        bubbleText: 'Racers ready! Three laps through the golden cloud rings!',
        bgFrom: '#1d4ed8',
        bgTo: '#93c5fd'
      },
      {
        id: 'ac3_2',
        sceneKey: 'mech_fly',
        speaker: 'Zephyr Owl',
        sfxText: 'FWOOSH!',
        bubbleText: 'Try catching my twin wind-turbines, tiny copper beetle!',
        bgFrom: '#6d28d9',
        bgTo: '#ddd6fe'
      },
      {
        id: 'ac3_3',
        sceneKey: 'mech_boot',
        speaker: 'Iron Acorn',
        sfxText: 'BEEP!',
        bubbleText: 'Stay calm! Smooth rhythm beats wild speed every turn!',
        bgFrom: '#0891b2',
        bgTo: '#cffafe'
      },
      {
        id: 'ac3_4',
        sceneKey: 'mech_rain',
        speaker: 'Zephyr Owl',
        sfxText: 'SPUTTER!',
        bubbleText: 'Oh no! My wing engine jammed inside a big misty cloud!',
        bgFrom: '#475569',
        bgTo: '#cbd5e1'
      },
      {
        id: 'ac3_5',
        sceneKey: 'mech_bridge',
        speaker: 'Iron Acorn',
        sfxText: 'CLINK!',
        bubbleText: 'Grab my tow cable, friend! We cross the finish together!',
        bgFrom: '#f97316',
        bgTo: '#fef08a'
      },
      {
        id: 'ac3_6',
        sceneKey: 'mech_wave',
        speaker: 'Announcer',
        caption: 'DOUBLE TROPHY VICTORY!',
        sfxText: 'CHEER!',
        bubbleText: 'A tie for first place and a gold medal for teamwork!',
        bgFrom: '#22c55e',
        bgTo: '#fef9c3'
      }
    ]
  },

  // ======================== BONUS HERO SPECIALS ========================
  {
    id: 'comic_skate_1',
    title: 'Volt-Board: Lightning Skater',
    subtitle: 'Storm-Streak Street Hero',
    source: 'Original Typing Quest Special',
    series: 'Hero One-Shots',
    issueNumber: 1,
    category: 'superhero',
    heroEmoji: '🛹',
    stage: 7,
    targetWpm: 18,
    accentColor: '#06b6d4',
    panels: [
      {
        id: 'sk1_1',
        sceneKey: 'skate_charge',
        speaker: 'Maya',
        caption: 'THUNDER HILL SKATEPARK',
        sfxText: 'CRACKLE!',
        bubbleText: 'My solar skateboard sparked bright blue before the storm!',
        bgFrom: '#0e7490',
        bgTo: '#67e8f9'
      },
      {
        id: 'sk1_2',
        sceneKey: 'skate_zoom',
        speaker: 'Volt-Board',
        sfxText: 'ZAP-ZOOM!',
        bubbleText: 'A lost golden puppy is shivering near the park bench!',
        bgFrom: '#2563eb',
        bgTo: '#bae6fd'
      },
      {
        id: 'sk1_3',
        sceneKey: 'skate_jump',
        speaker: 'Volt-Board',
        sfxText: 'OLLIE!',
        bubbleText: 'Leap the puddle, scoop the pup, and glide home fast!',
        bgFrom: '#7c3aed',
        bgTo: '#fde047'
      },
      {
        id: 'sk1_4',
        sceneKey: 'skate_home',
        speaker: 'Maya',
        sfxText: 'LICK!',
        bubbleText: 'Dry towels and dog treats! Fastest rescue on four wheels!',
        bgFrom: '#10b981',
        bgTo: '#dcfce7'
      }
    ]
  },
  {
    id: 'comic_dragon_1',
    title: 'Dragon-Mail Express',
    subtitle: 'Sky-Island Delivery Crew',
    source: 'Original Typing Quest Special',
    series: 'Classic Tales',
    issueNumber: 1,
    category: 'classic',
    heroEmoji: '🐉',
    stage: 8,
    targetWpm: 19,
    accentColor: '#10b981',
    panels: [
      {
        id: 'dr1_1',
        sceneKey: 'dragon_post',
        speaker: 'Ember',
        caption: 'CLOUD-TOP POST OFFICE',
        sfxText: 'STAMP!',
        bubbleText: 'One shiny birthday parcel marked for Breeze Island!',
        bgFrom: '#047857',
        bgTo: '#a7f3d0'
      },
      {
        id: 'dr1_2',
        sceneKey: 'dragon_wind',
        speaker: 'Ember',
        sfxText: 'FLAP!',
        bubbleText: 'Gusty crosswinds ahead! Tuck wings and dive like a dart!',
        bgFrom: '#0ea5e9',
        bgTo: '#e0f2fe'
      },
      {
        id: 'dr1_3',
        sceneKey: 'dragon_drop',
        speaker: 'Ember',
        sfxText: 'POP!',
        bubbleText: 'Silk parachute open! Floating straight to the front porch!',
        bgFrom: '#f59e0b',
        bgTo: '#fef3c7'
      },
      {
        id: 'dr1_4',
        sceneKey: 'dragon_party',
        speaker: 'Kiddo',
        sfxText: 'YAY!',
        bubbleText: 'Right on time! Stay for a slice of toasted marshmallow cake!',
        bgFrom: '#ec4899',
        bgTo: '#fce7f3'
      }
    ]
  },

  // ======================== CLASSIC TALES (5 EXISTING ISSUES — IDS PRESERVED) ========================
  {
    id: 'comic_nemo_cloud_train',
    title: "Little Nemo's Cloud Train",
    subtitle: 'Wholesome Dreamland Adventure',
    source: 'Inspired by Winsor McCay (1905, Public Domain)',
    series: 'Classic Tales',
    issueNumber: 2,
    category: 'classic',
    heroEmoji: '🚂',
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
    series: 'Classic Tales',
    issueNumber: 3,
    category: 'classic',
    heroEmoji: '🐰',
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
    series: 'Classic Tales',
    issueNumber: 4,
    category: 'classic',
    heroEmoji: '🐢',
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
    id: 'comic_barnaby_pancakes',
    title: "Barnaby Bear's Campfire Pancakes",
    subtitle: 'Backwoods Breakfast Comedy',
    source: 'Original Typing Quest Comic',
    series: 'Classic Tales',
    issueNumber: 5,
    category: 'classic',
    heroEmoji: '🐻',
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
    series: 'Classic Tales',
    issueNumber: 6,
    category: 'classic',
    heroEmoji: '🦉',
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
