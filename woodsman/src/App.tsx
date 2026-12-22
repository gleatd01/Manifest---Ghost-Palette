import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  BagItem,
  CharacterSave,
  ChatMessage,
  ClassId,
  DuelInvite,
  EquipSlot,
  HudLiveState,
  MaterialCounts,
  PlayerInspect,
  Rarity,
  RemotePlayer,
  SharedBossState
} from './types/game';
import { CLASSES } from './data/classes';
import { CULTIVATION_STAGES, FRONTIER_QUESTS, getCultivationStage } from './data/cultivation';
import {
  RARITY_META,
  computeDerivedStats,
  createGemBagItem,
  createStarterSave,
  createTreasureChest,
  generateGearItem,
  isChestItem,
  isGearItem,
  isGemItem,
  rollRarity
} from './data/items';
import { getZone } from './data/zones';
import { WoodsmanEngine } from './engine/gameEngine';
import { sfx } from './engine/sfx';
import { HudOverlay } from './components/HudOverlay';
import { CharacterModal } from './components/CharacterModal';
import { BagModal } from './components/BagModal';
import { ShopModal } from './components/ShopModal';
import { WorldModal } from './components/WorldModal';
import { ClassSelectModal } from './components/ClassSelectModal';
import { SettingsModal } from './components/SettingsModal';

const LOCAL_KEY = 'woodsman_frontier_dao_save_v1';

type ModalId = null | 'character' | 'bag' | 'world' | 'shop' | 'settings' | 'create';

interface Toast {
  id: number;
  msg: string;
  tone: 'info' | 'good' | 'warn' | 'epic';
}

function makeInitialHud(save: CharacterSave): HudLiveState {
  const z = getZone(save.zoneId);
  return {
    hp: 200,
    maxHp: 200,
    qi: 100,
    maxQi: 100,
    comboCount: 0,
    comboDamage: 0,
    cooldowns: {},
    activeBuffs: [],
    prompt: null,
    bossBar: null,
    onlineCount: 1,
    minimap: {
      zoneId: z.id,
      zoneName: z.name,
      width: z.width,
      height: z.height,
      playerX: 220,
      playerY: z.groundY,
      remotes: [],
      boss: null,
      duelRival: null,
      portals: z.portals.map((p) => ({ x: p.x, y: p.y })),
      platforms: z.platforms.filter((p) => p.oneWay).map((p) => ({ x: p.x, y: p.y, w: p.w }))
    }
  };
}

