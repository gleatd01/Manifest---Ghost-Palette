import {
  BagChest,
  BagGem,
  BagItem,
  CharacterSave,
  ClassId,
  DerivedStats,
  ElementType,
  EquipSlot,
  GearItem,
  ItemProc,
  Rarity,
  SocketGem,
  StatBlock
} from '../types/game';
import { CLASSES } from './classes';
import { getCultivationStage } from './cultivation';

export const EQUIP_SLOTS: { slot: EquipSlot; label: string }[] = [
  { slot: 'head', label: 'Head' },
  { slot: 'amulet', label: 'Amulet' },
  { slot: 'shoulders', label: 'Shoulders' },
  { slot: 'chest', label: 'Chest' },
  { slot: 'hands', label: 'Hands' },
  { slot: 'waist', label: 'Waist' },
  { slot: 'legs', label: 'Legs' },
  { slot: 'feet', label: 'Feet' },
  { slot: 'ring1', label: 'Ring 1' },
  { slot: 'ring2', label: 'Ring 2' },
  { slot: 'mainHand', label: 'Main Hand' },
  { slot: 'offHand', label: 'Off-Hand' }
];

export const RARITY_META: Record<Rarity, { label: string; color: string; bg: string; statMult: number; affixes: number; sockets: number; dropWeight: number }> = {
  common:    { label: 'Common',    color: '#d1d5db', bg: 'rgba(156,163,175,0.14)', statMult: 1.0,  affixes: 1, sockets: 0, dropWeight: 48 },
  uncommon:  { label: 'Uncommon',  color: '#4ade80', bg: 'rgba(34,197,94,0.14)',   statMult: 1.25, affixes: 2, sockets: 1, dropWeight: 30 },
  rare:      { label: 'Rare',      color: '#38bdf8', bg: 'rgba(56,189,248,0.15)',  statMult: 1.55, affixes: 3, sockets: 1, dropWeight: 14 },
  epic:      { label: 'Epic',      color: '#c084fc', bg: 'rgba(192,132,252,0.16)', statMult: 1.95, affixes: 4, sockets: 2, dropWeight: 5.5 },
  legendary: { label: 'Legendary', color: '#fbbf24', bg: 'rgba(251,191,36,0.18)',  statMult: 2.45, affixes: 5, sockets: 2, dropWeight: 2.1 },
  mythic:    { label: 'Mythic',    color: '#fb7185', bg: 'rgba(251,113,133,0.20)', statMult: 3.1,  affixes: 6, sockets: 3, dropWeight: 0.4 }
};

export const SPIRIT_STONES: SocketGem[] = [
  { id: 'gem_ruby',     name: 'Cinnabar Ember Stone',  color: '#ef4444', tier: 1, stats: { might: 6, fireRes: 8 }, elemBonus: { type: 'fire', min: 6, max: 14 } },
  { id: 'gem_jade',     name: 'Pine-Jade Spirit Core', color: '#22c55e', tier: 1, stats: { agility: 6, natureRes: 8 }, elemBonus: { type: 'nature', min: 5, max: 13 } },
  { id: 'gem_sapphire', name: 'Glacier Meridian Bead', color: '#38bdf8', tier: 1, stats: { spirit: 7, frostRes: 9 }, elemBonus: { type: 'frost', min: 6, max: 14 } },
  { id: 'gem_amber',    name: 'Ozark Thunder Amber',   color: '#fbbf24', tier: 2, stats: { agility: 5, luck: 5, lightningRes: 8 }, critPct: 0.04, elemBonus: { type: 'lightning', min: 8, max: 18 } },
  { id: 'gem_amethyst', name: 'Blood-Quartz Relic',    color: '#c084fc', tier: 2, stats: { grit: 8, spirit: 4 }, lifestealPct: 0.03 },
  { id: 'gem_star',     name: 'Star-Quartz Dao Pearl', color: '#f5d27a', tier: 3, stats: { might: 6, agility: 6, grit: 6, spirit: 6, luck: 6 } }
];

