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
  },
  {
    id: 'trial_patriarch',
    name: 'Peak Sovereign Shen',
    title: 'Nine-Peaks Sect Patriarch',
    targetRank: 'patriarch',
    realmIndex: 10,
    element: 'earth',
    power: 16500,
    rewardStones: 1600,
    rewardQi: 14000,
    avatar: {
      hairStyle: 0,
      hairColor: '#e2e8f0',
      robeColor: '#6c5330',
      robeTrim: '#d6a442',
      skinTone: '#f5e0cc',
      ornament: 'crown',
      genderPresentation: 'm',
      expression: 'serene'
    }
  },
  {
    id: 'trial_immortal_arbiter',
    name: 'Celestial Arbiter Xuan',
    title: 'Heavenly Gate Warden',
    targetRank: 'patriarch',
    realmIndex: 12,
    element: 'wood',
    power: 48000,
    rewardStones: 4200,
    rewardQi: 36000,
    avatar: {
      hairStyle: 2,
      hairColor: '#e2e8f0',
      robeColor: '#1f5e48',
      robeTrim: '#f5d08a',
      skinTone: '#f8e6d5',
      ornament: 'halo',
      genderPresentation: 'f',
      expression: 'calm'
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
          herbsDelta: 2,
          logText: 'You steeped the spirit herb in breath and kept two fresh stalks for alchemy.'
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
          daoHeartDelta: 10,
          karmaDelta: 6,
          logText: 'Your dao heart rang like a bronze bell! The illusion shattered into clear enlightenment.'
        },
        riskOutcome: {
          chance: 0.35,
          outcome: {
            qiPctOfReq: -0.2,
            daoHeartDelta: -8,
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
  },
  {
    id: 'young_master_insult',
    title: 'Arrogant Young Master',
    category: 'sect',
    description:
      'A silken-robed clan scion blocks the tea pavilion stairs: “Kneel and hand over your spirit stones, country ant!”',
    choices: [
      {
        id: 'humble_defeat',
        label: 'Slap His Palm & Spare Him',
        hint: '+12 Karma (Righteous), +40 Stones & +8 Dao Heart',
        outcome: {
          karmaDelta: 12,
          daoHeartDelta: 8,
          spiritStonesDelta: 40,
          cultivationPowerDelta: 18,
          logText: 'With a calm flick of your sleeve you humbled the scion without spilling blood, earning loud praise.'
        }
      },
      {
        id: 'cripple_seize',
        label: 'Seize His Spatial Ring',
        hint: '-15 Karma (Demonic), +95 Stones & +35 Power',
        outcome: {
          karmaDelta: -15,
          spiritStonesDelta: 95,
          essenceDelta: 2,
          cultivationPowerDelta: 35,
          logText: 'Ruthlessly breaking his guard, you emptied his jade ring of Stones and Refining Essence!'
        }
      }
    ]
  },
  {
    id: 'immortal_auction',
    title: 'Underground Immortal Auction',
    category: 'opportunity',
    description:
      'Masked elders bid fiercely under dim lanternlight over a sealed jade box rumored to hold primordial essence.',
    choices: [
      {
        id: 'bid_box',
        label: 'Bid 35 Stones for the Box',
        hint: '-35 Stones | +4 Essence, +4 Herbs & +12% BT Buff',
        outcome: {
          spiritStonesDelta: -35,
          essenceDelta: 4,
          herbsDelta: 4,
          breakthroughBuffDelta: 0.12,
          logText: 'Cracking the talisman seal released luminous clouds, rare herbs, and stellar Refining Essence!'
        }
      },
      {
        id: 'observe_elders',
        label: 'Observe Hidden Auras',
        hint: '+10 Dao Heart & +30% Qi',
        outcome: {
          daoHeartDelta: 10,
          qiPctOfReq: 0.3,
          logText: 'Listening quietly to the bidding sharpened your judgment of strength and patience.'
        }
      }
    ]
  },
  {
    id: 'sword_graveyard',
    title: 'Ancient Sword Graveyard',
    category: 'ancestral',
    description:
      'Ten thousand broken blades hum beneath crimson clouds, testing the spine of every cultivator who steps within.',
    choices: [
      {
        id: 'absorb_intent',
        label: 'Endure the Blade Intent',
        hint: '+40 Perm Power, +3 Essence, +6 Dao Heart',
        outcome: {
          cultivationPowerDelta: 40,
          essenceDelta: 3,
          daoHeartDelta: 6,
          logText: 'Sword-Qi carved resilience into your bones; your aura sharpened like tempered steel!'
        }
      },
      {
        id: 'bury_swords',
        label: 'Pay Respects to Fallen Blades',
        hint: '+14 Karma (Righteous) & +12% BT Buff',
        outcome: {
          karmaDelta: 14,
          daoHeartDelta: 10,
          breakthroughBuffDelta: 0.12,
          logText: 'A chorus of grateful chimes faded across the ridge, blessing your next bottleneck.'
        }
      }
    ]
  },
  {
    id: 'demonic_ambush',
    title: 'Blood-Robe Ambush',
    category: 'tribulation',
    description:
      'Three masked cultivators leap from the misty bamboo waving crimson banners and offering a dark pact.',
    choices: [
      {
        id: 'defend_righteous',
        label: 'Stand Firm & Repel Them',
        hint: '+14 Karma, +3 Essence & +25% Qi',
        outcome: {
          karmaDelta: 14,
          essenceDelta: 3,
          qiPctOfReq: 0.25,
          daoHeartDelta: 6,
          logText: 'Your righteous strike scattered their blood banner and left pure Spirit Essence behind.'
        }
      },
      {
        id: 'devour_banner',
        label: 'Refine Their Demonic Flag',
        hint: '-18 Karma (Demonic), +55 Power & +50% Qi',
        outcome: {
          karmaDelta: -18,
          cultivationPowerDelta: 55,
          qiPctOfReq: 0.5,
          daoHeartDelta: -6,
          logText: 'Devouring the forbidden blood-Qi made your aura terrifyingly heavy!'
        }
      }
    ]
  },
  {
    id: 'spirit_tea_debate',
    title: 'Cloud-Peak Spirit Tea Debate',
    category: 'sect',
    description:
      'Elders gather around boiling spring tea beneath old pines to debate whether the Dao favors stillness or strife.',
    choices: [
      {
        id: 'stillness',
        label: 'Speak of Mirror Stillness',
        hint: '+14 Dao Heart, +8 Karma & +3 Herbs',
        outcome: {
          daoHeartDelta: 14,
          karmaDelta: 8,
          herbsDelta: 3,
          logText: 'Your quiet words hushed the courtyard; an elder gifted fresh tea-herbs in approval.'
        }
      },
      {
        id: 'strife',
        label: 'Speak of Defying Heaven',
        hint: '+30 Perm Power, -8 Karma & +30% Qi',
        outcome: {
          cultivationPowerDelta: 30,
          karmaDelta: -8,
          qiPctOfReq: 0.3,
          logText: 'Lightning cracked distantly at your boldness—your blood stirred with fierce ambition.'
        }
      }
    ]
  },
  {
    id: 'star_meteor_vein',
    title: 'Fallen Star Meteor Vein',
    category: 'opportunity',
    description:
      'A glowing comet fractures above the western crags, scattering celestial iron across the pine valley.',
    choices: [
      {
        id: 'mine_iron',
        label: 'Harvest Starlight Essence',
        hint: '+5 Refining Essence & +35 Stones',
        outcome: {
          essenceDelta: 5,
          spiritStonesDelta: 35,
          logText: 'You pried cool celestial ore from the smoking crater—perfect for forging Natal Artifacts!'
        }
      },
      {
        id: 'bathe_star',
        label: 'Bathe in Star-Qi',
        hint: '+45% Qi & +10% BT Buff',
        outcome: {
          qiPctOfReq: 0.45,
          breakthroughBuffDelta: 0.1,
          logText: 'Silvery star-mist soaked through every meridian, lighting your inner sea.'
        }
      }
    ]
  },
  {
    id: 'wounded_spirit_fox',
    title: 'Wounded Spirit Fox',
    category: 'opportunity',
    description:
      'A snow-white fox cub whines behind a boulder, cradling a golden stalk of three-hundred-year ginseng.',
    choices: [
      {
        id: 'heal_fox',
        label: 'Bind Its Wound & Release',
        hint: '+16 Karma (Righteous), +5 Herbs & +10 Dao Heart',
        outcome: {
          karmaDelta: 16,
          herbsDelta: 5,
          daoHeartDelta: 10,
          logText: 'The fox bowed three times before vanishing, leaving rare spirit herbs at your boots.'
        }
      },
      {
        id: 'take_ginseng',
        label: 'Take the Ginseng Directly',
        hint: '-10 Karma, +65% Qi & +18 Lifespan',
        outcome: {
          karmaDelta: -10,
          qiPctOfReq: 0.65,
          lifespanDelta: 18,
          daoHeartDelta: -5,
          logText: 'The fiery ginseng flooded your meridians with vitality, though guilt stirred quietly.'
        }
      }
    ]
  },
  {
    id: 'heart_demon_mirage',
    title: 'Mirror of Past Regrets',
    category: 'tribulation',
    description:
      'Inside a misty cave spring, the water refuses to reflect your face—showing instead the realm you fear failing.',
    choices: [
      {
        id: 'accept_flaw',
        label: 'Bow to Imperfection',
        hint: '+18 Dao Heart & +6% BT Buff',
        outcome: {
          daoHeartDelta: 18,
          breakthroughBuffDelta: 0.06,
          logText: 'The ripples smoothed into glass; your Dao Heart gleamed clearer than before.'
        }
      },
      {
        id: 'burn_mirror',
        label: 'Shatter the Pool with Fire',
        hint: '60%: +45 Power & +2 Essence | 40%: -12 Dao Heart',
        outcome: {
          cultivationPowerDelta: 45,
          essenceDelta: 2,
          logText: 'Steaming shards flew apart revealing a crystalline chunk of Refining Essence beneath!'
        },
        riskOutcome: {
          chance: 0.4,
          outcome: {
            daoHeartDelta: -12,
            logText: 'Cold mist rushed back into your chest, leaving fleeting whispers in your mind.'
          }
        }
      }
    ]
  }
];
