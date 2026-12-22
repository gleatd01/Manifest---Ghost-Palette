import {
  BagItem,
  CharacterSave,
  DerivedStats,
  HudLiveState,
  PlayerInspect,
  Rarity,
  RemotePlayer,
  SharedBossState,
  SkillDef,
  ZoneDef
} from '../types/game';
import { CLASSES } from '../data/classes';
import { computeDerivedStats, createGemBagItem, createTreasureChest, generateGearItem, RARITY_META, rollRarity } from '../data/items';
import { getZone } from '../data/zones';
import { sfx } from './sfx';
import {
  RenderCrate,
  RenderDrop,
  RenderDuelRival,
  RenderFloatText,
  RenderLightning,
  RenderMob,
  RenderParticle,
  RenderProjectile,
  RenderSlash,
  RenderTurret,
  renderWoodsmanScene
} from './renderer';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudLiveState) => void;
  onSaveMutated: (nextSave: CharacterSave, immediate?: boolean) => void;
  onLootDropAnnounce: (itemName: string, rarity: Rarity, zoneId: string) => void;
  onBossDamageEmit: (zoneId: string, damage: number, isCrit: boolean) => void;
  onPlayerStateEmit: (payload: {
    x: number; y: number; vx: number; vy: number; facing: 1 | -1; anim: string;
    hp: number; maxHp: number; level: number; realmIndex: number; combatPower: number;
    appearance?: { hatColor?: string; coatColor?: string; weaponRarity?: Rarity };
  }) => void;
  onPlayerSkillEmit: (skillId: string, x: number, y: number, facing: 1 | -1, color: string) => void;
  onZoneChanged: (zoneId: string, x: number, y: number) => void;
  onDuelComplete: (opponent: PlayerInspect, won: boolean) => void;
  onToast: (msg: string, tone?: 'info' | 'good' | 'warn' | 'epic') => void;
  onQuestEvent: (kind: 'kill_mob' | 'kill_boss' | 'harvest', zoneId: string, amount?: number) => void;
}

const GRAVITY = 1380;
const JUMP_VY = -590;