export const ITEM_SETS: Record<string, { name: string; twoPc: Partial<StatBlock>; fourPc: Partial<StatBlock>; twoText: string; fourText: string }> = {
  appalachian_iron: {
    name: 'Appalachian Iron-Bark',
    twoPc: { grit: 18, might: 12 },
    fourPc: { grit: 45, might: 35, natureRes: 25, fireRes: 25 },
    twoText: '+18 Grit, +12 Might',
    fourText: '+45 Grit, +35 Might, +25 Fire/Nature Res'
  },
  boone_stalker: {
    name: 'Boone Trail-Stalker',
    twoPc: { agility: 18, luck: 10 },
    fourPc: { agility: 48, might: 20, luck: 24 },
    twoText: '+18 Agility, +10 Luck',
    fourText: '+48 Agility, +20 Might, +24 Luck'
  },
  cloud_ridge: {
    name: 'Cloud-Ridge Meridian',
    twoPc: { agility: 15, spirit: 15 },
    fourPc: { agility: 38, spirit: 42, frostRes: 30 },
    twoText: '+15 Agility, +15 Spirit',
    fourText: '+38 Agility, +42 Spirit, +30 Frost Res'
  },
  hearth_coil: {
    name: 'Copper-Coil Homestead',
    twoPc: { spirit: 20, grit: 12 },
    fourPc: { spirit: 50, grit: 30, lightningRes: 35 },
    twoText: '+20 Spirit, +12 Grit',
    fourText: '+50 Spirit, +30 Grit, +35 Lightning Res'
  }
};

interface NamedRelic {
  id: string;
  name: string;
  slot: EquipSlot;
  subType: string;
  handed?: 'One-Hand' | 'Two-Hand';
  speed?: number;
  rarity: Rarity;
  elemType: ElementType;
  setId?: string;
  proc: ItemProc;
  flavor: string;
  iconKey: string;
  classRestrict?: ClassId[];
}

