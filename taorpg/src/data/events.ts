import { AlchemyPill, CultivationEvent, SectTrialOpponent } from '../types/game';

export const ALCHEMY_PILLS: AlchemyPill[] = [
  {
    id: 'qi_gathering_pill',
    name: 'Qi Gathering Pill',
    cost: 22,
    shortEffect: '+55% of Realm Qi',
    description: 'Steeped in dew-fern and amber moss; rapidly floods the dantian with pure spiritual mist.',
    kind: 'qi',
    value: 0.55
  },
  {
    id: 'foundation_pill',
    name: 'Breakthrough Elixir',
    cost: 38,
    shortEffect: '+15% Breakthrough Odds',
    description: 'Stabilizes turbulent meridians before storming a realm bottleneck (stacks up to +45%).',
    kind: 'breakthrough',
    value: 0.15
  },
  {
    id: 'longevity_peach',
    name: 'Longevity Peach Pill',
    cost: 55,
    shortEffect: '+35 Max Lifespan',
    description: 'Distilled from orchard sap; refreshes mortal vitality to delay aging and extend cultivation.',
    kind: 'lifespan',
    value: 35
  },
  {
    id: 'root_purify_pill',
    name: 'Spirit Root Purifier',
    cost: 90,
    shortEffect: 'Awaken New Root',
    description: 'Washes marrow with five-element spring water, awakening a dormant Spirit Root if below 4 roots.',
    kind: 'root_purify',
    value: 1
  }
];

export const SECT_TRIALS: SectTrialOpponent[] = [
  {
    id: 'trial_inner',
    name: 'Brother Zhao',
    title: 'Inner Gate Examiner',
    targetRank: 'inner',
    realmIndex: 2,
    element: 'earth',
    power: 210,
    rewardStones: 45,
    rewardQi: 110,
    avatar: {
      hairStyle: 1,
      hairColor: '#2a2420',
      robeColor: '#6c5330',
      robeTrim: '#fcd34d',
      skinTone: '#e7c6aa',
      ornament: 'none',
      genderPresentation: 'm',
      expression: 'fierce'
    }
  },
  {
    id: 'trial_core',
    name: 'Senior Sister Mei',
    title: 'Frost Lantern Disciple',
    targetRank: 'core',
    realmIndex: 4,
    element: 'water',
    power: 720,
    rewardStones: 110,
    rewardQi: 420,
    avatar: {
      hairStyle: 2,
      hairColor: '#1f2428',
      robeColor: '#1e4f63',
      robeTrim: '#67e8f9',
      skinTone: '#f8e6d5',
      ornament: 'pin',
      genderPresentation: 'f',
      expression: 'calm'
    }
  },
  {
    id: 'trial_top',
    name: 'Sword Heir Chu',
    title: 'Vermilion Blade Prodigy',
    targetRank: 'top',
    realmIndex: 6,
    element: 'fire',
    power: 2100,
    rewardStones: 260,
    rewardQi: 1450,
    avatar: {
      hairStyle: 0,
      hairColor: '#313842',
      robeColor: '#7c2d23',
      robeTrim: '#fdba74',
      skinTone: '#f5e0cc',
      ornament: 'crown',
      genderPresentation: 'm',
      expression: 'fierce'
    }
  },
  {
    id: 'trial_elder',
    name: 'Grandmaster Gu',
    title: 'Bronze Bell Arbiter',
    targetRank: 'elder',
    realmIndex: 8,
    element: 'metal',
    power: 5800,
    rewardStones: 620,
    rewardQi: 4800,
    avatar: {
      hairStyle: 1,
      hairColor: '#e2e8f0',
      robeColor: '#475569',
      robeTrim: '#d6a442',
      skinTone: '#eed4bc',
      ornament: 'halo',
      genderPresentation: 'm',
      expression: 'serene'
    }
  }
];