export class WoodsmanEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private save: CharacterSave;
  private derived: DerivedStats;
  private zone: ZoneDef;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private stateEmitAccum = 0;
  private hudEmitAccum = 0;
  private respawnAccum = 0;

  private keys = new Set<string>();
  private touchMove = 0; // -1..1
  private touchClimb = 0; // -1 up, 1 down
  private touchAttack = false;
  private touchOverlayActive = false;

  // Player physics
  private px = 220;
  private py = 590;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private grounded = true;
  private coyote = 0;
  private jumpsLeft = 2;
  private dropThroughTimer = 0;
  private climbing = false;
  private hp = 200;
  private qi = 100;
  private hurtTimer = 0;
  private swingTimer = 0;
  private invulnTimer = 0;
  private camX = 0;
  private camY = 0;
  private shake = 0;

  // Combat & buffs
  private cooldowns: Record<string, number> = {};
  private activeBuffs: { id: string; label: string; remaining: number; color: string; armorPct?: number; critPct?: number; qiRegenMult?: number }[] = [];
  private comboCount = 0;
  private comboDamage = 0;
  private comboTimer = 0;

  // World entities
  private mobs: RenderMob[] = [];
  private crates: RenderCrate[] = [];
  private drops: RenderDrop[] = [];
  private projectiles: RenderProjectile[] = [];
  private turrets: RenderTurret[] = [];
  private lightnings: RenderLightning[] = [];
  private slashes: RenderSlash[] = [];
  private floatTexts: RenderFloatText[] = [];
  private particles: RenderParticle[] = [];
  private harvestCooldowns: Record<string, number> = {};
  private remotes = new Map<string, RemotePlayer>();
  private onlineCount = 1;
  private sharedBoss: SharedBossState | null = null;

  // Active PvP Duel state
  private duelRival: RenderDuelRival | null = null;
  private duelTargetInfo: PlayerInspect | null = null;
  private duelAttackCd = 0;

  private cssW = 1024;
  private cssH = 640;
  private resizeObs: ResizeObserver | null = null;
  private modalPaused = false;
  private mobSeq = 1;
  private dropSeq = 1;

  constructor(canvas: HTMLCanvasElement, initialSave: CharacterSave, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = initialSave;
    this.callbacks = callbacks;
    this.derived = computeDerivedStats(initialSave);
    this.zone = getZone(initialSave.zoneId);
    this.hp = this.derived.maxHp;
    this.qi = this.derived.maxQi;
    sfx.enabled = initialSave.settings.sfx;

    this.resize();
    this.loadZone(initialSave.zoneId, false);
    this.attachEvents();
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public setModalPaused(paused: boolean) {
    this.modalPaused = paused;
    if (paused) {
      this.keys.clear();
      this.touchMove = 0;
      this.touchClimb = 0;
      this.touchAttack = false;
    }
  }

  public updateSave(nextSave: CharacterSave) {
    const oldMaxHp = this.derived.maxHp;
    this.save = nextSave;
    this.derived = computeDerivedStats(nextSave);
    sfx.enabled = nextSave.settings.sfx;
    if (this.derived.maxHp > oldMaxHp) {
      this.hp += this.derived.maxHp - oldMaxHp;
    }
    this.hp = Math.min(this.hp, this.derived.maxHp);
    this.qi = Math.min(this.qi, this.derived.maxQi);
  }

  public setRemotes(players: RemotePlayer[]) {
    this.remotes.clear();
    for (const p of players) this.remotes.set(p.socketId, { ...p });
    this.onlineCount = this.remotes.size + 1;
  }

  public upsertRemote(player: RemotePlayer) {
    this.remotes.set(player.socketId, { ...player });
    this.onlineCount = this.remotes.size + 1;
  }

  public updateRemoteMoved(payload: Partial<RemotePlayer> & { socketId: string }) {
    const existing = this.remotes.get(payload.socketId);
    if (!existing) return;
    Object.assign(existing, payload);
  }

  public removeRemote(socketId: string) {
    this.remotes.delete(socketId);
    this.onlineCount = this.remotes.size + 1;
  }

  public playRemoteSkill(skillId: string, x: number, y: number, facing: 1 | -1, color: string) {
    void skillId;
    this.slashes.push({ x: x + facing * 34, y: y - 28, facing, radius: 75, color, life: 0.22, maxLife: 0.22 });
  }

  public syncSharedBoss(state: SharedBossState | null) {
    this.sharedBoss = state;
    if (!state) return;
    const boss = this.mobs.find((m) => m.isBoss);
    if (state.alive) {
      if (boss) {
        boss.hp = Math.min(boss.maxHp, state.hp);
        boss.maxHp = state.maxHp;
      } else if (this.zone.boss) {
        this.spawnZoneBoss(state.hp);
      }
    } else if (boss) {
      this.mobs = this.mobs.filter((m) => !m.isBoss);
    }
  }

  public handleSharedBossDefeated(zoneId: string, name: string, grantCoopLoot: boolean) {
    if (zoneId !== this.zone.id) return;
    this.mobs = this.mobs.filter((m) => !m.isBoss);
    if (grantCoopLoot && this.zone.boss) {
      this.spawnBossRewards(this.px, this.py, this.zone.boss.xp, this.zone.boss.qi, this.zone.boss.gold, name);
    }
  }

  public startDuel(opponent: PlayerInspect) {
    this.duelTargetInfo = opponent;
    const rivalMaxHp = Math.max(400, Math.round(opponent.combatPower * 0.85));
    const spawnX = Math.min(this.zone.width - 140, Math.max(140, this.px + (this.facing === 1 ? 260 : -260)));
    this.duelRival = {
      name: opponent.charName,
      classId: opponent.classId,
      level: opponent.level,
      realmIndex: opponent.realmIndex,
      x: spawnX,
      y: this.py,
      facing: spawnX > this.px ? -1 : 1,
      hp: rivalMaxHp,
      maxHp: rivalMaxHp,
      hurtTimer: 0,
      swingTimer: 0,
      weaponRarity: opponent.equipped.mainHand?.rarity
    };
    this.duelAttackCd = 0.9;
    this.callbacks.onToast(`⚔ Duel started vs ${opponent.charName}! Win for +100 Enhancement Points!`, 'epic');
  }

  public loadZone(zoneId: string, notify = true) {
    const z = getZone(zoneId);
    this.zone = z;
    this.save = { ...this.save, zoneId: z.id };
    this.px = z.isSafeTown ? 800 : 180;
    this.py = z.groundY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.climbing = false;
    this.mobs = [];
    this.crates = [];
    this.drops = [];
    this.projectiles = [];
    this.turrets = [];
    this.lightnings = [];
    this.slashes = [];
    this.harvestCooldowns = {};
    this.sharedBoss = null;
    this.duelRival = null;
    this.duelTargetInfo = null;

    if (!z.isSafeTown) {
      this.populateZoneMobs();
      this.spawnZoneBoss();
    }
    this.populateCrates();

    if (notify) {
      this.callbacks.onSaveMutated(this.save, true);
      this.callbacks.onZoneChanged(z.id, this.px, this.py);
      this.callbacks.onToast(`Entered ${z.name}`, 'info');
    }
  }

  private populateCrates() {
    const spots = [280, 420, 580, 940, 1280, 1660];
    spots.forEach((sx, idx) => {
      if (sx > this.zone.width - 140) return;
      this.crates.push({
        id: `crate_${idx}`,
        x: sx,
        y: this.zone.groundY,
        hp: 40,
        maxHp: 40,
        kind: idx % 3 === 0 ? 'barrel' : idx % 3 === 1 ? 'crate' : 'pot'
      });
    });
  }

  private populateZoneMobs() {
    if (!this.zone.mobs.length) return;
    const platforms = this.zone.platforms;
    const targetTotal = 9;
    for (let i = 0; i < targetTotal; i++) {
      const arch = this.zone.mobs[i % this.zone.mobs.length];
      const plat = i < 4 ? platforms[0] : platforms[1 + (i % Math.max(1, platforms.length - 1))];
      const sx = plat.style === 'ground'
        ? 360 + ((i * 210) % Math.max(400, this.zone.width - 700))
        : plat.x + 60 + Math.random() * Math.max(40, plat.w - 120);
      this.mobs.push({
        id: `mob_${this.mobSeq++}`,
        x: sx,
        y: plat.y,
        vx: (Math.random() < 0.5 ? -1 : 1) * arch.speed * 0.55,
        hp: arch.hp,
        maxHp: arch.hp,
        name: arch.name,
        size: arch.size,
        bodyColor: arch.bodyColor,
        accentColor: arch.accentColor,
        style: arch.style,
        isBoss: false,
        facing: 1,
        hurtTimer: 0,
        telegraphTimer: 0,
        hitFlash: 0,
        seed: Math.random() * 10
      });
    }
  }

  private spawnZoneBoss(overrideHp?: number) {
    const b = this.zone.boss;
    if (!b) return;
    this.mobs.push({
      id: `boss_${this.zone.id}`,
      x: b.spawnX,
      y: b.spawnY,
      vx: -b.speed * 0.4,
      hp: overrideHp !== undefined ? overrideHp : b.hp,
      maxHp: b.hp,
      name: b.name,
      size: b.size,
      bodyColor: b.bodyColor,
      accentColor: b.accentColor,
      style: b.style,
      isBoss: true,
      facing: -1,
      hurtTimer: 0,
      telegraphTimer: 0,
      hitFlash: 0,
      seed: 0
    });
  }

  public triggerSkillSlot(slotIndex: number) {
    if (this.modalPaused) return;
    const cls = CLASSES[this.save.classId] || CLASSES.woodsman;
    const skill = cls.skills[slotIndex];
    if (!skill) return;
    this.useSkill(skill);
  }

  public triggerJump() {
    if (this.modalPaused) return;
    const dropDown = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchClimb > 0;
    if (dropDown && this.grounded && this.py < this.zone.groundY - 5) {
      this.dropThroughTimer = 0.24;
      this.grounded = false;
      this.py += 6;
      return;
    }
    if (this.climbing) {
      this.climbing = false;
      this.vy = JUMP_VY * 0.92;
      this.jumpsLeft = (CLASSES[this.save.classId]?.maxJumps || 2) - 1;
      sfx.jump();
      return;
    }
    if (this.grounded || this.coyote > 0 || this.jumpsLeft > 0) {
      const wasGround = this.grounded || this.coyote > 0;
      this.vy = JUMP_VY * (wasGround ? 1 : 0.92);
      this.grounded = false;
      this.coyote = 0;
      this.jumpsLeft = Math.max(0, (wasGround ? (CLASSES[this.save.classId]?.maxJumps || 2) : this.jumpsLeft) - 1);
      this.spawnBurst(this.px, this.py, '#e5e7eb', 5);
      sfx.jump();
    }
  }

  public triggerInteract() {
    if (this.modalPaused) return;
    // 1. Portal check
    for (const p of this.zone.portals) {
      if (Math.hypot(this.px - p.x, this.py - p.y) < 75) {
        this.loadZone(p.toZoneId, true);
        return;
      }
    }
    // 2. Manual loot pickup
    const nearDrop = this.drops.find((d) => Math.hypot(this.px - d.x, this.py - d.y) < 80);
    if (nearDrop) {
      this.collectDrop(nearDrop);
      return;
    }
    // 3. Harvest node
    for (const n of this.zone.nodes) {
      if ((this.harvestCooldowns[n.id] || 0) <= 0 && Math.hypot(this.px - n.x, this.py - n.y) < 72) {
        this.harvestCooldowns[n.id] = 18;
        const yieldMult = CLASSES[this.save.classId]?.harvestBonus || 1;
        const amt = Math.max(1, Math.round((1 + Math.floor(Math.random() * 2)) * yieldMult));
        const nextMats = { ...this.save.materials, [n.kind]: (this.save.materials[n.kind] || 0) + amt };
        this.save = { ...this.save, materials: nextMats, qi: this.save.qi + 12 };
        this.callbacks.onSaveMutated(this.save, false);
        this.callbacks.onQuestEvent('harvest', this.zone.id, 1);
        this.spawnText(n.x, n.y - 44, `+${amt} ${n.label}`, '#4ade80', 1.0);
        this.spawnBurst(n.x, n.y - 20, '#86efac', 8);
        sfx.coin();
        return;
      }
    }
  }

  public useConsumable(kind: 'jerky' | 'spiritDew' | 'salve' | 'steakBuff' | 'ginsengTea') {
    const count = this.save.consumables[kind] || 0;
    if (count <= 0) {
      this.callbacks.onToast('Out of that consumable! Craft more in Shop.', 'warn');
      return;
    }
    const nextCons = { ...this.save.consumables, [kind]: count - 1 };
    this.save = { ...this.save, consumables: nextCons };
    if (kind === 'jerky') {
      const heal = Math.round(this.derived.maxHp * 0.45);
      this.hp = Math.min(this.derived.maxHp, this.hp + heal);
      this.spawnText(this.px, this.py - 56, `+${heal} HP`, '#4ade80', 1.1);
    } else if (kind === 'spiritDew') {
      const restore = Math.round(this.derived.maxQi * 0.55);
      this.qi = Math.min(this.derived.maxQi, this.qi + restore);
      this.spawnText(this.px, this.py - 56, `+${restore} Qi`, '#38bdf8', 1.1);
    } else if (kind === 'salve') {
      this.hp = Math.min(this.derived.maxHp, this.hp + Math.round(this.derived.maxHp * 0.35));
      this.qi = Math.min(this.derived.maxQi, this.qi + Math.round(this.derived.maxQi * 0.35));
      this.addBuff('salve_regen', 'Herbal Salve', 10, '#34d399', { armorPct: 0.15 });
      this.spawnText(this.px, this.py - 56, 'Salve Active!', '#34d399', 1.0);
    } else if (kind === 'steakBuff') {
      this.addBuff('steak', 'Venison Steak (+20% Armor)', 60, '#fb923c', { armorPct: 0.2 });
      this.spawnText(this.px, this.py - 56, 'Well Fed!', '#fb923c', 1.05);
    } else if (kind === 'ginsengTea') {
      this.addBuff('tea', 'Ginseng Tea (+15% Crit)', 60, '#fbbf24', { critPct: 0.15, qiRegenMult: 1.35 });
      this.spawnText(this.px, this.py - 56, 'Meridian Tea!', '#fbbf24', 1.05);
    }
    sfx.potion();
    this.callbacks.onSaveMutated(this.save, false);
  }

  public setTouchMove(dir: number) {
    this.touchMove = Math.abs(dir) < 0.12 ? 0 : Math.max(-1, Math.min(1, dir));
  }
  public setTouchClimb(dir: number) { this.touchClimb = dir; }
  public setTouchAttack(active: boolean) {
    this.touchAttack = active;
    if (active && !this.modalPaused) {
      this.triggerSkillSlot(0);
    }
  }
  public setTouchOverlayActive(active: boolean) {
    this.touchOverlayActive = active;
  }

  private getViewScale(): number {
    if (this.cssW < 640) return Math.max(0.64, Math.min(0.88, this.cssW / 540));
    if (this.cssH < 520) return Math.max(0.7, Math.min(0.92, this.cssH / 480));
    return 1;
  }

  private addBuff(id: string, label: string, duration: number, color: string, extra: { armorPct?: number; critPct?: number; qiRegenMult?: number }) {
    const idx = this.activeBuffs.findIndex((b) => b.id === id);
    const buff = { id, label, remaining: duration, color, ...extra };
    if (idx >= 0) this.activeBuffs[idx] = buff;
    else this.activeBuffs.push(buff);
  }

  private useSkill(skill: SkillDef) {
    if ((this.cooldowns[skill.id] || 0) > 0) return;
    if (this.qi < skill.qiCost) {
      this.callbacks.onToast('Low Qi — drink Spirit Dew or wait a moment.', 'warn');
      return;
    }
    const rank = this.save.skillRanks[skill.id] || 1;
    const rankMult = 1 + (rank - 1) * 0.16;
    this.qi -= skill.qiCost;
    this.cooldowns[skill.id] = skill.cooldown;
    this.swingTimer = 0.18;
    this.callbacks.onPlayerSkillEmit(skill.id, this.px, this.py, this.facing, skill.color);

    const calcDmg = (mult: number) => {
      const base = this.derived.minDmg + Math.random() * (this.derived.maxDmg - this.derived.minDmg) + (this.derived.elemDmgMin + Math.random() * (this.derived.elemDmgMax - this.derived.elemDmgMin));
      const bonusCrit = this.activeBuffs.reduce((s, b) => s + (b.critPct || 0), 0);
      const isCrit = Math.random() < Math.min(0.92, this.derived.critChance + bonusCrit);
      return {
        amount: Math.max(1, Math.round(base * mult * rankMult * (isCrit ? this.derived.critMult : 1))),
        isCrit
      };
    };

    if (skill.kind === 'melee_cleave') {
      sfx.swing();
      this.slashes.push({ x: this.px + this.facing * 32, y: this.py - 28, facing: this.facing, radius: skill.range, color: skill.color, life: 0.22, maxLife: 0.22 });
      const hits = this.getTargetsInBox(this.px, this.py - 30, skill.range, 72, this.facing);
      for (const h of hits) {
        const d = calcDmg(skill.damageMult);
        this.applyDamageToTarget(h, d.amount, d.isCrit, skill.color, true);
      }
      this.damageCratesNear(this.px + this.facing * 45, this.py - 24, skill.range * 0.7);
    } else if (skill.kind === 'projectile') {
      sfx.arrow();
      this.projectiles.push({
        x: this.px + this.facing * 20,
        y: this.py - 32,
        vx: this.facing * 640,
        vy: 0,
        radius: 10,
        color: skill.color,
        shape: this.save.classId === 'hunter' ? 'arrow' : this.save.classId === 'woodsman' ? 'hatchet' : 'orb',
        angle: this.facing === 1 ? 0 : Math.PI
      });
      this.damageCratesNear(this.px + this.facing * 60, this.py - 24, 90);
    } else if (skill.kind === 'multi_shot') {
      sfx.arrow();
      [-110, 0, 110].forEach((vy) => {
        this.projectiles.push({
          x: this.px + this.facing * 20,
          y: this.py - 32,
          vx: this.facing * 620,
          vy,
          radius: 9,
          color: skill.color,
          shape: this.save.classId === 'hunter' ? 'arrow' : 'orb',
          angle: Math.atan2(vy, this.facing * 620)
        });
      });
    } else if (skill.kind === 'dash_strike') {
      sfx.swing();
      const startX = this.px;
      this.px = Math.max(40, Math.min(this.zone.width - 40, this.px + this.facing * skill.range));
      this.vx = this.facing * 240;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);
      this.spawnBurst(startX, this.py - 28, skill.color, 10);
      this.slashes.push({ x: this.px - this.facing * 20, y: this.py - 28, facing: this.facing, radius: 120, color: skill.color, life: 0.25, maxLife: 0.25 });
      const minX = Math.min(startX, this.px) - 35;
      const maxX = Math.max(startX, this.px) + 35;
      for (const m of [...this.mobs]) {
        if (m.x >= minX && m.x <= maxX && Math.abs(m.y - this.py) < 90) {
          const d = calcDmg(skill.damageMult);
          this.applyDamageToTarget({ kind: 'mob', mob: m }, d.amount, d.isCrit, skill.color, true);
        }
      }
      if (this.duelRival && this.duelRival.x >= minX && this.duelRival.x <= maxX && Math.abs(this.duelRival.y - this.py) < 90) {
        const d = calcDmg(skill.damageMult);
        this.applyDamageToTarget({ kind: 'duel' }, d.amount, d.isCrit, skill.color, true);
      }
    } else if (skill.kind === 'aoe_slam') {
      sfx.crit();
      this.shake = 0.85;
      this.spawnBurst(this.px, this.py, skill.color, 20);
      for (const m of [...this.mobs]) {
        if (Math.hypot(m.x - this.px, m.y - this.py) <= skill.range) {
          const d = calcDmg(skill.damageMult);
          this.applyDamageToTarget({ kind: 'mob', mob: m }, d.amount, d.isCrit, skill.color, true);
        }
      }
      if (this.duelRival && Math.hypot(this.duelRival.x - this.px, this.duelRival.y - this.py) <= skill.range) {
        const d = calcDmg(skill.damageMult);
        this.applyDamageToTarget({ kind: 'duel' }, d.amount, d.isCrit, skill.color, true);
      }
      this.damageCratesNear(this.px, this.py, skill.range);
    } else if (skill.kind === 'chain_bolt') {
      sfx.zap();
      this.fireChainLightning(this.px, this.py - 32, skill.range, 5, calcDmg(skill.damageMult), skill.color);
    } else if (skill.kind === 'turret') {
      sfx.coin();
      this.turrets.push({
        x: this.px + this.facing * 42,
        y: this.py,
        color: skill.color,
        life: skill.duration || 9,
        maxLife: skill.duration || 9,
        kind: 'turret'
      });
      this.spawnText(this.px + this.facing * 42, this.py - 56, skill.name, skill.color, 0.95);
    } else if (skill.kind === 'buff') {
      sfx.potion();
      this.addBuff(skill.id, skill.name, skill.duration || 8, skill.color, { armorPct: 0.3, critPct: 0.2, qiRegenMult: 1.25 });
      this.spawnBurst(this.px, this.py - 28, skill.color, 12);
    } else if (skill.kind === 'heal_qi') {
      sfx.potion();
      const h = Math.round(this.derived.maxHp * 0.28);
      const q = Math.round(this.derived.maxQi * 0.35);
      this.hp = Math.min(this.derived.maxHp, this.hp + h);
      this.qi = Math.min(this.derived.maxQi, this.qi + q);
      this.spawnText(this.px, this.py - 56, `+${h} HP / +${q} Qi`, '#34d399', 1.05);
      this.spawnBurst(this.px, this.py - 28, '#34d399', 14);
    }
  }

  private getTargetsInBox(ox: number, oy: number, range: number, height: number, dir: 1 | -1) {
    const out: ({ kind: 'mob'; mob: RenderMob } | { kind: 'duel' })[] = [];
    for (const m of this.mobs) {
      const dx = (m.x - ox) * dir;
      if (dx >= -25 && dx <= range && Math.abs(m.y - 26 - oy) <= height + m.size * 18) {
        out.push({ kind: 'mob', mob: m });
      }
    }
    if (this.duelRival) {
      const dx = (this.duelRival.x - ox) * dir;
      if (dx >= -25 && dx <= range && Math.abs(this.duelRival.y - 26 - oy) <= height + 20) {
        out.push({ kind: 'duel' });
      }
    }
    return out;
  }

  private fireChainLightning(ox: number, oy: number, range: number, maxTargets: number, dmg: { amount: number; isCrit: boolean }, color: string) {
    const hitIds = new Set<string>();
    const pts: { x: number; y: number }[] = [{ x: ox, y: oy }];
    let cx = ox;
    let cy = oy;
    for (let i = 0; i < maxTargets; i++) {
      let nearest: RenderMob | null = null;
      let bestDist = range;
      for (const m of this.mobs) {
        if (hitIds.has(m.id)) continue;
        const dist = Math.hypot(m.x - cx, m.y - 28 - cy);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = m;
        }
      }
      if (!nearest) break;
      hitIds.add(nearest.id);
      const tx = nearest.x;
      const ty = nearest.y - 28 * nearest.size;
      pts.push({ x: (cx + tx) / 2 + (Math.random() - 0.5) * 26, y: (cy + ty) / 2 + (Math.random() - 0.5) * 26 });
      pts.push({ x: tx, y: ty });
      cx = tx;
      cy = ty;
      this.applyDamageToTarget({ kind: 'mob', mob: nearest }, Math.round(dmg.amount * Math.pow(0.88, i)), dmg.isCrit, color, false);
    }
    if (pts.length > 1) {
      this.lightnings.push({ points: pts, color, life: 0.28, maxLife: 0.28 });
    }
  }

  private applyDamageToTarget(
    target: { kind: 'mob'; mob: RenderMob } | { kind: 'duel' },
    amount: number,
    isCrit: boolean,
    color: string,
    allowProcs: boolean
  ) {
    this.comboCount++;
    this.comboDamage += amount;
    this.comboTimer = 3.5;

    if (target.kind === 'duel') {
      if (!this.duelRival || !this.duelTargetInfo) return;
      this.duelRival.hp = Math.max(0, this.duelRival.hp - amount);
      this.duelRival.hurtTimer = 0.16;
      this.spawnText(this.duelRival.x, this.duelRival.y - 68, isCrit ? `${amount}!` : `${amount}`, isCrit ? '#fde047' : color, isCrit ? 1.3 : 1.0);
      this.spawnBurst(this.duelRival.x, this.duelRival.y - 30, color, isCrit ? 12 : 6);
      if (isCrit) sfx.crit(); else sfx.hit();
      if (this.duelRival.hp <= 0) {
        const opp = this.duelTargetInfo;
        this.duelRival = null;
        this.duelTargetInfo = null;
        sfx.levelUp();
        this.callbacks.onDuelComplete(opp, true);
      }
      return;
    }

    const m = target.mob;
    m.hp -= amount;
    m.hitFlash = 0.11;
    m.hurtTimer = 0.14;
    this.spawnText(m.x + (Math.random() - 0.5) * 16, m.y - 54 * m.size, isCrit ? `${amount}!` : `${amount}`, isCrit ? '#fde047' : color, isCrit ? 1.35 : 1.0);
    this.spawnBurst(m.x, m.y - 26 * m.size, color, isCrit ? 10 : 5);
    if (isCrit) sfx.crit(); else sfx.hit();

    if (m.isBoss) {
      this.callbacks.onBossDamageEmit(this.zone.id, amount, isCrit);
    }

    // Legendary / Mythic Chance on Hit procs!
    if (allowProcs && this.derived.procs.length > 0) {
      for (const proc of this.derived.procs) {
        if (Math.random() > proc.chance) continue;
        if (proc.kind === 'chain_lightning') {
          sfx.zap();
          this.fireChainLightning(m.x, m.y - 28, 300, proc.targets || 5, { amount: Math.round(amount * 1.1), isCrit: false }, '#60a5fa');
        } else if (proc.kind === 'wildfire_burst' || proc.kind === 'frost_nova') {
          const pColor = proc.kind === 'wildfire_burst' ? '#fb923c' : '#67e8f9';
          this.spawnBurst(m.x, m.y - 26, pColor, 14);
          for (const other of [...this.mobs]) {
            if (other.id !== m.id && Math.hypot(other.x - m.x, other.y - m.y) < 160) {
              this.applyDamageToTarget({ kind: 'mob', mob: other }, Math.round(amount * 0.75), false, pColor, false);
            }
          }
        } else if (proc.kind === 'qi_shield') {
          const heal = Math.round(this.derived.maxHp * 0.08);
          this.hp = Math.min(this.derived.maxHp, this.hp + heal);
          this.spawnText(this.px, this.py - 60, `+${heal}`, '#34d399', 0.9);
        } else if (proc.kind === 'lifesteal_aura') {
          const heal = Math.max(2, Math.round(amount * 0.06));
          this.hp = Math.min(this.derived.maxHp, this.hp + heal);
        }
      }
    }

    if (m.hp <= 0) {
      this.handleMobKilled(m);
    }
  }

  private handleMobKilled(m: RenderMob) {
    this.mobs = this.mobs.filter((x) => x.id !== m.id);
    this.spawnBurst(m.x, m.y - 26 * m.size, m.accentColor, m.isBoss ? 28 : 12);

    if (m.isBoss && this.zone.boss) {
      this.spawnBossRewards(m.x, m.y, this.zone.boss.xp, this.zone.boss.qi, this.zone.boss.gold, m.name);
      return;
    }

    const arch = this.zone.mobs.find((a) => a.name === m.name) || this.zone.mobs[0];
    this.grantRewards(arch.xp, arch.qi, arch.gold);
    this.callbacks.onQuestEvent('kill_mob', this.zone.id, 1);

    // Gold coin drop visual
    this.drops.push({
      id: `d_${this.dropSeq++}`,
      x: m.x,
      y: m.y,
      vy: -220,
      label: `${arch.gold}g`,
      rarity: 'common',
      kind: 'gold',
      bobPhase: Math.random() * 6
    });

    // Item drop roll
    if (Math.random() < 0.28 + this.derived.magicFind * 0.002) {
      const r = rollRarity(this.derived.magicFind);
      this.drops.push({
        id: `d_${this.dropSeq++}`,
        x: m.x + (Math.random() - 0.5) * 40,
        y: m.y,
        vy: -290,
        label: `${RARITY_META[r].label} Gear`,
        rarity: r,
        kind: 'gear',
        bobPhase: Math.random() * 6
      });
    } else if (Math.random() < 0.08) {
      this.drops.push({
        id: `d_${this.dropSeq++}`,
        x: m.x,
        y: m.y,
        vy: -280,
        label: 'Supply Chest',
        rarity: 'rare',
        kind: 'chest',
        bobPhase: Math.random() * 6
      });
    }
  }

  private spawnBossRewards(x: number, y: number, xp: number, qi: number, gold: number, bossName: string) {
    this.grantRewards(xp, qi, gold);
    this.callbacks.onQuestEvent('kill_boss', this.zone.id, 1);
    const discovered = this.save.discoveredBosses.includes(bossName)
      ? this.save.discoveredBosses
      : [...this.save.discoveredBosses, bossName];
    this.save = {
      ...this.save,
      discoveredBosses: discovered,
      jade: this.save.jade + 18 + Math.floor(this.zone.levelMin / 2),
      enhancementPoints: this.save.enhancementPoints + 35
    };
    this.callbacks.onSaveMutated(this.save, true);
    this.callbacks.onToast(`🏆 ${bossName} slain! +${gold}g • +35 Enhancement Pts`, 'epic');
    sfx.lootRare();

    this.drops.push({
      id: `d_${this.dropSeq++}`,
      x: x - 26,
      y,
      vy: -320,
      label: 'Boss Chest',
      rarity: 'epic',
      kind: 'chest',
      bobPhase: 0
    });
    const rareRoll = rollRarity(this.derived.magicFind + 35, 'rare');
    this.drops.push({
      id: `d_${this.dropSeq++}`,
      x: x + 26,
      y,
      vy: -340,
      label: `${RARITY_META[rareRoll].label} Relic`,
      rarity: rareRoll,
      kind: 'gear',
      bobPhase: 1.5
    });
    this.drops.push({
      id: `d_${this.dropSeq++}`,
      x,
      y,
      vy: -300,
      label: 'Spirit Stone',
      rarity: 'rare',
      kind: 'gem',
      bobPhase: 3
    });
  }

  private damageCratesNear(x: number, y: number, radius: number) {
    for (const c of [...this.crates]) {
      if (Math.hypot(c.x - x, c.y - 16 - y) <= radius) {
        c.hp -= 40;
        if (c.hp <= 0) {
          this.crates = this.crates.filter((k) => k.id !== c.id);
          this.spawnBurst(c.x, c.y - 16, '#b47b44', 10);
          sfx.crate();
          const goldAmt = 15 + this.zone.levelMin * 4;
          this.save = { ...this.save, gold: this.save.gold + goldAmt };
          this.spawnText(c.x, c.y - 40, `+${goldAmt}g`, '#fbbf24', 0.9);
          if (Math.random() < 0.25) {
            this.drops.push({
              id: `d_${this.dropSeq++}`,
              x: c.x,
              y: c.y,
              vy: -240,
              label: 'Timber',
              rarity: 'common',
              kind: 'mat',
              bobPhase: Math.random() * 6
            });
          }
        }
      }
    }
  }

  private collectDrop(d: RenderDrop) {
    this.drops = this.drops.filter((x) => x.id !== d.id);
    if (d.kind === 'gold') {
      const amt = parseInt(d.label, 10) || 15;
      this.save = { ...this.save, gold: this.save.gold + amt };
      sfx.coin();
      return;
    }
    if (d.kind === 'mat') {
      this.save = { ...this.save, materials: { ...this.save.materials, timber: this.save.materials.timber + 1 } };
      this.spawnText(this.px, this.py - 56, '+1 Timber', '#86efac', 0.95);
      sfx.coin();
      return;
    }
    if (this.save.bag.length >= 36) {
      this.callbacks.onToast('Bag is full (36/36)! Salvage or sell items in Bag.', 'warn');
      return;
    }
    let item: BagItem;
    if (d.kind === 'chest') {
      item = createTreasureChest(Math.max(this.save.level, this.zone.levelMin), d.rarity);
    } else if (d.kind === 'gem') {
      item = createGemBagItem();
    } else {
      item = generateGearItem(Math.max(this.save.level, this.zone.levelMin), {
        rarity: d.rarity,
        classId: this.save.classId,
        magicFind: this.derived.magicFind
      });
    }
    this.save = { ...this.save, bag: [item, ...this.save.bag] };
    const name = item.category === 'gem' ? item.gem.name : item.name;
    this.spawnText(this.px, this.py - 60, `+ ${name}`, RARITY_META[item.rarity].color, 1.0);
    if (item.rarity === 'epic' || item.rarity === 'legendary' || item.rarity === 'mythic') {
      sfx.lootRare();
      this.callbacks.onLootDropAnnounce(name, item.rarity, this.zone.id);
      this.callbacks.onToast(`✨ Looted ${name}!`, 'epic');
    } else {
      sfx.coin();
    }
    this.callbacks.onSaveMutated(this.save, false);
  }

  private grantRewards(xp: number, qi: number, gold: number) {
    let nextXp = this.save.xp + xp;
    let nextLvl = this.save.level;
    let nextXpReq = this.save.xpToNext;
    let nextSp = this.save.statPoints;
    let nextSkp = this.save.skillPoints;
    let leveled = false;

    while (nextXp >= nextXpReq) {
      nextXp -= nextXpReq;
      nextLvl++;
      nextXpReq = Math.round(nextXpReq * 1.24 + 40);
      nextSp += 5;
      nextSkp += 1;
      leveled = true;
    }

    this.save = {
      ...this.save,
      xp: nextXp,
      level: nextLvl,
      xpToNext: nextXpReq,
      statPoints: nextSp,
      skillPoints: nextSkp,
      qi: this.save.qi + qi,
      gold: this.save.gold + gold
    };
    this.derived = computeDerivedStats(this.save);
    this.save.combatPower = this.derived.combatPower;

    if (leveled) {
      this.hp = this.derived.maxHp;
      this.qi = this.derived.maxQi;
      this.spawnText(this.px, this.py - 84, `LEVEL UP! Lv.${nextLvl}`, '#fde047', 1.45);
      this.spawnBurst(this.px, this.py - 30, '#fde047', 26);
      this.callbacks.onToast(`🎉 Level ${nextLvl}! +5 Stat Pts, +1 Skill Pt`, 'good');
      sfx.levelUp();
    }
    this.callbacks.onSaveMutated(this.save, leveled);
  }

  private spawnText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatTexts.push({ x, y, vy: -58, text, color, scale, life: 0.9, maxLife: 0.9 });
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65
      });
    }
  }

  private tick(dt: number) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3.2);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

    // Cooldowns & buffs
    for (const k of Object.keys(this.cooldowns)) {
      this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    for (const k of Object.keys(this.harvestCooldowns)) {
      this.harvestCooldowns[k] = Math.max(0, this.harvestCooldowns[k] - dt);
    }
    this.activeBuffs = this.activeBuffs
      .map((b) => ({ ...b, remaining: b.remaining - dt }))
      .filter((b) => b.remaining > 0);

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.comboDamage = 0;
      }
    }

    // Regen HP & Qi
    const qiMult = this.activeBuffs.reduce((m, b) => m * (b.qiRegenMult || 1), 1);
    this.hp = Math.min(this.derived.maxHp, this.hp + this.derived.hpRegen * dt * (this.zone.isSafeTown ? 6 : 1));
    this.qi = Math.min(this.derived.maxQi, this.qi + this.derived.qiRegen * qiMult * dt * (this.zone.isSafeTown ? 4 : 1));

    // Player controls
    const cls = CLASSES[this.save.classId] || CLASSES.woodsman;
    const moveInput = this.modalPaused
      ? 0
      : (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) || this.touchMove;
    const climbInput = this.modalPaused
      ? 0
      : (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) || this.touchClimb;

    if (moveInput !== 0) this.facing = moveInput > 0 ? 1 : -1;

    // Ladder grab
    const nearLadder = this.zone.ladders.find(
      (l) => Math.abs(this.px - l.x) < 22 && this.py >= l.topY - 8 && this.py <= l.bottomY + 8
    );
    if (nearLadder && climbInput !== 0) {
      this.climbing = true;
      this.grounded = false;
      this.px = nearLadder.x;
      this.vy = climbInput * 210;
      this.vx = 0;
    } else if (!nearLadder) {
      this.climbing = false;
    }

    if (this.climbing) {
      this.py += this.vy * dt;
      if (nearLadder && this.py <= nearLadder.topY) {
        this.py = nearLadder.topY;
        this.climbing = false;
        this.grounded = true;
        this.vy = 0;
      } else if (nearLadder && this.py >= nearLadder.bottomY) {
        this.py = nearLadder.bottomY;
        this.climbing = false;
        this.grounded = true;
        this.vy = 0;
      }
    } else {
      const targetVx = moveInput * cls.moveSpeed;
      this.vx += (targetVx - this.vx) * Math.min(1, dt * 16);
      this.px = Math.max(30, Math.min(this.zone.width - 30, this.px + this.vx * dt));

      const prevY = this.py;
      this.vy = Math.min(900, this.vy + GRAVITY * dt);
      this.py += this.vy * dt;

      let landed = false;
      if (this.vy >= 0) {
        for (const plat of this.zone.platforms) {
          if (plat.oneWay && this.dropThroughTimer > 0) continue;
          if (this.px >= plat.x - 10 && this.px <= plat.x + plat.w + 10) {
            if (prevY <= plat.y + 8 && this.py >= plat.y) {
              this.py = plat.y;
              this.vy = 0;
              landed = true;
              break;
            }
          }
        }
      }
      if (landed) {
        this.grounded = true;
        this.coyote = 0.1;
        this.jumpsLeft = cls.maxJumps;
      } else {
        this.grounded = false;
        this.coyote = Math.max(0, this.coyote - dt);
      }
    }

    // Hold primary attack key or mobile attack button
    if (!this.modalPaused && (this.keys.has('KeyJ') || this.keys.has('KeyZ') || this.touchAttack)) {
      this.triggerSkillSlot(0);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.shape === 'hatchet') pr.angle += dt * 16;
      if (pr.x < 0 || pr.x > this.zone.width || pr.y < 0 || pr.y > this.zone.height) {
        this.projectiles.splice(i, 1);
        continue;
      }
      let hit = false;
      for (const m of [...this.mobs]) {
        if (Math.hypot(pr.x - m.x, pr.y - (m.y - 26 * m.size)) < 26 * m.size + pr.radius) {
          const base = this.derived.minDmg + Math.random() * (this.derived.maxDmg - this.derived.minDmg);
          const isCrit = Math.random() < this.derived.critChance;
          this.applyDamageToTarget({ kind: 'mob', mob: m }, Math.round(base * 1.25 * (isCrit ? this.derived.critMult : 1)), isCrit, pr.color, true);
          hit = true;
          break;
        }
      }
      if (!hit && this.duelRival && Math.hypot(pr.x - this.duelRival.x, pr.y - (this.duelRival.y - 28)) < 30) {
        const base = this.derived.minDmg + Math.random() * (this.derived.maxDmg - this.derived.minDmg);
        const isCrit = Math.random() < this.derived.critChance;
        this.applyDamageToTarget({ kind: 'duel' }, Math.round(base * 1.25 * (isCrit ? this.derived.critMult : 1)), isCrit, pr.color, true);
        hit = true;
      }
      if (hit) this.projectiles.splice(i, 1);
    }

    // Update turrets
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      if (Math.random() < dt * 1.5 && this.mobs.length > 0) {
        const nearest = this.mobs.find((m) => Math.hypot(m.x - t.x, m.y - t.y) < 340);
        if (nearest) {
          const dmg = Math.round((this.derived.minDmg + this.derived.maxDmg) * 0.55);
          this.fireChainLightning(t.x, t.y - 32, 340, 2, { amount: dmg, isCrit: false }, t.color);
        }
      }
      if (t.life <= 0) this.turrets.splice(i, 1);
    }

    // Update mobs & contact damage
    const armorBonus = this.activeBuffs.reduce((s, b) => s + (b.armorPct || 0), 0);
    const effectiveDr = Math.min(0.8, this.derived.damageReduction + armorBonus * 0.25);

    for (const m of this.mobs) {
      if (m.hurtTimer > 0) m.hurtTimer -= dt;
      if (m.hitFlash > 0) m.hitFlash -= dt;
      if (m.telegraphTimer > 0) m.telegraphTimer -= dt;

      const dist = Math.hypot(this.px - m.x, this.py - m.y);
      const arch = m.isBoss ? this.zone.boss : this.zone.mobs.find((a) => a.name === m.name);
      const spd = arch?.speed || 90;
      if (dist < (m.isBoss ? 480 : 320) && Math.abs(this.py - m.y) < 110) {
        m.facing = this.px >= m.x ? 1 : -1;
        m.vx = m.facing * spd;
        if (m.isBoss && dist < 130 && m.telegraphTimer <= 0 && Math.random() < dt * 0.7) {
          m.telegraphTimer = 0.85;
        }
      } else if (Math.random() < dt * 0.5) {
        m.facing = Math.random() < 0.5 ? -1 : 1;
        m.vx = m.facing * spd * 0.45;
      }
      m.x = Math.max(80, Math.min(this.zone.width - 80, m.x + m.vx * dt));

      if (this.invulnTimer <= 0 && Math.abs(this.px - m.x) < 28 * m.size && Math.abs(this.py - m.y) < 42 * m.size) {
        const raw = arch?.damage || 15;
        const dmg = Math.max(1, Math.round(raw * (1 - effectiveDr)));
        this.hp = Math.max(0, this.hp - dmg);
        this.hurtTimer = 0.22;
        this.invulnTimer = 0.65;
        this.spawnText(this.px, this.py - 56, `-${dmg}`, '#f87171', 1.0);
        sfx.hurt();
        if (this.hp <= 0) {
          this.handlePlayerDefeat();
        }
      }
    }

    // Update live PvP duel rival AI
    if (this.duelRival && this.duelTargetInfo) {
      const rv = this.duelRival;
      if (rv.hurtTimer > 0) rv.hurtTimer -= dt;
      if (rv.swingTimer > 0) rv.swingTimer -= dt;
      this.duelAttackCd -= dt;
      const dx = this.px - rv.x;
      rv.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 58) rv.x += rv.facing * 200 * dt;
      rv.y += (this.py - rv.y) * Math.min(1, dt * 4);
      if (Math.abs(dx) < 88 && Math.abs(this.py - rv.y) < 60 && this.duelAttackCd <= 0) {
        this.duelAttackCd = 1.15;
        rv.swingTimer = 0.18;
        const raw = Math.max(12, Math.round(this.duelTargetInfo.combatPower * 0.045));
        const dmg = Math.max(1, Math.round(raw * (1 - effectiveDr)));
        this.hp = Math.max(0, this.hp - dmg);
        this.hurtTimer = 0.2;
        this.spawnText(this.px, this.py - 58, `-${dmg}`, '#fb7185', 1.05);
        sfx.hurt();
        if (this.hp <= 0) {
          const opp = this.duelTargetInfo;
          this.duelRival = null;
          this.duelTargetInfo = null;
          this.hp = Math.round(this.derived.maxHp * 0.5);
          this.callbacks.onDuelComplete(opp, false);
        }
      }
    }

    // Update drops (gravity + auto-loot)
    for (const d of [...this.drops]) {
      if (d.y < this.zone.groundY || d.vy < 0) {
        d.vy = Math.min(600, d.vy + 780 * dt);
        d.y += d.vy * dt;
        if (d.y >= this.zone.groundY) {
          d.y = this.zone.groundY;
          d.vy = 0;
        }
      }
      if ((this.save.settings.autoLoot || d.kind === 'gold') && Math.hypot(this.px - d.x, this.py - d.y) < 58) {
        this.collectDrop(d);
      }
    }

    // Respawn regular mobs
    if (!this.zone.isSafeTown) {
      this.respawnAccum += dt;
      if (this.respawnAccum >= 7) {
        this.respawnAccum = 0;
        const regularCount = this.mobs.filter((m) => !m.isBoss).length;
        if (regularCount < 7 && this.zone.mobs.length > 0) {
          const arch = this.zone.mobs[Math.floor(Math.random() * this.zone.mobs.length)];
          const sx = 320 + Math.random() * (this.zone.width - 640);
          this.mobs.push({
            id: `mob_${this.mobSeq++}`,
            x: sx,
            y: this.zone.groundY,
            vx: -arch.speed * 0.5,
            hp: arch.hp,
            maxHp: arch.hp,
            name: arch.name,
            size: arch.size,
            bodyColor: arch.bodyColor,
            accentColor: arch.accentColor,
            style: arch.style,
            isBoss: false,
            facing: -1,
            hurtTimer: 0,
            telegraphTimer: 0,
            hitFlash: 0,
            seed: Math.random() * 10
          });
        }
      }
    }

    // Decay VFX
    this.lightnings = this.lightnings.map((x) => ({ ...x, life: x.life - dt })).filter((x) => x.life > 0);
    this.slashes = this.slashes.map((x) => ({ ...x, life: x.life - dt })).filter((x) => x.life > 0);
    this.floatTexts = this.floatTexts.map((x) => ({ ...x, y: x.y + x.vy * dt, life: x.life - dt })).filter((x) => x.life > 0);
    this.particles = this.particles.map((x) => ({ ...x, x: x.x + x.vx * dt, y: x.y + x.vy * dt, vy: x.vy + 280 * dt, life: x.life - dt })).filter((x) => x.life > 0);

    // Smooth camera follow (zoomed & raised on compact/touch screens to clear bottom controls)
    const scale = this.getViewScale();
    const viewW = this.cssW / scale;
    const viewH = this.cssH / scale;
    const compactOrTouch = this.touchOverlayActive || this.cssW < 768 || this.cssH < 520;
    const extraBottom = compactOrTouch ? Math.round(145 / scale) : 0;
    const yAnchor = compactOrTouch ? 0.52 : 0.66;
    const maxCamX = Math.max(0, this.zone.width - viewW);
    const maxCamY = Math.max(0, this.zone.height + extraBottom - viewH);
    const targetCamX = Math.max(0, Math.min(maxCamX, this.px - viewW * 0.45));
    const targetCamY = Math.max(0, Math.min(maxCamY, this.py - viewH * yAnchor));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 7);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 7);

    // Emit player state to Socket.IO at ~12Hz
    this.stateEmitAccum += dt;
    if (this.stateEmitAccum >= 0.085) {
      this.stateEmitAccum = 0;
      this.callbacks.onPlayerStateEmit({
        x: Math.round(this.px),
        y: Math.round(this.py),
        vx: Math.round(this.vx),
        vy: Math.round(this.vy),
        facing: this.facing,
        anim: this.swingTimer > 0 ? 'attack' : Math.abs(this.vx) > 20 ? 'run' : 'idle',
        hp: Math.round(this.hp),
        maxHp: this.derived.maxHp,
        level: this.save.level,
        realmIndex: this.save.realmIndex,
        combatPower: this.derived.combatPower,
        appearance: {
          hatColor: CLASSES[this.save.classId]?.hatColor,
          coatColor: CLASSES[this.save.classId]?.coatColor,
          weaponRarity: this.save.equipped.mainHand?.rarity
        }
      });
    }

    // Export lightweight HUD snapshot at ~15Hz
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private handlePlayerDefeat() {
    this.hp = this.derived.maxHp;
    this.qi = this.derived.maxQi;
    this.callbacks.onToast('Knocked back to Homestead Outpost! Rest by the campfire.', 'warn');
    this.loadZone('homestead_outpost', true);
  }

  private emitHud() {
    let prompt: HudLiveState['prompt'] = null;
    const nearPortal = this.zone.portals.find((p) => Math.hypot(this.px - p.x, this.py - p.y) < 75);
    if (nearPortal) {
      prompt = { label: `Enter ${nearPortal.label}`, key: 'E', kind: 'portal' };
    } else {
      const nearDrop = this.drops.find((d) => Math.hypot(this.px - d.x, this.py - d.y) < 80);
      if (nearDrop) {
        prompt = { label: `Pick up ${nearDrop.label}`, key: 'E', kind: 'loot' };
      } else {
        const nearNode = this.zone.nodes.find((n) => (this.harvestCooldowns[n.id] || 0) <= 0 && Math.hypot(this.px - n.x, this.py - n.y) < 72);
        if (nearNode) prompt = { label: `Harvest ${nearNode.label}`, key: 'E', kind: 'harvest' };
      }
    }

    const activeBoss = this.mobs.find((m) => m.isBoss);
    const bossBar = this.duelRival
      ? { name: `⚔ ${this.duelRival.name}`, hp: this.duelRival.hp, maxHp: this.duelRival.maxHp, isDuel: true }
      : activeBoss
        ? { name: activeBoss.name, hp: activeBoss.hp, maxHp: activeBoss.maxHp }
        : this.sharedBoss && this.sharedBoss.alive
          ? { name: this.sharedBoss.name, hp: this.sharedBoss.hp, maxHp: this.sharedBoss.maxHp }
          : null;

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.derived.maxHp,
      qi: Math.round(this.qi),
      maxQi: this.derived.maxQi,
      comboCount: this.comboCount,
      comboDamage: Math.round(this.comboDamage),
      cooldowns: { ...this.cooldowns },
      activeBuffs: this.activeBuffs.map((b) => ({ id: b.id, label: b.label, remaining: Math.ceil(b.remaining), color: b.color })),
      prompt,
      bossBar,
      onlineCount: this.onlineCount,
      minimap: {
        zoneId: this.zone.id,
        zoneName: this.zone.name,
        width: this.zone.width,
        height: this.zone.height,
        playerX: this.px,
        playerY: this.py,
        remotes: Array.from(this.remotes.values()).map((r) => ({ x: r.x, y: r.y, name: r.charName })),
        boss: activeBoss ? { x: activeBoss.x, y: activeBoss.y, alive: true } : null,
        duelRival: this.duelRival ? { x: this.duelRival.x, y: this.duelRival.y } : null,
        portals: this.zone.portals.map((p) => ({ x: p.x, y: p.y })),
        platforms: this.zone.platforms.filter((p) => p.oneWay).map((p) => ({ x: p.x, y: p.y, w: p.w }))
      }
    });
  }

  private loop = (ts: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.tick(dt);
    renderWoodsmanScene(this.ctx, this.cssW, this.cssH, {
      zone: this.zone,
      time: this.time,
      camX: this.camX,
      camY: this.camY,
      viewScale: this.getViewScale(),
      shake: this.shake,
      player: {
        x: this.px,
        y: this.py,
        vx: this.vx,
        vy: this.vy,
        facing: this.facing,
        anim: this.swingTimer > 0 ? 'attack' : 'idle',
        hp: this.hp,
        maxHp: this.derived.maxHp,
        charName: this.save.charName,
        classId: this.save.classId,
        level: this.save.level,
        realmIndex: this.save.realmIndex,
        weaponRarity: this.save.equipped.mainHand?.rarity,
        hurtTimer: this.hurtTimer,
        swingTimer: this.swingTimer,
        climbing: this.climbing,
        buffGlowColor: this.activeBuffs[0]?.color
      },
      remotes: Array.from(this.remotes.values()),
      duelRival: this.duelRival,
      mobs: this.mobs,
      crates: this.crates,
      drops: this.drops,
      projectiles: this.projectiles,
      turrets: this.turrets,
      lightnings: this.lightnings,
      slashes: this.slashes,
      floatTexts: this.floatTexts,
      particles: this.particles,
      harvestCooldowns: this.harvestCooldowns
    });
    this.rafId = requestAnimationFrame(this.loop);
  };

  private resize = () => {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cssW = Math.max(320, rect.width || window.innerWidth);
    this.cssH = Math.max(240, rect.height || window.innerHeight);
    this.canvas.width = Math.floor(this.cssW * dpr);
    this.canvas.height = Math.floor(this.cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
      return;
    }
    this.keys.add(e.code);
    if (this.modalPaused) return;
    if (e.code === 'Space' || e.code === 'KeyK') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      this.triggerInteract();
    } else if (e.code === 'Digit1') this.triggerSkillSlot(0);
    else if (e.code === 'Digit2') this.triggerSkillSlot(1);
    else if (e.code === 'Digit3') this.triggerSkillSlot(2);
    else if (e.code === 'Digit4') this.triggerSkillSlot(3);
    else if (e.code === 'Digit5') this.triggerSkillSlot(4);
    else if (e.code === 'Digit6') this.triggerSkillSlot(5);
    else if (e.code === 'Digit7') this.useConsumable('jerky');
    else if (e.code === 'Digit8') this.useConsumable('spiritDew');
    else if (e.code === 'Digit9') this.useConsumable('salve');
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private attachEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.resize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(this.resize);
      this.resizeObs.observe(this.canvas);
    }
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.resize);
    this.resizeObs?.disconnect();
  }
}