const NAMED_RELICS: NamedRelic[] = [
  {
    id: 'relic_storm_cleaver',
    name: 'Appalachian Storm-Cleaver',
    slot: 'mainHand',
    subType: 'Felling Axe',
    handed: 'One-Hand',
    speed: 1.9,
    rarity: 'legendary',
    elemType: 'lightning',
    setId: 'appalachian_iron',
    proc: { kind: 'chain_lightning', chance: 0.28, targets: 5, description: 'Chance on Hit: Strikes your enemy with ridge-line lightning, dealing 165% weapon damage and jumping to up to 5 nearby enemies.' },
    flavor: '"Carved from lightning-split white oak and blue creek iron."',
    iconKey: 'axe_legend'
  },
  {
    id: 'relic_sky_splitter',
    name: "Logger's Sky-Splitter Maul",
    slot: 'mainHand',
    subType: 'Timber Maul',
    handed: 'Two-Hand',
    speed: 2.35,
    rarity: 'mythic',
    elemType: 'nature',
    setId: 'appalachian_iron',
    proc: { kind: 'wildfire_burst', chance: 0.3, targets: 4, description: 'Chance on Hit: Unleashes a towering timber shockwave blasting nearby beasts for 200% nature damage.' },
    flavor: '"One swing toppled the great spirit pine of Katahdin."',
    iconKey: 'axe_mythic'
  },
  {
    id: 'relic_whisper_bow',
    name: "Frontier's Whispering Longbow",
    slot: 'mainHand',
    subType: 'Recurve Bow',
    handed: 'Two-Hand',
    speed: 1.45,
    rarity: 'legendary',
    elemType: 'nature',
    setId: 'boone_stalker',
    proc: { kind: 'gale_haste', chance: 0.25, description: 'Chance on Hit: Draws calm mountain wind into your lungs, boosting attack pace and crit.' },
    flavor: '"Silent as snow on spruce needles."',
    iconKey: 'bow_legend'
  },
  {
    id: 'relic_cloud_staff',
    name: 'Cloud-Strider Trekking Staff',
    slot: 'mainHand',
    subType: 'Trekking Staff',
    handed: 'Two-Hand',
    speed: 1.65,
    rarity: 'legendary',
    elemType: 'frost',
    setId: 'cloud_ridge',
    proc: { kind: 'frost_nova', chance: 0.26, targets: 4, description: 'Chance on Hit: Emits a biting summit frost pulse dealing 145% frost damage around the target.' },
    flavor: '"Balanced along forty summits above the treeline."',
    iconKey: 'staff_legend'
  },
  {
    id: 'relic_tesla_lantern',
    name: "Homesteader's Brass Arc Lantern",
    slot: 'offHand',
    subType: 'Spirit Lantern',
    rarity: 'legendary',
    elemType: 'lightning',
    setId: 'hearth_coil',
    proc: { kind: 'chain_lightning', chance: 0.22, targets: 4, description: 'Chance on Hit: Coiled copper discharges crackling arcs jumping up to 4 targets.' },
    flavor: '"Keeps the cabin lit even when the blizzard downs the poles."',
    iconKey: 'lantern_legend'
  },
  {
    id: 'relic_hearth_shield',
    name: 'Cedar-Bound Dao Buckler',
    slot: 'offHand',
    subType: 'Buckler',
    rarity: 'epic',
    elemType: 'nature',
    setId: 'appalachian_iron',
    proc: { kind: 'qi_shield', chance: 0.2, description: 'Chance on Hit: Wraps your meridian frame in bark Qi, restoring 8% max HP.' },
    flavor: '"Smells of campfire smoke and old-growth cedar."',
    iconKey: 'shield'
  },
  {
    id: 'relic_ozark_pendant',
    name: 'Jade-Carved Grizzly Fang',
    slot: 'amulet',
    subType: 'Talisman',
    rarity: 'legendary',
    elemType: 'qi',
    proc: { kind: 'lifesteal_aura', chance: 0.35, description: 'Equip: Converts 6% of strike damage into vital meridian Qi & HP.' },
    flavor: '"Found deep inside an Ozark limestone cavern."',
    iconKey: 'amulet'
  },
  {
    id: 'relic_yellowstone_band',
    name: 'Caldera Ember Signet',
    slot: 'ring1',
    subType: 'Band',
    rarity: 'epic',
    elemType: 'fire',
    setId: 'hearth_coil',
    proc: { kind: 'wildfire_burst', chance: 0.22, targets: 3, description: 'Chance on Hit: Scorches nearby enemies with geothermal flame for 120% fire damage.' },
    flavor: '"Still faintly warm from the basin vents."',
    iconKey: 'ring'
  },
  {
    id: 'relic_denali_crown',
    name: 'Aurora Coonskin Greathelm',
    slot: 'head',
    subType: 'Trail Cap',
    rarity: 'mythic',
    elemType: 'frost',
    setId: 'cloud_ridge',
    proc: { kind: 'frost_nova', chance: 0.28, targets: 5, description: 'Chance on Hit: Calls aurora chill that erupts across up to 5 foes.' },
    flavor: '"Stitched beneath northern lights on the highest ridge."',
    iconKey: 'helm'
  },
  {
    id: 'relic_iron_flannel',
    name: 'Red-Cedar Battle Flannel',
    slot: 'chest',
    subType: 'Heavy Coat',
    rarity: 'legendary',
    elemType: 'nature',
    setId: 'appalachian_iron',
    proc: { kind: 'qi_shield', chance: 0.24, description: 'Chance on Hit: Hardens fibers with Dao grit, recovering 9% max HP.' },
    flavor: '"Warm down to forty below and stops a grizzly claw."',
    iconKey: 'chest'
  },
  {
    id: 'relic_prairie_boots',
    name: 'Thunderbird Stride Boots',
    slot: 'feet',
    subType: 'Trail Boots',
    rarity: 'epic',
    elemType: 'lightning',
    setId: 'boone_stalker',
    proc: { kind: 'gale_haste', chance: 0.22, description: 'Chance on Hit: Ignites static dust under your heels for swift repositioning.' },
    flavor: '"Resoled twice across the Great Plains."',
    iconKey: 'boots'
  },
  {
    id: 'relic_cascadia_cloak',
    name: 'Redwood-Bark Pauldrons',
    slot: 'shoulders',
    subType: 'Mantle',
    rarity: 'legendary',
    elemType: 'nature',
    setId: 'appalachian_iron',
    proc: { kind: 'qi_shield', chance: 0.2, description: 'Chance on Hit: Fortifies your shoulders with living bark Qi.' },
    flavor: '"Shed harmlessly by a thousand-year coastal giant."',
    iconKey: 'shoulders'
  }
];