export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WoodsmanEngine | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const saveRef = useRef<CharacterSave | null>(null);
  const toastSeq = useRef(1);

  const [booting, setBooting] = useState(true);
  const [defaultUserName, setDefaultUserName] = useState('Trailblazer');
  const [myUserId, setMyUserId] = useState<number | string | null>(null);
  const [save, setSave] = useState<CharacterSave | null>(null);
  const [hud, setHud] = useState<HudLiveState | null>(null);
  const [modal, setModal] = useState<ModalId>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [zoneCounts, setZoneCounts] = useState<Record<string, number>>({});
  const [onlineStatus, setOnlineStatus] = useState<'connected' | 'offline' | 'connecting'>('connecting');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [duelInvite, setDuelInvite] = useState<DuelInvite | null>(null);

  const pushToast = useCallback((msg: string, tone: Toast['tone'] = 'info') => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-3), { id, msg, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const persistSave = useCallback(async (next: CharacterSave, remote = false) => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    if (!remote) return;
    try {
      await fetch('/api/woodsman/save', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save_json: next })
      });
    } catch {
      // Keep local fallback safe
    }
  }, []);

  const commitSave = useCallback(
    (updater: CharacterSave | ((prev: CharacterSave) => CharacterSave), saveRemoteNow = false) => {
      setSave((prev) => {
        const base = prev || saveRef.current;
        if (!base && typeof updater === 'function') return prev;
        const raw = typeof updater === 'function' ? updater(base!) : updater;
        const cp = computeDerivedStats(raw).combatPower;
        const next: CharacterSave = { ...raw, combatPower: cp };
        saveRef.current = next;
        engineRef.current?.updateSave(next);
        void persistSave(next, saveRemoteNow);
        return next;
      });
    },
    [persistSave]
  );

  const bumpQuest = useCallback(
    (kind: 'open_chest' | 'kill_mob' | 'kill_boss' | 'harvest' | 'craft' | 'breakthrough' | 'duel_win', zoneId: string, amount = 1) => {
      commitSave((prev) => {
        const nextQuests = { ...prev.quests };
        let changed = false;
        for (const q of FRONTIER_QUESTS) {
          if (q.kind !== kind) continue;
          if (q.targetZoneId && q.targetZoneId !== zoneId) continue;
          const cur = nextQuests[q.id] || { progress: 0, claimed: false };
          if (cur.claimed) continue;
          nextQuests[q.id] = { ...cur, progress: cur.progress + amount };
          changed = true;
        }
        return changed ? { ...prev, quests: nextQuests } : prev;
      }, false);
    },
    [commitSave]
  );

  // Initial load from Manifest API (with graceful local fallback)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/woodsman/me', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (!alive) return;
          if (data.user?.id) setMyUserId(data.user.id);
          if (data.user?.username) setDefaultUserName(data.user.username);
          if (data.onlineCounts) setZoneCounts(data.onlineCounts);
          if (data.character?.save_json) {
            const loaded: CharacterSave = {
              ...data.character.save_json,
              enhancementPoints: data.character.enhancement_points ?? data.character.save_json.enhancementPoints ?? 50,
              pvpWins: data.character.pvp_wins ?? data.character.save_json.pvpWins ?? 0,
              pvpLosses: data.character.pvp_losses ?? data.character.save_json.pvpLosses ?? 0,
              pvpRating: data.character.pvp_rating ?? data.character.save_json.pvpRating ?? 1000
            };
            saveRef.current = loaded;
            setSave(loaded);
            setHud(makeInitialHud(loaded));
            setBooting(false);
            return;
          }
        }
      } catch {
        // Offline/local fallback below
      }

      if (!alive) return;
      try {
        const cached = localStorage.getItem(LOCAL_KEY);
        if (cached) {
          const parsed: CharacterSave = JSON.parse(cached);
          if (parsed && parsed.charName && parsed.classId) {
            saveRef.current = parsed;
            setSave(parsed);
            setHud(makeInitialHud(parsed));
            setBooting(false);
            return;
          }
        }
      } catch {
        // Ignore parse issues
      }
      setModal('create');
      setBooting(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Load recent chat for current zone
  useEffect(() => {
    if (!save) return;
    let alive = true;
    fetch(`/api/woodsman/chat/${encodeURIComponent(save.zoneId)}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d) => {
        if (alive && Array.isArray(d.messages)) setMessages(d.messages);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [save?.zoneId]);

  // Connect Socket.IO /woodsman namespace once character exists
  useEffect(() => {
    if (!save) return;
    setOnlineStatus('connecting');
    const socket = io('/woodsman', { withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    const emitJoinZone = (s: CharacterSave) => {
      socket.emit('zone:join', {
        zoneId: s.zoneId,
        charName: s.charName,
        classId: s.classId,
        level: s.level,
        realmIndex: s.realmIndex,
        combatPower: s.combatPower,
        x: 220,
        y: getZone(s.zoneId).groundY,
        hp: computeDerivedStats(s).maxHp,
        maxHp: computeDerivedStats(s).maxHp,
        appearance: {
          hatColor: CLASSES[s.classId]?.hatColor,
          coatColor: CLASSES[s.classId]?.coatColor,
          weaponRarity: s.equipped.mainHand?.rarity
        }
      });
    };

    socket.on('connect', () => {
      setOnlineStatus('connected');
      if (saveRef.current) emitJoinZone(saveRef.current);
    });
    socket.on('connect_error', () => setOnlineStatus('offline'));
    socket.on('disconnect', () => setOnlineStatus('offline'));

    socket.on('zone:roster', (payload: { players: RemotePlayer[]; boss: SharedBossState | null }) => {
      engineRef.current?.setRemotes(payload.players || []);
      engineRef.current?.syncSharedBoss(payload.boss || null);
    });
    socket.on('player:joined', (p: RemotePlayer) => engineRef.current?.upsertRemote(p));
    socket.on('player:moved', (p: Partial<RemotePlayer> & { socketId: string }) => engineRef.current?.updateRemoteMoved(p));
    socket.on('player:left', (p: { socketId: string }) => engineRef.current?.removeRemote(p.socketId));
    socket.on('player:skill', (p: { skillId: string; x: number; y: number; facing: 1 | -1; color: string }) => {
      engineRef.current?.playRemoteSkill(p.skillId, p.x, p.y, p.facing, p.color);
    });
    socket.on('boss:hp', (b: SharedBossState) => engineRef.current?.syncSharedBoss(b));
    socket.on('boss:defeated', (b: { zoneId: string; name: string; contributors?: { userId: string | number }[] }) => {
      const iContributed = Boolean(
        myUserId !== null && b.contributors?.some((c) => String(c.userId) === String(myUserId))
      );
      engineRef.current?.handleSharedBossDefeated(b.zoneId, b.name, iContributed);
      pushToast(`World Boss defeated: ${b.name}!`, 'epic');
    });
    socket.on('boss:respawned', (b: SharedBossState) => {
      engineRef.current?.syncSharedBoss(b);
      pushToast(`${b.name} has respawned!`, 'warn');
    });
    socket.on('world:counts', (d: { zones?: Record<string, number> }) => {
      if (d?.zones) setZoneCounts(d.zones);
    });
    socket.on('chat:message', (msg: ChatMessage) => {
      setMessages((prev) => [...prev.slice(-49), msg]);
      if (msg.msg_type === 'loot') pushToast(msg.message, 'epic');
    });
    socket.on('duel:invite', (inv: DuelInvite) => {
      setDuelInvite(inv);
      pushToast(`${inv.challengerName} challenged you to a duel!`, 'epic');
    });
    socket.on('duel:accepted', async (acc: { opponentUserId: number | string; opponentName: string; opponentClass: ClassId; opponentLevel: number; opponentPower: number; zoneId: string }) => {
      const fallback: PlayerInspect = {
        userId: Number(acc.opponentUserId) || -2,
        charName: acc.opponentName,
        classId: acc.opponentClass,
        level: acc.opponentLevel,
        realmIndex: 0,
        combatPower: acc.opponentPower,
        zoneId: acc.zoneId,
        pvpWins: 0,
        pvpLosses: 0,
        pvpRating: 1000,
        online: true,
        equipped: {},
        baseStats: {}
      };
      engineRef.current?.startDuel(fallback);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [Boolean(save), myUserId, pushToast]);

  // Mount Canvas game engine once save & canvas exist
  useEffect(() => {
    if (!save || !canvasRef.current || engineRef.current) return;
    const eng = new WoodsmanEngine(canvasRef.current, save, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onSaveMutated: (nextSave, immediate) => {
        saveRef.current = nextSave;
        setSave(nextSave);
        void persistSave(nextSave, Boolean(immediate));
      },
      onLootDropAnnounce: (itemName, rarity, zoneId) => {
        if (['epic', 'legendary', 'mythic'].includes(rarity)) {
          socketRef.current?.emit('loot:announce', { itemName, rarity, zoneId });
        }
      },
      onBossDamageEmit: (zoneId, damage, isCrit) => {
        socketRef.current?.emit('boss:damage', { zoneId, damage, isCrit });
      },
      onPlayerStateEmit: (payload) => {
        socketRef.current?.emit('player:state', payload);
      },
      onPlayerSkillEmit: (skillId, x, y, facing, color) => {
        socketRef.current?.emit('player:skill', { skillId, x, y, facing, color });
      },
      onZoneChanged: (zoneId, x, y) => {
        const cur = saveRef.current;
        if (!cur) return;
        socketRef.current?.emit('zone:join', {
          zoneId,
          charName: cur.charName,
          classId: cur.classId,
          level: cur.level,
          realmIndex: cur.realmIndex,
          combatPower: cur.combatPower,
          x,
          y,
          hp: computeDerivedStats(cur).maxHp,
          maxHp: computeDerivedStats(cur).maxHp
        });
      },
      onDuelComplete: async (opponent, won) => {
        if (won) {
          pushToast(`Victory vs ${opponent.charName}! +100 Enhancement Points!`, 'epic');
          bumpQuest('duel_win', saveRef.current?.zoneId || 'homestead_outpost', 1);
        } else {
          pushToast(`Defeated by ${opponent.charName}. +15 EP consolation.`, 'warn');
        }
        try {
          const res = await fetch('/api/woodsman/duel/result', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              won,
              opponentUserId: opponent.userId > 0 ? opponent.userId : null,
              opponentName: opponent.charName,
              opponentPower: opponent.combatPower,
              challengerPower: saveRef.current?.combatPower || 100
            })
          });
          if (res.ok) {
            const d = await res.json();
            commitSave(
              (prev) => ({
                ...prev,
                enhancementPoints: d.enhancementPoints ?? prev.enhancementPoints + (won ? 100 : 15),
                pvpWins: d.pvpWins ?? prev.pvpWins + (won ? 1 : 0),
                pvpLosses: d.pvpLosses ?? prev.pvpLosses + (won ? 0 : 1),
                pvpRating: d.pvpRating ?? prev.pvpRating + (won ? 22 : -10)
              }),
              true
            );
            return;
          }
        } catch {
          // Offline fallback
        }
        commitSave(
          (prev) => ({
            ...prev,
            enhancementPoints: prev.enhancementPoints + (won ? 100 : 15),
            pvpWins: prev.pvpWins + (won ? 1 : 0),
            pvpLosses: prev.pvpLosses + (won ? 0 : 1),
            pvpRating: Math.max(400, prev.pvpRating + (won ? 22 : -10))
          }),
          false
        );
      },
      onToast: pushToast,
      onQuestEvent: (kind, zoneId, amount) => bumpQuest(kind, zoneId, amount || 1)
    });
    engineRef.current = eng;
    return () => {
      eng.destroy();
      engineRef.current = null;
    };
  }, [Boolean(save), persistSave, pushToast, bumpQuest, commitSave]);

  // Pause engine movement while modal open
  useEffect(() => {
    engineRef.current?.setModalPaused(Boolean(modal));
  }, [modal]);

  // Periodic cloud auto-save every 20s
  useEffect(() => {
    if (!save) return;
    const t = setInterval(() => {
      if (saveRef.current) void persistSave(saveRef.current, true);
    }, 20_000);
    return () => clearInterval(t);
  }, [Boolean(save), persistSave]);

  // Global UI hotkeys (C, B/I, M, Esc)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape') setModal(null);
      else if (modal === 'create') return;
      else if (e.code === 'KeyC') setModal((m) => (m === 'character' ? null : 'character'));
      else if (e.code === 'KeyB' || e.code === 'KeyI') setModal((m) => (m === 'bag' ? null : 'bag'));
      else if (e.code === 'KeyM') setModal((m) => (m === 'world' ? null : 'world'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  const derived = useMemo(() => (save ? computeDerivedStats(save) : null), [save]);

  const handleCreateChar = (charName: string, classId: ClassId) => {
    const starter = createStarterSave(charName, classId);
    saveRef.current = starter;
    setSave(starter);
    setHud(makeInitialHud(starter));
    setModal(null);
    engineRef.current?.updateSave(starter);
    engineRef.current?.loadZone(starter.zoneId, true);
    void persistSave(starter, true);
    pushToast(`Welcome, ${starter.charName}! Open Bag (B) for your Supply Chest!`, 'epic');
  };

  const handleEquip = (itemId: string) => {
    commitSave((prev) => {
      const idx = prev.bag.findIndex((b) => b.id === itemId);
      if (idx < 0) return prev;
      const item = prev.bag[idx];
      if (!isGearItem(item)) return prev;
      if (prev.level < item.requiredLevel) {
        pushToast(`Requires Level ${item.requiredLevel}!`, 'warn');
        return prev;
      }
      const nextBag = [...prev.bag];
      nextBag.splice(idx, 1);
      const oldEq = prev.equipped[item.slot];
      if (oldEq) nextBag.push({ ...oldEq, isNew: false });
      const nextEq = { ...prev.equipped, [item.slot]: { ...item, isNew: false } };
      sfx.coin();
      pushToast(`Equipped ${item.name}!`, 'good');
      return { ...prev, bag: nextBag, equipped: nextEq };
    }, true);
  };

  const handleUnequip = (slot: EquipSlot) => {
    commitSave((prev) => {
      const eq = prev.equipped[slot];
      if (!eq) return prev;
      if (prev.bag.length >= 36) {
        pushToast('Bag is full!', 'warn');
        return prev;
      }
      const nextEq = { ...prev.equipped };
      delete nextEq[slot];
      return { ...prev, equipped: nextEq, bag: [...prev.bag, { ...eq, isNew: false }] };
    }, true);
  };

  const handleOpenChest = (itemId: string) => {
    commitSave((prev) => {
      const idx = prev.bag.findIndex((b) => b.id === itemId);
      if (idx < 0) return prev;
      const chest = prev.bag[idx];
      if (!isChestItem(chest)) return prev;
      const nextBag: BagItem[] = [...prev.bag];
      nextBag.splice(idx, 1);

      const count = Math.random() < 0.55 ? 2 : 1;
      const found: string[] = [];
      for (let i = 0; i < count; i++) {
        const rarity = rollRarity(25, chest.rarity);
        const gear = generateGearItem(Math.max(prev.level, chest.itemLevel), {
          rarity,
          classId: prev.classId,
          forceRelic: rarity === 'legendary' || rarity === 'mythic'
        });
        nextBag.push(gear);
        found.push(gear.name);
        if (['epic', 'legendary', 'mythic'].includes(gear.rarity)) {
          socketRef.current?.emit('loot:announce', { itemName: gear.name, rarity: gear.rarity, zoneId: prev.zoneId });
        }
      }
      if (Math.random() < 0.45) {
        const gem = createGemBagItem();
        nextBag.push(gem);
        found.push(gem.gem.name);
      }
      const jadeBonus = Math.round(15 * RARITY_META[chest.rarity].statMult);
      sfx.levelUp();
      pushToast(`Chest opened! Found: ${found.join(', ')} (+${jadeBonus} Jade)`, 'epic');
      return { ...prev, bag: nextBag.slice(0, 36), jade: prev.jade + jadeBonus };
    }, true);
    bumpQuest('open_chest', saveRef.current?.zoneId || 'homestead_outpost', 1);
  };

  const handleSocketGem = (gemBagId: string, targetGearId: string) => {
    commitSave((prev) => {
      const gIdx = prev.bag.findIndex((b) => b.id === gemBagId);
      if (gIdx < 0) return prev;
      const bagGem = prev.bag[gIdx];
      if (!isGemItem(bagGem)) return prev;
      const nextBag = [...prev.bag];
      const nextEq = { ...prev.equipped };
      let inserted = false;

      for (const [slot, item] of Object.entries(nextEq) as [EquipSlot, ReturnType<typeof generateGearItem>][]) {
        if (item && item.id === targetGearId && item.sockets.length < item.socketsMax) {
          nextEq[slot] = { ...item, sockets: [...item.sockets, bagGem.gem] };
          inserted = true;
          break;
        }
      }
      if (!inserted) {
        const bIdx = nextBag.findIndex((b) => b.id === targetGearId && isGearItem(b));
        if (bIdx >= 0) {
          const item = nextBag[bIdx];
          if (isGearItem(item) && item.sockets.length < item.socketsMax) {
            nextBag[bIdx] = { ...item, sockets: [...item.sockets, bagGem.gem] };
            inserted = true;
          }
        }
      }
      if (!inserted) return prev;
      nextBag.splice(gIdx, 1);
      sfx.coin();
      pushToast(`Socketed ${bagGem.gem.name}!`, 'good');
      return { ...prev, bag: nextBag, equipped: nextEq };
    }, true);
  };

  const handleSell = (itemId: string) => {
    commitSave((prev) => {
      const idx = prev.bag.findIndex((b) => b.id === itemId);
      if (idx < 0) return prev;
      const it = prev.bag[idx];
      const nextBag = [...prev.bag];
      nextBag.splice(idx, 1);
      sfx.coin();
      pushToast(`Sold for ${it.sellValue} Gold`, 'info');
      return { ...prev, bag: nextBag, gold: prev.gold + it.sellValue };
    }, false);
  };

  const handleSalvage = (itemId: string) => {
    commitSave((prev) => {
      const idx = prev.bag.findIndex((b) => b.id === itemId);
      if (idx < 0) return prev;
      const it = prev.bag[idx];
      if (!isGearItem(it)) return prev;
      const nextBag = [...prev.bag];
      nextBag.splice(idx, 1);
      const epGain = Math.max(8, Math.round(12 * RARITY_META[it.rarity].statMult));
      const goldGain = Math.round(it.sellValue * 0.45);
      sfx.coin();
      pushToast(`Salvaged ${it.name} (+${epGain} EP, +${goldGain}g)`, 'good');
      return { ...prev, bag: nextBag, enhancementPoints: prev.enhancementPoints + epGain, gold: prev.gold + goldGain };
    }, true);
  };

  const handleAllocateStat = (stat: 'might' | 'agility' | 'grit' | 'spirit' | 'luck') => {
    commitSave((prev) => {
      if (prev.statPoints <= 0) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints - 1,
        baseStats: { ...prev.baseStats, [stat]: (prev.baseStats[stat] || 10) + 1 }
      };
    }, false);
  };

  const handleRankUpSkill = (skillId: string) => {
    commitSave((prev) => {
      if (prev.skillPoints <= 0) return prev;
      return {
        ...prev,
        skillPoints: prev.skillPoints - 1,
        skillRanks: { ...prev.skillRanks, [skillId]: (prev.skillRanks[skillId] || 1) + 1 }
      };
    }, false);
  };

  const handleBreakthrough = () => {
    commitSave((prev) => {
      const cur = getCultivationStage(prev.realmIndex);
      const next = CULTIVATION_STAGES[prev.realmIndex + 1];
      if (!next || prev.qi < cur.qiRequired || prev.level < next.minLevel) return prev;
      sfx.levelUp();
      pushToast(`✦ Breakthrough! Reached ${next.label}!`, 'epic');
      return {
        ...prev,
        qi: prev.qi - cur.qiRequired,
        realmIndex: next.index,
        statPoints: prev.statPoints + 4,
        skillPoints: prev.skillPoints + 1
      };
    }, true);
    bumpQuest('breakthrough', saveRef.current?.zoneId || 'homestead_outpost', 1);
  };

  const handleClaimQuest = (questId: string) => {
    const q = FRONTIER_QUESTS.find((x) => x.id === questId);
    if (!q) return;
    commitSave((prev) => {
      const st = prev.quests[q.id];
      if (!st || st.claimed) return prev;
      const prog = q.kind === 'reach_level' ? Math.max(st.progress, prev.level) : st.progress;
      if (prog < q.targetCount) return prev;
      const nextBag = [...prev.bag];
      if (q.rewardChest && nextBag.length < 36) nextBag.push(createTreasureChest(prev.level + 2, q.rewardChest));
      let nextLvl = prev.level;
      let nextXp = prev.xp + q.rewardXp;
      let nextXpNeed = prev.xpToNext;
      let nextStatPts = prev.statPoints;
      let nextSkillPts = prev.skillPoints;
      while (nextXp >= nextXpNeed) {
        nextXp -= nextXpNeed;
        nextLvl++;
        nextXpNeed = Math.round(nextXpNeed * 1.24 + 55);
        nextStatPts += 5;
        if (nextLvl % 2 === 0) nextSkillPts++;
      }
      sfx.levelUp();
      pushToast(`Quest Claimed: ${q.title}!`, 'epic');
      return {
        ...prev,
        level: nextLvl,
        xp: nextXp,
        xpToNext: nextXpNeed,
        statPoints: nextStatPts,
        skillPoints: nextSkillPts,
        gold: prev.gold + q.rewardGold,
        jade: prev.jade + q.rewardJade,
        enhancementPoints: prev.enhancementPoints + q.rewardEp,
        bag: nextBag,
        quests: { ...prev.quests, [q.id]: { ...st, claimed: true } }
      };
    }, true);
  };

  const handleBuyChest = (rarity: Rarity, goldCost: number, jadeCost: number) => {
    commitSave((prev) => {
      if (prev.gold < goldCost || prev.jade < jadeCost) {
        pushToast('Not enough Gold or Spirit Jade!', 'warn');
        return prev;
      }
      if (prev.bag.length >= 36) {
        pushToast('Bag is full!', 'warn');
        return prev;
      }
      sfx.coin();
      pushToast(`Purchased ${RARITY_META[rarity].label} Supply Chest!`, 'good');
      return {
        ...prev,
        gold: prev.gold - goldCost,
        jade: prev.jade - jadeCost,
        bag: [...prev.bag, createTreasureChest(prev.level + 2, rarity)]
      };
    }, true);
  };

  const handleBuyGear = (slot: EquipSlot | undefined, rarity: Rarity, goldCost: number) => {
    commitSave((prev) => {
      if (prev.gold < goldCost) {
        pushToast('Not enough Gold!', 'warn');
        return prev;
      }
      if (prev.bag.length >= 36) {
        pushToast('Bag is full!', 'warn');
        return prev;
      }
      const gear = generateGearItem(prev.level, { slot, rarity, classId: prev.classId });
      sfx.coin();
      pushToast(`Bought ${gear.name}!`, 'good');
      return { ...prev, gold: prev.gold - goldCost, bag: [...prev.bag, gear] };
    }, false);
  };

  const handleBuyGem = (jadeCost: number) => {
    commitSave((prev) => {
      if (prev.jade < jadeCost) {
        pushToast('Not enough Spirit Jade!', 'warn');
        return prev;
      }
      if (prev.bag.length >= 36) {
        pushToast('Bag is full!', 'warn');
        return prev;
      }
      const gem = createGemBagItem();
      sfx.coin();
      pushToast(`Acquired ${gem.gem.name}!`, 'good');
      return { ...prev, jade: prev.jade - jadeCost, bag: [...prev.bag, gem] };
    }, false);
  };

  const handleRepairAll = () => {
    commitSave((prev) => {
      if (prev.gold < 40) {
        pushToast('Need 40 Gold to repair gear.', 'warn');
        return prev;
      }
      const nextEq = { ...prev.equipped };
      for (const [slot, item] of Object.entries(nextEq) as [EquipSlot, ReturnType<typeof generateGearItem>][]) {
        if (item) nextEq[slot] = { ...item, durability: item.maxDurability };
      }
      sfx.coin();
      pushToast('All equipped gear repaired to 100%!', 'good');
      return { ...prev, gold: prev.gold - 40, equipped: nextEq };
    }, false);
  };

  const handleCraft = (kind: keyof CharacterSave['consumables'], cost: Partial<MaterialCounts>, goldCost: number) => {
    commitSave((prev) => {
      if (prev.gold < goldCost) return prev;
      const mats = { ...prev.materials };
      for (const [k, req] of Object.entries(cost) as [keyof MaterialCounts, number][]) {
        if ((mats[k] || 0) < req) return prev;
        mats[k] -= req;
      }
      const yieldAmt = (kind === 'jerky' || kind === 'spiritDew' || kind === 'salve' ? 2 : 1);
      sfx.potion();
      pushToast(`Crafted ${yieldAmt}× ${kind}!`, 'good');
      return {
        ...prev,
        gold: prev.gold - goldCost,
        materials: mats,
        consumables: { ...prev.consumables, [kind]: (prev.consumables[kind] || 0) + yieldAmt }
      };
    }, false);
    bumpQuest('craft', saveRef.current?.zoneId || 'homestead_outpost', 1);
  };

  const handleEnhance = (slot: EquipSlot) => {
    commitSave((prev) => {
      const item = prev.equipped[slot];
      if (!item || item.enhanceLevel >= 15) return prev;
      const epCost = 20 + item.enhanceLevel * 18;
      const goldCost = 100 + item.enhanceLevel * 85;
      if (prev.enhancementPoints < epCost || prev.gold < goldCost) return prev;
      const nextItem = { ...item, enhanceLevel: item.enhanceLevel + 1 };
      sfx.levelUp();
      pushToast(`Enhanced ${nextItem.name} to +${nextItem.enhanceLevel}!`, 'epic');
      return {
        ...prev,
        enhancementPoints: prev.enhancementPoints - epCost,
        gold: prev.gold - goldCost,
        equipped: { ...prev.equipped, [slot]: nextItem }
      };
    }, true);
  };

  const handleReforge = (slot: EquipSlot) => {
    commitSave((prev) => {
      const item = prev.equipped[slot];
      if (!item || prev.gold < 180) return prev;
      const rerolled = generateGearItem(item.itemLevel, { slot, rarity: item.rarity, classId: prev.classId });
      const nextItem = {
        ...item,
        stats: rerolled.stats,
        elemType: item.slot === 'mainHand' ? rerolled.elemType : item.elemType,
        elemMin: item.slot === 'mainHand' ? rerolled.elemMin : item.elemMin,
        elemMax: item.slot === 'mainHand' ? rerolled.elemMax : item.elemMax
      };
      sfx.zap();
      pushToast(`Reforged stats on ${item.name}!`, 'good');
      return { ...prev, gold: prev.gold - 180, equipped: { ...prev.equipped, [slot]: nextItem } };
    }, true);
  };

  const handleSendChat = (text: string, channel: 'zone' | 'world') => {
    if (!save) return;
    socketRef.current?.emit('chat:send', {
      zoneId: channel === 'world' ? 'world' : save.zoneId,
      message: text
    });
  };

  const handleAcceptInvite = () => {
    if (!duelInvite) return;
    socketRef.current?.emit('duel:accept', { challengerUserId: duelInvite.challengerUserId });
    engineRef.current?.startDuel({
      userId: Number(duelInvite.challengerUserId) || -3,
      charName: duelInvite.challengerName,
      classId: duelInvite.challengerClass,
      level: duelInvite.challengerLevel,
      realmIndex: 0,
      combatPower: duelInvite.challengerPower,
      zoneId: duelInvite.zoneId,
      pvpWins: 0,
      pvpLosses: 0,
      pvpRating: 1000,
      online: true,
      equipped: {},
      baseStats: {}
    });
    setDuelInvite(null);
  };

  const handleTouchOverlayChange = useCallback((active: boolean) => {
    engineRef.current?.setTouchOverlayActive(active);
  }, []);

  if (booting) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#120f0b] text-amber-200">
        <div className="text-center space-y-2">
          <div className="text-xl font-black tracking-wide">Woodsman: Frontier Dao</div>
          <div className="text-xs text-stone-400">Loading your Manifest pioneer...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#120f0b]">
      {/* Fullscreen 2D Platformer Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* Screenshot-faithful HUD */}
      {save && derived && hud && (
        <HudOverlay
          save={save}
          derived={derived}
          hud={hud}
          messages={messages}
          onSendChat={handleSendChat}
          onOpenModal={(m) => setModal(m)}
          onSkillTrigger={(slotIdx) => engineRef.current?.triggerSkillSlot(slotIdx)}
          onConsumable={(k) => engineRef.current?.useConsumable(k)}
          onInteract={() => engineRef.current?.triggerInteract()}
          onTouchMove={(d) => engineRef.current?.setTouchMove(d)}
          onTouchClimb={(d) => engineRef.current?.setTouchClimb(d)}
          onTouchJump={() => engineRef.current?.triggerJump()}
          onTouchAttack={(active) => engineRef.current?.setTouchAttack(active)}
          onTouchOverlayChange={handleTouchOverlayChange}
        />
      )}

      {/* Toasts */}
      <div className="pointer-events-none fixed left-1/2 top-[max(3.5rem,env(safe-area-inset-top))] z-50 flex max-w-[92vw] -translate-x-1/2 flex-col items-center gap-1.5 px-2 text-center">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`hud-frame rounded-full px-3.5 py-1 text-xs font-bold shadow-xl ${
              t.tone === 'epic'
                ? 'border-amber-300 text-amber-200'
                : t.tone === 'good'
                  ? 'border-emerald-400 text-emerald-200'
                  : t.tone === 'warn'
                    ? 'border-rose-400 text-rose-200'
                    : 'text-stone-100'
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>

      {/* Incoming Duel Invite banner */}
      {duelInvite && (
        <div className="fixed right-3 top-36 z-50 wood-panel rounded-lg border-rose-400 p-3 text-xs space-y-2 shadow-2xl">
          <div className="font-black text-rose-200">⚔ Duel Challenge!</div>
          <div className="text-stone-200">
            <b>{duelInvite.challengerName}</b> (Lv.{duelInvite.challengerLevel}, ⚔ {duelInvite.challengerPower.toLocaleString()})
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleAcceptInvite} className="rounded bg-rose-600 px-3 py-1 font-black text-white">Accept</button>
            <button type="button" onClick={() => setDuelInvite(null)} className="rounded bg-stone-800 px-3 py-1 font-bold text-stone-300">Decline</button>
          </div>
        </div>
      )}

      {/* Modals */}
      {modal === 'create' && (
        <ClassSelectModal
          defaultName={save?.charName || defaultUserName}
          onConfirm={handleCreateChar}
          onCancel={save ? () => setModal(null) : undefined}
        />
      )}
      {modal === 'character' && save && derived && (
        <CharacterModal
          save={save}
          derived={derived}
          onAllocateStat={handleAllocateStat}
          onRankUpSkill={handleRankUpSkill}
          onBreakthrough={handleBreakthrough}
          onUnequip={handleUnequip}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'bag' && save && (
        <BagModal
          save={save}
          onEquip={handleEquip}
          onOpenChest={handleOpenChest}
          onSocketGem={handleSocketGem}
          onSell={handleSell}
          onSalvage={handleSalvage}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'shop' && save && (
        <ShopModal
          save={save}
          onBuyChest={handleBuyChest}
          onBuyGear={handleBuyGear}
          onBuyGem={handleBuyGem}
          onRepairAll={handleRepairAll}
          onCraft={handleCraft}
          onEnhance={handleEnhance}
          onReforge={handleReforge}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'world' && save && (
        <WorldModal
          save={save}
          zoneCounts={zoneCounts}
          myUserId={myUserId}
          onTravel={(zoneId) => engineRef.current?.loadZone(zoneId, true)}
          onClaimQuest={handleClaimQuest}
          onStartDuel={(opp) => engineRef.current?.startDuel(opp)}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'settings' && save && (
        <SettingsModal
          save={save}
          onlineStatus={onlineStatus}
          onUpdateSettings={(patch) => commitSave((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }), false)}
          onSaveNow={() => {
            if (saveRef.current) {
              void persistSave(saveRef.current, true);
              pushToast('Saved to Manifest cloud!', 'good');
            }
          }}
          onSwitchClass={() => setModal('create')}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
};
export default App;
