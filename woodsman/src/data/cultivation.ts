import { CultivationStage, QuestDef } from '../types/game';

const REALM_DEFS: { name: string; minLvlBase: number; qiBase: number; multBase: number; bonus: string; aura: string }[] = [
  { name: 'Mortal Woodsman',      minLvlBase: 1,  qiBase: 180,    multBase: 1.0,  bonus: '+5% Trail Stamina',     aura: 'rgba(180, 160, 120, 0.25)' },
  { name: 'Meridian Awakening',   minLvlBase: 6,  qiBase: 550,    multBase: 1.25, bonus: '+12% All Stats',        aura: 'rgba(74, 222, 128, 0.35)' },
  { name: 'Qi Gathering',         minLvlBase: 15, qiBase: 1400,   multBase: 1.55, bonus: '+22% Skill Power',      aura: 'rgba(56, 189, 248, 0.42)' },
  { name: 'Core Forging',         minLvlBase: 28, qiBase: 3600,   multBase: 1.95, bonus: '+30% Max HP & Crit',    aura: 'rgba(251, 191, 36, 0.48)' },
  { name: 'Nascent Spirit',       minLvlBase: 44, qiBase: 8500,   multBase: 2.5,  bonus: '+45% Spirit & Armor',   aura: 'rgba(192, 132, 252, 0.55)' },
  { name: 'Wilderness Sovereign', minLvlBase: 64, qiBase: 20000,  multBase: 3.25, bonus: '+65% Frontier Damage',  aura: 'rgba(248, 113, 113, 0.58)' },
  { name: 'Celestial Trailblazer',minLvlBase: 84, qiBase: 48000,  multBase: 4.3,  bonus: 'Immortal Frontier Aura',aura: 'rgba(253, 224, 71, 0.72)' }
];

const SUB_STAGES: ('Early' | 'Mid' | 'Late')[] = ['Early', 'Mid', 'Late'];

export const CULTIVATION_STAGES: CultivationStage[] = REALM_DEFS.flatMap((r, ri) =>
  SUB_STAGES.map((sub, si) => {
    const idx = ri * 3 + si;
    return {
      index: idx,
      realmName: r.name,
      subStage: sub,
      label: `${r.name} — ${sub}`,
      qiRequired: Math.round(r.qiBase * (1 + si * 0.55)),
      minLevel: r.minLvlBase + si * 2,
      statMult: Number((r.multBase + si * 0.09).toFixed(2)),
      bonusLabel: r.bonus,
      auraColor: r.aura
    };
  })
);

export function getCultivationStage(realmIndex: number): CultivationStage {
  const clamped = Math.max(0, Math.min(CULTIVATION_STAGES.length - 1, Math.round(realmIndex) || 0));
  return CULTIVATION_STAGES[clamped];
}

export const FRONTIER_QUESTS: QuestDef[] = [
  {
    id: 'q_open_starter_chest',
    title: 'Open Your Frontier Supply Chest',
    description: 'Open the sealed supply chest waiting in your Bag (B) to claim your first piece of rare backcountry gear.',
    kind: 'open_chest',
    targetCount: 1,
    rewardGold: 120,
    rewardJade: 15,
    rewardXp: 80,
    rewardEp: 25
  },
  {
    id: 'q_hollow_clear',
    title: 'Clear Appalachian Hollow',
    description: 'Hunt 6 hostile beasts prowling the timber platforms of Appalachian Hollow.',
    kind: 'kill_mob',
    targetCount: 6,
    targetZoneId: 'appalachian_hollow',
    rewardGold: 220,
    rewardJade: 25,
    rewardXp: 160,
    rewardEp: 40
  },
  {
    id: 'q_forage_basics',
    title: 'Backcountry Foraging',
    description: 'Harvest 4 Timber, Ore, or Spirit Herb nodes using E / Tap while standing next to them.',
    kind: 'harvest',
    targetCount: 4,
    rewardGold: 180,
    rewardJade: 20,
    rewardXp: 140,
    rewardEp: 35,
    rewardChest: 'uncommon'
  },
  {
    id: 'q_first_boss',
    title: 'Topple the Briar-Back Brute',
    description: 'Defeat the Briar-Back Village Brute boss at the eastern clearing of Appalachian Hollow.',
    kind: 'kill_boss',
    targetCount: 1,
    targetZoneId: 'appalachian_hollow',
    rewardGold: 450,
    rewardJade: 60,
    rewardXp: 360,
    rewardEp: 80,
    rewardChest: 'rare'
  },
  {
    id: 'q_craft_campfire',
    title: 'Campfire Alchemy',
    description: 'Craft any jerky, tonic, or Spirit Dew at the Shop → Campfire Cook & Alchemy tab.',
    kind: 'craft',
    targetCount: 1,
    rewardGold: 200,
    rewardJade: 30,
    rewardXp: 180,
    rewardEp: 45
  },
  {
    id: 'q_meridian_breakthrough',
    title: 'Awaken Your Meridians',
    description: 'Gather Qi and trigger a Realm Breakthrough inside the Character (C) modal.',
    kind: 'breakthrough',
    targetCount: 1,
    rewardGold: 500,
    rewardJade: 80,
    rewardXp: 400,
    rewardEp: 100,
    rewardChest: 'rare'
  },
  {
    id: 'q_first_duel',
    title: 'Trail Duelist (+100 EP)',
    description: 'Challenge and defeat another Manifest player (or rival ghost) in Gameplay → Multiplayer & Duels.',
    kind: 'duel_win',
    targetCount: 1,
    rewardGold: 600,
    rewardJade: 90,
    rewardXp: 500,
    rewardEp: 100,
    rewardChest: 'epic'
  },
  {
    id: 'q_reach_lvl_15',
    title: 'Seasoned Pioneer',
    description: 'Reach Character Level 15 exploring the Pine Barrens and Ozark Spirit Caverns.',
    kind: 'reach_level',
    targetCount: 15,
    rewardGold: 900,
    rewardJade: 120,
    rewardXp: 700,
    rewardEp: 140,
    rewardChest: 'epic'
  },
  {
    id: 'q_slay_30',
    title: 'Frontier Bounty Hunter',
    description: 'Defeat 30 wilderness monsters across any zone.',
    kind: 'kill_mob',
    targetCount: 30,
    rewardGold: 1200,
    rewardJade: 150,
    rewardXp: 950,
    rewardEp: 180,
    rewardChest: 'epic'
  },
  {
    id: 'q_three_bosses',
    title: 'Warden of the Wilds',
    description: 'Defeat 3 Zone Bosses (co-op kills count!).',
    kind: 'kill_boss',
    targetCount: 3,
    rewardGold: 2200,
    rewardJade: 260,
    rewardXp: 1800,
    rewardEp: 250,
    rewardChest: 'legendary'
  },
  {
    id: 'q_reach_lvl_40',
    title: 'Core-Forged Trailmaster',
    description: 'Reach Character Level 40 along the Rocky Timberline & Yellowstone Rift.',
    kind: 'reach_level',
    targetCount: 40,
    rewardGold: 3500,
    rewardJade: 400,
    rewardXp: 3000,
    rewardEp: 350,
    rewardChest: 'legendary'
  },
  {
    id: 'q_three_duels',
    title: 'Legend of the Outpost',
    description: 'Win 3 Player Duels across the Manifest frontier.',
    kind: 'duel_win',
    targetCount: 3,
    rewardGold: 3800,
    rewardJade: 450,
    rewardXp: 3200,
    rewardEp: 400,
    rewardChest: 'legendary'
  }
];