const PREFIXES = ['Appalachian', 'Iron-Bark', 'Thunder-Struck', 'Frost-Woven', 'Jade-Infused', 'Cedar-Forged', 'Sierra', 'Ozark', 'Timberline', 'Spirit-Bound'];
const SUFFIXES = ['of the Grizzly', 'of the Meridian', 'of the Frontier', 'of Endless Qi', 'of the Pines', 'of the Hawk', 'of the Hearth', 'of Thunder', 'of the Wolf', 'of Resilience'];

const SLOT_BASES: Record<EquipSlot, { names: string[]; iconKey: string }> = {
  mainHand: { names: ['Felling Axe', 'Recurve Bow', 'Trekking Staff', 'Bushcraft Hatchet', 'Broadaxe', 'Timber Maul'], iconKey: 'axe' },
  offHand:  { names: ['Cedar Buckler', 'Leather Quiver', 'Brass Lantern', 'Jade Talisman'], iconKey: 'shield' },
  head:     { names: ['Wool Watch Cap', 'Raccoon Cap', 'Ranger Hood', 'Timberline Helm'], iconKey: 'helm' },
  shoulders:{ names: ['Hide Pauldrons', 'Pine Mantle', 'Waxed Epaulets', 'Fur Shoulderguards'], iconKey: 'shoulders' },
  chest:    { names: ['Lumberjack Flannel', 'Canvas Field Coat', 'Deerskin Jerkin', 'Iron-Bark Vest'], iconKey: 'chest' },
  hands:    { names: ['Roper Gloves', 'Elk-Hide Gauntlets', 'Insulated Mitts', 'Archer Bracers'], iconKey: 'gloves' },
  waist:    { names: ['Saddle Leather Belt', 'Tool Rig Cincture', 'Woven Qi Sash', 'Iron-Buckle Belt'], iconKey: 'belt' },
  legs:     { names: ['Canvas Trail Pants', 'Reinforced Chaps', 'Timber Leggings', 'Fleece Greaves'], iconKey: 'legs' },
  feet:     { names: ['Logger Boots', 'Moc-Toe Hikers', 'Crampon Boots', 'Cloud-Step Striders'], iconKey: 'boots' },
  amulet:   { names: ['Compass Pendant', 'Elk-Tooth Charm', 'Jade Disk Amulet', 'Amber Drop'], iconKey: 'amulet' },
  ring1:    { names: ['Copper Band', 'Iron-Knot Ring', 'Pine-Jade Signet', 'Quartz Loop'], iconKey: 'ring' },
  ring2:    { names: ['Brass Band', 'Silver Creek Ring', 'Spirit-Amber Loop', 'Star-Iron Signet'], iconKey: 'ring' }
};