export const CULTIVATION_EVENTS: CultivationEvent[] = [
  {
    id: 'spirit_herb',
    title: 'Found a Spirit Herb',
    category: 'opportunity',
    description:
      'Beneath a damp pine cliff, a jade-stemmed herb radiates pale moonlight. Its dew pulses with clean Qi.',
    choices: [
      {
        id: 'refine',
        label: 'Refine & Absorb',
        hint: '+45% realm Qi immediately',
        outcome: {
          qiPctOfReq: 0.45,
          logText: 'You steeped the spirit herb in breath; warm jade Qi surged through your meridians.'
        }
      },
      {
        id: 'sell',
        label: 'Trade at Sect Market',
        hint: '+35 Spirit Stones',
        outcome: {
          spiritStonesDelta: 35,
          logText: 'An apothecary gladly traded a heavy pouch of Spirit Stones for the intact herb.'
        }
      },
      {
        id: 'nurture',
        label: 'Steep into Longevity Tea',
        hint: '+12 Max Lifespan, +15% Qi',
        outcome: {
          lifespanDelta: 12,
          qiPctOfReq: 0.15,
          logText: 'The bitter emerald brew calmed your pulse and added years to your mortal vessel.'
        }
      }
    ]
  },
  {
    id: 'heart_demon',
    title: 'Heart Demon Tribulation',
    category: 'tribulation',
    description:
      'Shadows whisper doubts from past failures during midnight meditation. Will you shatter them or endure quietly?',
    choices: [
      {
        id: 'confront',
        label: 'Shatter with Willpower',
        hint: '65%: +12% Breakthrough Buff & Qi | 35%: -20% Qi',
        outcome: {
          breakthroughBuffDelta: 0.12,
          qiPctOfReq: 0.25,
          logText: 'Your dao heart rang like a bronze bell! The illusion shattered into clear enlightenment.'
        },
        riskOutcome: {
          chance: 0.35,
          outcome: {
            qiPctOfReq: -0.2,
            logText: 'The shadow lashed back, scattering a portion of your gathered Qi into the mist.'
          }
        }
      },
      {
        id: 'calm',
        label: 'Recite Ancestral Sutra',
        hint: 'Safe: +5% Breakthrough Buff',
        outcome: {
          breakthroughBuffDelta: 0.05,
          logText: 'Echoes of your ancestors’ calm chants dissolved the fog without risk.'
        }
      }
    ]
  },
  {
    id: 'elder_guidance',
    title: "Elder's Guidance",
    category: 'sect',
    description:
      'A silver-haired peak elder notices your breath rhythm while sweeping fallen ginkgo leaves beside the gate.',
    choices: [
      {
        id: 'ask_breakthrough',
        label: 'Ask About Bottlenecks',
        hint: '+10% Breakthrough Buff',
        outcome: {
          breakthroughBuffDelta: 0.1,
          logText: 'With three quiet words on breath reversal, the elder untangled a knot blocking your next realm.'
        }
      },
      {
        id: 'ask_qi',
        label: 'Copy the Breathing Scroll',
        hint: '+35% Qi & +18 Spirit Stones',
        outcome: {
          qiPctOfReq: 0.35,
          spiritStonesDelta: 18,
          logText: 'Studying the brush strokes refreshed your cultivation cycle and earned a small stipend.'
        }
      }
    ]
  },
  {
    id: 'ancestral_stele',
    title: 'Ancestral Stele Resonance',
    category: 'ancestral',
    description:
      'Passing the family shrine, an ink-carved tablet bearing your lineage name begins to emit warm golden light.',
    choices: [
      {
        id: 'offer_incense',
        label: 'Offer Incense & Meditate',
        hint: '+30% Qi, +6% Breakthrough',
        outcome: {
          qiPctOfReq: 0.3,
          breakthroughBuffDelta: 0.06,
          logText: 'Ancient Qi drifted down from the tablet like silk threads, steadying your spirit.'
        }
      },
      {
        id: 'bloodline_echo',
        label: 'Awaken Bloodline Echo',
        hint: '40%: Reveal Rare Physique | 60%: +45 Stones',
        outcome: {
          grantPhysiqueId: 'dual_pupils',
          qiPctOfReq: 0.2,
          logText: 'A faint twin-iris reflection flickered in the shrine basin—ancient Dual Pupils awakened!'
        },
        riskOutcome: {
          chance: 0.6,
          outcome: {
            spiritStonesDelta: 45,
            logText: 'The stele stayed quiet but opened a hidden recess containing forgotten Spirit Stones.'
          }
        }
      }
    ]
  },
  {
    id: 'ancient_cave',
    title: 'Ancient Cave Mansion',
    category: 'opportunity',
    description:
      'A landslide exposes a moss-sealed stone door inscribed with faded talismans from an extinct cultivator.',
    choices: [
      {
        id: 'explore',
        label: 'Break the Formation',
        hint: '70%: +65 Stones & +35% Qi | 30%: -8 Lifespan',
        outcome: {
          spiritStonesDelta: 65,
          qiPctOfReq: 0.35,
          logText: 'You slipped past the rusted sword array and recovered an elder’s sealed jade purse!'
        },
        riskOutcome: {
          chance: 0.3,
          outcome: {
            lifespanDelta: -8,
            spiritStonesDelta: 20,
            logText: 'A lingering miasma grazed your chest before you retreated with a few Spirit Stones.'
          }
        }
      },
      {
        id: 'sketch',
        label: 'Sketch the Exterior Runes',
        hint: 'Safe: +25% Qi',
        outcome: {
          qiPctOfReq: 0.25,
          logText: 'Tracing the outer geometry sharpened your comprehension of natural Qi flow.'
        }
      }
    ]
  },
  {
    id: 'pill_merchant',
    title: 'Mysterious Pill Merchant',
    category: 'opportunity',
    description:
      'A veiled traveler bearing a gourd staff offers a trade along the mist-shrouded bridge.',
    choices: [
      {
        id: 'buy_mystery',
        label: 'Pay 25 Stones for Jade Vial',
        hint: '-25 Stones | +12% Breakthrough & +20 Lifespan',
        outcome: {
          spiritStonesDelta: -25,
          breakthroughBuffDelta: 0.12,
          lifespanDelta: 20,
          logText: 'The honeyed pill melted instantly on your tongue—vitality bloomed within.'
        }
      },
      {
        id: 'decline',
        label: 'Bow & Pass By',
        hint: '+20% Qi from steady resolve',
        outcome: {
          qiPctOfReq: 0.2,
          logText: 'Unmoved by greed, you walked on and felt your heart grow calmer.'
        }
      }
    ]
  },
  {
    id: 'spirit_vein',
    title: 'Spirit Vein Eruption',
    category: 'sect',
    description:
      'Mist pours out of a cracked ravine behind the bamboo hall; disciples race to claim a spot in the tide.',
    choices: [
      {
        id: 'absorb_front',
        label: 'Sit at the Center',
        hint: '+55% Qi immediately',
        outcome: {
          qiPctOfReq: 0.55,
          logText: 'Silver mist swirled into your meridians like a rushing river, filling your dantian.'
        }
      },
      {
        id: 'gather_crystals',
        label: 'Mine Condensed Stones',
        hint: '+50 Spirit Stones',
        outcome: {
          spiritStonesDelta: 50,
          logText: 'You pried shimmering low-grade Spirit Stones loose from the fissure walls.'
        }
      }
    ]
  },
  {
    id: 'moonlit_surge',
    title: 'Moonlit Qi Surge',
    category: 'opportunity',
    description:
      'During the harvest full moon, heaven and earth fall silent and every blade of grass shimmers with frost-white light.',
    choices: [
      {
        id: 'meditate_moon',
        label: 'Drink the Moonlight',
        hint: '+35% Qi & +8% Breakthrough',
        outcome: {
          qiPctOfReq: 0.35,
          breakthroughBuffDelta: 0.08,
          logText: 'Cool lunar essence settled effortlessly beneath your ribs.'
        }
      },
      {
        id: 'comprehend_root',
        label: 'Attune Water Spirit Root',
        hint: 'Adds Water root (if missing) or +28% Qi',
        outcome: {
          addRoot: 'water',
          qiPctOfReq: 0.28,
          logText: 'Lunar reflections awakened a crisp Water current along your spirit channels.'
        }
      }
    ]
  },
  {
    id: 'disciple_spar',
    title: 'Friendly Courtyard Spar',
    category: 'sect',
    description:
      'A fellow disciple tosses a wooden practice sword at your feet, smiling beneath the peach blossoms.',
    choices: [
      {
        id: 'accept_spar',
        label: 'Accept the Duel',
        hint: '+30% Qi & +25 Spirit Stones',
        outcome: {
          qiPctOfReq: 0.3,
          spiritStonesDelta: 25,
          logText: 'Trading thirty exchanges sharpened your footwork and won applause from passing elders.'
        }
      },
      {
        id: 'sword_meditation',
        label: 'Observe Their Forms',
        hint: '+9% Breakthrough Buff',
        outcome: {
          breakthroughBuffDelta: 0.09,
          logText: 'Watching the rhythm of their turns revealed a subtle opening in your own circulation.'
        }
      }
    ]
  },
  {
    id: 'fortune_teller',
    title: 'Traveling Fortune Teller',
    category: 'ancestral',
    description:
      'An old blind sage traces lines on parchment with a dry brush: “Your bloodline reaches toward the clouds.”',
    choices: [
      {
        id: 'ask_lifespan',
        label: 'Seek Longevity Charm',
        hint: '+18 Max Lifespan',
        outcome: {
          lifespanDelta: 18,
          logText: 'The vermilion paper charm warmed your palm and eased years of subtle strain.'
        }
      },
      {
        id: 'ask_fortune',
        label: 'Seek Wealth Omen',
        hint: '+40 Spirit Stones',
        outcome: {
          spiritStonesDelta: 40,
          logText: 'Following his cryptic rhyme led straight to an unclaimed cache beneath the bridge.'
        }
      },
      {
        id: 'ask_dao',
        label: 'Seek Immortal Insight',
        hint: '25%: Immortal Trait Rumor (+15% Buff) | 75%: +25% Qi',
        outcome: {
          grantPhysiqueId: 'heavenly_sword_heart',
          breakthroughBuffDelta: 0.15,
          logText: 'A single ringing bell note pierced your mind—your sword heart stirred awake!'
        },
        riskOutcome: {
          chance: 0.75,
          outcome: {
            qiPctOfReq: 0.25,
            logText: 'His riddle lingered quietly, nudging your cultivation a step forward.'
          }
        }
      }
    ]
  }
];