let seqCounter = 1;
function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${(seqCounter++).toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollRarity(magicFindPct = 0, minRarity?: Rarity): Rarity {
  const order: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const minIdx = minRarity ? order.indexOf(minRarity) : 0;
  const mfMult = 1 + magicFindPct / 100;
  const weighted = order.slice(minIdx).map((r) => ({
    r,
    w: RARITY_META[r].dropWeight * (r === 'common' ? 1 : Math.pow(mfMult, order.indexOf(r) * 0.45))
  }));
  const total = weighted.reduce((s, x) => s + x.w, 0);
  let roll = Math.random() * total;
  for (const x of weighted) {
    roll -= x.w;
    if (roll <= 0) return x.r;
  }
  return order[minIdx];
}

export function generateGearItem(
  level: number,
  options: { slot?: EquipSlot; rarity?: Rarity; classId?: ClassId; magicFind?: number; forceRelic?: boolean } = {}
): GearItem {
  const lvl = Math.max(1, Math.round(level));
  const rarity = options.rarity || rollRarity(options.magicFind || 0);
  const itemLevel = Math.max(1, lvl + Math.floor(Math.random() * 5));

  // Chance to roll a handcrafted named Legendary/Mythic relic
  if (options.forceRelic || ((rarity === 'legendary' || rarity === 'mythic') && Math.random() < 0.72)) {
    const pool = NAMED_RELICS.filter((r) => (!options.slot || r.slot === options.slot));
    const relic = pick(pool.length > 0 ? pool : NAMED_RELICS);
    return buildGearFromSpec({
      name: relic.name,
      slot: relic.slot,
      subType: relic.subType,
      handed: relic.handed,
      speed: relic.speed,
      rarity: options.rarity || relic.rarity,
      itemLevel: itemLevel + 6,
      requiredLevel: Math.max(1, lvl),
      elemType: relic.elemType,
      setId: relic.setId,
      proc: relic.proc,
      flavor: relic.flavor,
      iconKey: relic.iconKey,
      classRestrict: relic.classRestrict
    });
  }

  const slot: EquipSlot = options.slot || pick(EQUIP_SLOTS).slot;
  const base = SLOT_BASES[slot];
  let subType = pick(base.names);
  let iconKey = base.iconKey;
  let handed: 'One-Hand' | 'Two-Hand' | undefined;
  let speed: number | undefined;

  if (slot === 'mainHand') {
    if (options.classId === 'hunter') {
      subType = Math.random() < 0.75 ? 'Recurve Bow' : 'Hunting Carbine';
      iconKey = 'bow';
      handed = 'Two-Hand';
      speed = 1.45;
    } else if (options.classId === 'hiker') {
      subType = Math.random() < 0.7 ? 'Trekking Staff' : 'Ice Axe';
      iconKey = 'staff';
      handed = 'Two-Hand';
      speed = 1.65;
    } else if (options.classId === 'offgrid') {
      subType = Math.random() < 0.7 ? 'Copper-Coil Hatchet' : 'Bushcraft Wrench';
      iconKey = 'axe';
      handed = 'One-Hand';
      speed = 1.75;
    } else {
      const twoHand = Math.random() < 0.35;
      subType = twoHand ? 'Timber Maul' : 'Felling Axe';
      iconKey = 'axe';
      handed = twoHand ? 'Two-Hand' : 'One-Hand';
      speed = twoHand ? 2.25 : 1.9;
    }
  }

  const prefix = rarity === 'common' ? 'Sturdy' : pick(PREFIXES);
  const suffix = rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic' ? ` ${pick(SUFFIXES)}` : '';
  const name = `${prefix} ${subType}${suffix}`;
  const elemType: ElementType = pick(['nature', 'fire', 'frost', 'lightning', 'qi']);
  const setId = (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') && Math.random() < 0.45
    ? pick(Object.keys(ITEM_SETS))
    : undefined;

  return buildGearFromSpec({
    name,
    slot,
    subType,
    handed,
    speed,
    rarity,
    itemLevel,
    requiredLevel: Math.max(1, lvl - 1),
    elemType,
    setId,
    iconKey
  });
}

function buildGearFromSpec(spec: {
  name: string;
  slot: EquipSlot;
  subType: string;
  handed?: 'One-Hand' | 'Two-Hand';
  speed?: number;
  rarity: Rarity;
  itemLevel: number;
  requiredLevel: number;
  elemType: ElementType;
  setId?: string;
  proc?: ItemProc;
  flavor?: string;
  iconKey: string;
  classRestrict?: ClassId[];
}): GearItem {
  const meta = RARITY_META[spec.rarity];
  const scale = (1 + spec.itemLevel * 0.14) * meta.statMult;

  const stats: Partial<StatBlock> = {};
  const statKeys: (keyof StatBlock)[] = ['might', 'agility', 'grit', 'spirit', 'luck', 'fireRes', 'natureRes', 'frostRes', 'lightningRes'];
  const pickedKeys: (keyof StatBlock)[] = [];
  for (let i = 0; i < meta.affixes; i++) {
    const k = pick(statKeys);
    if (!pickedKeys.includes(k)) pickedKeys.push(k);
    const add = Math.max(1, Math.round((k.endsWith('Res') ? 2.6 : 1.9) * scale * (0.8 + Math.random() * 0.4)));
    stats[k] = (stats[k] || 0) + add;
  }

  let minDmg: number | undefined;
  let maxDmg: number | undefined;
  let elemMin: number | undefined;
  let elemMax: number | undefined;
  let armor: number | undefined;

  if (spec.slot === 'mainHand') {
    const twoHMult = spec.handed === 'Two-Hand' ? 1.28 : 1.0;
    minDmg = Math.max(4, Math.round(7.5 * scale * twoHMult));
    maxDmg = Math.max(minDmg + 4, Math.round(16 * scale * twoHMult));
    if (spec.rarity !== 'common') {
      elemMin = Math.max(2, Math.round(3.2 * scale));
      elemMax = Math.max(elemMin + 3, Math.round(6.8 * scale));
    }
  } else if (spec.slot !== 'amulet' && spec.slot !== 'ring1' && spec.slot !== 'ring2') {
    const slotArmorMult = spec.slot === 'chest' ? 2.2 : spec.slot === 'offHand' ? 1.8 : 1.1;
    armor = Math.max(5, Math.round(8 * scale * slotArmorMult));
  }

  const maxDura = 70 + meta.affixes * 15;
  return {
    id: uid('gear'),
    name: spec.name,
    category: 'gear',
    slot: spec.slot,
    subType: spec.subType,
    classRestrict: spec.classRestrict,
    rarity: spec.rarity,
    itemLevel: spec.itemLevel,
    requiredLevel: spec.requiredLevel,
    handed: spec.handed,
    speed: spec.speed,
    minDmg,
    maxDmg,
    elemType: spec.slot === 'mainHand' && spec.rarity !== 'common' ? spec.elemType : undefined,
    elemMin,
    elemMax,
    armor,
    stats,
    durability: maxDura,
    maxDurability: maxDura,
    socketsMax: spec.slot === 'ring1' || spec.slot === 'ring2' || spec.slot === 'amulet' ? Math.min(1, meta.sockets) : meta.sockets,
    sockets: [],
    enhanceLevel: 0,
    setId: spec.setId,
    bindType: spec.rarity === 'legendary' || spec.rarity === 'mythic' ? 'Bind on Pickup' : 'Bind on Equip',
    proc: spec.proc,
    flavor: spec.flavor,
    sellValue: Math.max(10, Math.round(16 * scale)),
    iconKey: spec.iconKey,
    isNew: true
  };
}

export function createTreasureChest(level: number, rarity: Rarity): BagChest {
  const label = RARITY_META[rarity].label;
  return {
    id: uid('chest'),
    name: `${label} Frontier Supply Chest`,
    category: 'chest',
    rarity,
    itemLevel: Math.max(1, Math.round(level)),
    description: `Contains 1–2 guaranteed ${label}+ pieces of gear, Spirit Jade, and a chance for a Spirit Stone!`,
    sellValue: Math.round(45 * RARITY_META[rarity].statMult),
    iconKey: 'chest_box',
    isNew: true
  };
}

export function createGemBagItem(gemIndex?: number): BagGem {
  const gem = gemIndex !== undefined ? SPIRIT_STONES[gemIndex % SPIRIT_STONES.length] : pick(SPIRIT_STONES);
  const rarity: Rarity = gem.tier >= 3 ? 'legendary' : gem.tier === 2 ? 'rare' : 'uncommon';
  return {
    id: uid('gem'),
    category: 'gem',
    rarity,
    gem,
    count: 1,
    sellValue: gem.tier * 60,
    iconKey: `gem_${gem.id}`,
    isNew: true
  };
}

export function getGearDps(item: GearItem): number {
  if (item.slot !== 'mainHand' || !item.minDmg || !item.maxDmg) return 0;
  const enhMult = 1 + item.enhanceLevel * 0.1;
  const physAvg = ((item.minDmg + item.maxDmg) / 2) * enhMult;
  const elemAvg = ((item.elemMin || 0) + (item.elemMax || 0)) / 2;
  const socketElem = item.sockets.reduce((s, g) => s + (g.elemBonus ? (g.elemBonus.min + g.elemBonus.max) / 2 : 0), 0);
  const spd = item.speed || 1.8;
  return Number(((physAvg + elemAvg + socketElem) / spd).toFixed(1));
}

export function getGearEffectiveStats(item: GearItem): Partial<StatBlock> {
  const enhMult = 1 + item.enhanceLevel * 0.08;
  const out: Partial<StatBlock> = {};
  for (const [k, v] of Object.entries(item.stats)) {
    const key = k as keyof StatBlock;
    out[key] = (out[key] || 0) + Math.round((v || 0) * enhMult);
  }
  for (const gem of item.sockets) {
    for (const [k, v] of Object.entries(gem.stats)) {
      const key = k as keyof StatBlock;
      out[key] = (out[key] || 0) + (v || 0);
    }
  }
  return out;
}

export function getGearPowerScore(item: GearItem): number {
  const st = getGearEffectiveStats(item);
  const dps = getGearDps(item);
  return Math.round(
    dps * 4.5 +
    (item.armor || 0) * (1 + item.enhanceLevel * 0.09) * 1.1 +
    ((st.might || 0) + (st.agility || 0) + (st.grit || 0) + (st.spirit || 0) + (st.luck || 0)) * 5.2 +
    (item.proc ? 140 : 0)
  );
}

export function computeDerivedStats(save: CharacterSave): DerivedStats {
  const cls = CLASSES[save.classId] || CLASSES.woodsman;
  const stage = getCultivationStage(save.realmIndex);

  const totalStats: StatBlock = {
    might: save.baseStats.might || 10,
    agility: save.baseStats.agility || 10,
    grit: save.baseStats.grit || 10,
    spirit: save.baseStats.spirit || 10,
    luck: save.baseStats.luck || 10,
    fireRes: 0,
    natureRes: 0,
    frostRes: 0,
    lightningRes: 0
  };

  let armor = 20 + save.level * 5;
  let socketCrit = 0;
  let socketElemMin = 0;
  let socketElemMax = 0;
  const setCounts: Record<string, number> = {};
  const procs: ItemProc[] = [];

  for (const item of Object.values(save.equipped)) {
    if (!item) continue;
    const enhMult = 1 + item.enhanceLevel * 0.08;
    const st = getGearEffectiveStats(item);
    for (const [k, v] of Object.entries(st)) {
      const key = k as keyof StatBlock;
      totalStats[key] = (totalStats[key] || 0) + (v || 0);
    }
    armor += Math.round((item.armor || 0) * enhMult);
    if (item.setId) setCounts[item.setId] = (setCounts[item.setId] || 0) + 1;
    if (item.proc) procs.push(item.proc);
    for (const g of item.sockets) {
      socketCrit += g.critPct || 0;
      if (g.elemBonus) {
        socketElemMin += g.elemBonus.min;
        socketElemMax += g.elemBonus.max;
      }
    }
  }

  const activeSetBonuses: DerivedStats['activeSetBonuses'] = [];
  for (const [setId, count] of Object.entries(setCounts)) {
    const def = ITEM_SETS[setId];
    if (!def || count < 2) continue;
    for (const [k, v] of Object.entries(def.twoPc)) {
      const key = k as keyof StatBlock;
      totalStats[key] = (totalStats[key] || 0) + (v || 0);
    }
    let bonusText = def.twoText;
    if (count >= 4) {
      for (const [k, v] of Object.entries(def.fourPc)) {
        const key = k as keyof StatBlock;
        totalStats[key] = (totalStats[key] || 0) + (v || 0);
      }
      bonusText = `${def.twoText} • ${def.fourText}`;
    }
    activeSetBonuses.push({ setId, name: def.name, count, bonusText });
  }

  // Apply Dao cultivation realm multiplier
  totalStats.might = Math.round(totalStats.might * stage.statMult);
  totalStats.agility = Math.round(totalStats.agility * stage.statMult);
  totalStats.grit = Math.round(totalStats.grit * stage.statMult);
  totalStats.spirit = Math.round(totalStats.spirit * stage.statMult);
  totalStats.luck = Math.round(totalStats.luck * stage.statMult);

  const wpn = save.equipped.mainHand;
  const wpnEnh = wpn ? 1 + wpn.enhanceLevel * 0.1 : 1;
  const primaryVal = totalStats[cls.primaryStat];
  const minDmg = Math.round(((wpn?.minDmg || 10) * wpnEnh + primaryVal * 1.45 + save.level * 2.5) * stage.statMult * 0.72);
  const maxDmg = Math.max(minDmg + 4, Math.round(((wpn?.maxDmg || 18) * wpnEnh + primaryVal * 2.05 + save.level * 3.8) * stage.statMult * 0.72));
  const elemDmgMin = Math.round((wpn?.elemMin || 0) + socketElemMin);
  const elemDmgMax = Math.round((wpn?.elemMax || 0) + socketElemMax);
  const weaponSpeed = wpn?.speed || 1.75;
  const dps = Number((((minDmg + maxDmg) / 2 + (elemDmgMin + elemDmgMax) / 2) / weaponSpeed).toFixed(1));

  const maxHp = Math.round((160 + totalStats.grit * 14 + totalStats.might * 3 + save.level * 22) * (1 + save.realmIndex * 0.08));
  const maxQi = Math.round(100 + totalStats.spirit * 7 + save.level * 8);
  const hpRegen = Number((2.5 + totalStats.grit * 0.12).toFixed(1));
  const qiRegen = Number((6.0 + totalStats.spirit * 0.25).toFixed(1));

  const damageReduction = Math.min(0.75, cls.drBonus + armor / (armor + 260 + save.level * 18));
  const critChance = Math.min(0.82, cls.critBonus + socketCrit + totalStats.agility * 0.0028 + totalStats.luck * 0.0022);
  const critMult = 1.65 + totalStats.luck * 0.008;
  const magicFind = Math.round(totalStats.luck * 2.2);

  const combatPower = Math.round(
    dps * 8.5 +
    maxHp * 0.65 +
    maxQi * 0.35 +
    armor * 1.4 +
    (procs.length * 180) +
    save.realmIndex * 220
  );

  return {
    totalStats,
    maxHp,
    maxQi,
    hpRegen,
    qiRegen,
    minDmg,
    maxDmg,
    elemDmgMin,
    elemDmgMax,
    elemType: wpn?.elemType || 'physical',
    weaponSpeed,
    dps,
    armor,
    damageReduction,
    critChance,
    critMult,
    magicFind,
    combatPower,
    activeSetBonuses,
    procs
  };
}

export function createStarterSave(charName: string, classId: ClassId): CharacterSave {
  const cls = CLASSES[classId] || CLASSES.woodsman;
  const starterWpn = generateGearItem(1, { slot: 'mainHand', rarity: 'uncommon', classId });
  const starterCoat = generateGearItem(1, { slot: 'chest', rarity: 'common', classId });
  const starterBoots = generateGearItem(1, { slot: 'feet', rarity: 'common', classId });

  const starterChest: BagChest = createTreasureChest(2, 'rare');
  starterChest.name = 'Small Frontier Supply Chest';
  starterChest.description = 'Your very first treasure chest! Open it in Bag (B) for guaranteed Rare+ gear and Spirit Jade.';

  const save: CharacterSave = {
    version: 1,
    charName: charName.trim() || 'Trailblazer',
    classId,
    level: 1,
    xp: 0,
    xpToNext: 120,
    qi: 40,
    realmIndex: 0,
    statPoints: 5,
    skillPoints: 1,
    skillRanks: Object.fromEntries(cls.skills.map(s => [s.id, 1])),
    baseStats: { ...cls.baseStats },
    gold: 250,
    jade: 40,
    enhancementPoints: 50,
    combatPower: 100,
    zoneId: 'appalachian_hollow',
    equipped: {
      mainHand: starterWpn,
      chest: starterCoat,
      feet: starterBoots
    },
    bag: [
      starterChest,
      createGemBagItem(1),
      generateGearItem(1, { slot: 'head', rarity: 'uncommon', classId })
    ],
    consumables: {
      jerky: 10,
      spiritDew: 8,
      salve: 4,
      steakBuff: 1,
      ginsengTea: 1
    },
    materials: {
      timber: 6,
      ironOre: 3,
      ginseng: 3,
      spiritHerb: 2,
      pelt: 2,
      starShard: 0
    },
    quests: {},
    discoveredBosses: [],
    pvpWins: 0,
    pvpLosses: 0,
    pvpRating: 1000,
    settings: {
      sfx: true,
      autoLoot: true,
      touchControls: 'auto'
    },
    appearance: {
      hatColor: cls.hatColor,
      coatColor: cls.coatColor,
      weaponRarity: starterWpn.rarity
    }
  };
  save.combatPower = computeDerivedStats(save).combatPower;
  return save;
}

export function isGearItem(item: BagItem): item is GearItem {
  return item.category === 'gear';
}

export function isChestItem(item: BagItem): item is BagChest {
  return item.category === 'chest';
}

export function isGemItem(item: BagItem): item is BagGem {
  return item.category === 'gem';
}
