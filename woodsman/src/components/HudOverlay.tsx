import React, { useEffect, useState } from 'react';
import { BookOpen, MessageSquare, Send, Settings, Skull, Users, ChevronDown, ChevronUp, X } from 'lucide-react';
import { CharacterSave, ChatMessage, DerivedStats, HudLiveState } from '../types/game';
import { CLASSES } from '../data/classes';
import { getCultivationStage } from '../data/cultivation';
import { FRONTIER_DEVOTIONALS } from '../data/scripture';
import { getZone } from '../data/zones';
import {
  DockButtonIcon,
  EnhancementSparkIcon,
  GoldCoinIcon,
  PortraitSvg,
  SkillIcon,
  SpiritJadeIcon
} from './ItemIcons';
import { TouchControls } from './TouchControls';

interface HudOverlayProps {
  save: CharacterSave;
  derived: DerivedStats;
  hud: HudLiveState;
  messages: ChatMessage[];
  onSendChat: (text: string, channel: 'zone' | 'world') => void;
  onOpenModal: (modal: 'character' | 'bag' | 'world' | 'shop' | 'settings') => void;
  onSkillTrigger: (slotIndex: number) => void;
  onConsumable: (kind: 'jerky' | 'spiritDew' | 'salve' | 'steakBuff' | 'ginsengTea') => void;
  onInteract: () => void;
  onTouchMove: (dir: number) => void;
  onTouchClimb: (dir: number) => void;
  onTouchJump: () => void;
  onTouchAttack: (active: boolean) => void;
  onTouchOverlayChange: (active: boolean) => void;
}

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString();
}

function useViewport() {
  const [vp, setVp] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768
  }));

  useEffect(() => {
    const update = () => {
      setVp({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return vp;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  save,
  derived,
  hud,
  messages,
  onSendChat,
  onOpenModal,
  onSkillTrigger,
  onConsumable,
  onInteract,
  onTouchMove,
  onTouchClimb,
  onTouchJump,
  onTouchAttack,
  onTouchOverlayChange
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatChannel, setChatChannel] = useState<'zone' | 'world'>('zone');
  const [chatDraft, setChatDraft] = useState('');
  const [devotionalOpen, setDevotionalOpen] = useState(false);
  const [devotionalIdx, setDevotionalIdx] = useState(0);

  const vp = useViewport();
  const isCompact = vp.width < 768 || vp.height < 520;
  const isShortLandscape = vp.height < 520 && vp.width > vp.height;
  const isCoarse =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches));
  const showTouch =
    save.settings.touchControls === 'on' ||
    (save.settings.touchControls === 'auto' && isCoarse);
  const useMobileLayout = isCompact || showTouch;

  useEffect(() => {
    onTouchOverlayChange(showTouch);
  }, [showTouch, onTouchOverlayChange]);

  const cls = CLASSES[save.classId] || CLASSES.woodsman;
  const stage = getCultivationStage(save.realmIndex);
  const zone = getZone(hud.minimap.zoneId);
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const qiPct = Math.max(0, Math.min(100, Math.round((hud.qi / Math.max(1, hud.maxQi)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((save.xp / Math.max(1, save.xpToNext)) * 100)));
  const hasNewBag = save.bag.some((b) => b.isNew);
  const dockIconSize = isCompact ? 26 : 32;
  const orbSizeClass = isCompact ? 'h-11 w-11' : 'h-14 w-14';

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = chatDraft.trim();
    if (!t) return;
    onSendChat(t, chatChannel);
    setChatDraft('');
  };

  const renderChatBody = () => (
    <div className="wood-panel flex flex-col rounded-md p-2 text-[11px]">
      <div className="mb-1 flex items-center justify-between gap-1">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setChatChannel('zone')}
            className={`rounded px-2 py-0.5 text-[10px] font-bold ${chatChannel === 'zone' ? 'bg-amber-600 text-white' : 'bg-black/40 text-stone-300'}`}
          >
            Zone
          </button>
          <button
            type="button"
            onClick={() => setChatChannel('world')}
            className={`rounded px-2 py-0.5 text-[10px] font-bold ${chatChannel === 'world' ? 'bg-sky-600 text-white' : 'bg-black/40 text-stone-300'}`}
          >
            World
          </button>
        </div>
        {useMobileLayout && (
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            className="rounded p-0.5 text-stone-300 hover:bg-white/10 hover:text-white"
            aria-label="Close chat"
          >
            <X size={13} />
          </button>
        )}
      </div>
      <div className="mb-1.5 h-28 overflow-y-auto space-y-0.5 rounded bg-black/45 p-1.5">
        {messages.length === 0 ? (
          <div className="text-[10px] italic text-stone-400">No messages yet. Say hello to fellow pioneers!</div>
        ) : (
          messages.slice(-25).map((m) => (
            <div
              key={m.id}
              className={`break-words leading-snug ${
                m.msg_type === 'loot'
                  ? 'font-semibold text-amber-300'
                  : m.msg_type === 'system'
                    ? 'italic text-emerald-300'
                    : 'text-stone-100'
              }`}
            >
              {m.msg_type === 'chat' && (
                <span className="font-bold text-sky-300">
                  {m.zone_id === 'world' ? '[W] ' : ''}
                  {m.char_name}:{' '}
                </span>
              )}
              {m.message}
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleChatSubmit} className="flex gap-1">
        <input
          value={chatDraft}
          onChange={(e) => setChatDraft(e.target.value)}
          placeholder={`Message ${chatChannel}...`}
          maxLength={220}
          className="min-w-0 flex-1 rounded border border-amber-700/60 bg-black/60 px-2 py-1 text-[11px] text-amber-50 outline-none focus:border-amber-400"
        />
        <button type="submit" className="rounded bg-amber-600 px-2 text-white hover:bg-amber-500">
          <Send size={12} />
        </button>
      </form>
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* TOP BAR */}
      <div className="safe-top safe-x flex items-start justify-between gap-1.5 px-1.5 sm:px-3 sm:pt-3">
        {/* TOP-LEFT: Portrait, Level, Name, Power, Gold/Jade, Buffs, Combo */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start gap-1.5 sm:gap-2">
            {/* Framed Portrait + level badge */}
            <button
              type="button"
              onClick={() => onOpenModal('character')}
              className={`relative shrink-0 overflow-visible rounded-lg border-2 border-amber-400 bg-stone-950 shadow-lg transition hover:brightness-110 ${
                isCompact ? 'h-11 w-11' : 'h-16 w-16'
              }`}
              title="Open Character & Dao Cultivation (C)"
            >
              <div className="h-full w-full overflow-hidden rounded-md">
                <PortraitSvg classId={save.classId} size={isCompact ? 44 : 64} />
              </div>
              <span
                className={`absolute -bottom-1 -left-1 flex items-center justify-center rounded-full border-2 border-amber-300 bg-stone-950 px-1 font-black text-amber-100 shadow ${
                  isCompact ? 'h-5 min-w-[20px] text-[10px]' : 'h-6 min-w-[24px] text-[11px]'
                }`}
              >
                {save.level}
              </span>
            </button>

            <div className="flex min-w-0 flex-col gap-0.5 pt-0.5 sm:gap-1">
              {/* Name + Currency pills */}
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                <div className={`hud-frame flex items-center gap-1 rounded-md ${isCompact ? 'px-1.5 py-0.5' : 'px-2.5 py-0.5'}`}>
                  <span
                    className={`truncate font-extrabold tracking-wide text-amber-100 text-shadow-ink ${
                      isCompact ? 'max-w-[110px] text-[11px]' : 'text-sm'
                    }`}
                  >
                    {save.charName}
                  </span>
                </div>
                <div className={`hud-frame flex items-center gap-1 rounded-full font-bold text-amber-200 ${isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'}`}>
                  <GoldCoinIcon size={isCompact ? 12 : 14} />
                  <span>{fmtCompact(save.gold)}</span>
                </div>
                <div className={`hud-frame flex items-center gap-1 rounded-full font-bold text-sky-200 ${isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'}`}>
                  <SpiritJadeIcon size={isCompact ? 12 : 14} />
                  <span>{fmtCompact(save.jade)}</span>
                </div>
                {!isCompact && (
                  <div className="hud-frame hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-purple-200 sm:flex" title="Enhancement Points">
                    <EnhancementSparkIcon size={13} />
                    <span>{fmtCompact(save.enhancementPoints)} EP</span>
                  </div>
                )}
              </div>

              {/* Power & Dao Realm row */}
              <div className="flex flex-wrap items-center gap-1.5 pl-0.5 sm:gap-2">
                <span className={`font-black tracking-tight text-amber-300 text-shadow-ink ${isCompact ? 'text-[10.5px]' : 'text-sm'}`}>
                  ⚔ {fmtCompact(derived.combatPower)}
                </span>
                <span className={`truncate rounded border border-emerald-500/35 bg-black/55 font-semibold text-emerald-300 ${isCompact ? 'max-w-[125px] px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'}`}>
                  {stage.realmName} • {stage.subStage}
                </span>
              </div>
            </div>
          </div>

          {/* Active buffs row */}
          {hud.activeBuffs.length > 0 && (
            <div className="flex flex-wrap gap-1 pl-0.5">
              {hud.activeBuffs.map((b) => (
                <span
                  key={b.id}
                  className={`rounded border bg-black/70 px-1.5 py-0.5 font-bold shadow ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}
                  style={{ borderColor: b.color, color: b.color }}
                >
                  {b.label} {b.remaining}s
                </span>
              ))}
            </div>
          )}

          {/* Combo + DMG Callout */}
          {hud.comboCount > 0 && (
            <div className="select-none pl-0.5 pt-0.5 sm:pt-1">
              <div className="flex items-baseline gap-1">
                <span className={`font-black italic text-amber-300 text-shadow-ink ${isCompact ? 'text-xl' : 'text-3xl'}`}>
                  {hud.comboCount}
                </span>
                <span className={`font-extrabold uppercase tracking-wider text-orange-200 text-shadow-ink ${isCompact ? 'text-[10px]' : 'text-xs'}`}>
                  Combo
                </span>
              </div>
              <div className={`font-bold text-amber-100/90 text-shadow-ink ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
                DMG {fmtCompact(hud.comboDamage)}
              </div>
            </div>
          )}
        </div>

        {/* TOP-CENTER: Boss or Duel HP bar (desktop) */}
        {hud.bossBar && (
          <div className="pointer-events-none hidden max-w-md flex-1 flex-col items-center px-2 md:flex">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-black tracking-wide text-amber-100 text-shadow-ink">
              <Skull size={14} className={hud.bossBar.isDuel ? 'text-rose-400' : 'text-amber-400'} />
              <span>{hud.bossBar.name}</span>
            </div>
            <div className="relative h-4 w-full overflow-hidden rounded-full border-2 border-amber-500/90 bg-black/80 shadow-lg">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%`,
                  background: hud.bossBar.isDuel
                    ? 'linear-gradient(90deg, #9f1239, #fb7185)'
                    : 'linear-gradient(90deg, #b91c1c, #f97316)'
                }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white text-shadow-ink">
                {fmtCompact(hud.bossBar.hp)} / {fmtCompact(hud.bossBar.maxHp)}
              </span>
            </div>
          </div>
        )}

        {/* TOP-RIGHT: Zone Title + Chat (mobile) + Circular Minimap + Settings Gear */}
        <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => onOpenModal('world')}
            className={`truncate text-right font-extrabold tracking-wide text-amber-100 hover:text-amber-300 text-shadow-ink ${
              isCompact ? 'max-w-[100px] text-[10px]' : 'max-w-none text-xs'
            }`}
            title="Open World Map & Fast Travel (M)"
          >
            {zone.name}
          </button>

          <div className="flex items-end gap-1">
            <button
              type="button"
              onClick={() => setDevotionalOpen(true)}
              className="hud-frame flex h-7 w-7 items-center justify-center rounded-full text-amber-300 hover:border-amber-300 hover:text-amber-100"
              title="Campfire Scripture & Trail Moral"
              aria-label="Campfire Scripture & Trail Moral"
            >
              <BookOpen size={13} />
            </button>
            {useMobileLayout && (
              <button
                type="button"
                onClick={() => setChatOpen((v) => !v)}
                className="hud-frame relative flex h-7 w-7 items-center justify-center rounded-full text-amber-200 hover:border-amber-300 hover:text-white"
                title="Toggle Chat"
                aria-label="Toggle Chat"
              >
                <MessageSquare size={13} />
                {messages.length > 0 && !chatOpen && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-black bg-sky-400" />
                )}
              </button>
            )}

            <div className="relative">
              {/* Circular radar minimap */}
              <button
                type="button"
                onClick={() => onOpenModal('world')}
                className={`relative overflow-hidden rounded-full border-[3px] border-amber-500 bg-stone-950/90 shadow-xl transition hover:border-amber-300 ${
                  isCompact ? 'h-[64px] w-[64px]' : 'h-28 w-28'
                }`}
                title="Click to open World Map & Multiplayer"
              >
                <svg viewBox="0 0 100 100" className="h-full w-full">
                  <circle cx="50" cy="50" r="49" fill="#1e2a23" />
                  <circle cx="50" cy="50" r="36" fill="none" stroke="#3c5244" strokeWidth="0.6" strokeDasharray="3 3" />
                  <line x1="5" y1="68" x2="95" y2="68" stroke="#6c5a3e" strokeWidth="2.5" />
                  {hud.minimap.platforms.map((p, idx) => (
                    <line
                      key={idx}
                      x1={(p.x / hud.minimap.width) * 90 + 5}
                      y1={(p.y / hud.minimap.height) * 62 + 12}
                      x2={((p.x + p.w) / hud.minimap.width) * 90 + 5}
                      y2={(p.y / hud.minimap.height) * 62 + 12}
                      stroke="#98825a"
                      strokeWidth="2"
                    />
                  ))}
                  {hud.minimap.portals.map((pt, idx) => (
                    <circle
                      key={`p${idx}`}
                      cx={(pt.x / hud.minimap.width) * 90 + 5}
                      cy={(pt.y / hud.minimap.height) * 62 + 12}
                      r="3.2"
                      fill="#c084fc"
                      stroke="#1b0e29"
                      strokeWidth="1"
                    />
                  ))}
                  {hud.minimap.remotes.map((r, idx) => (
                    <circle
                      key={`r${idx}`}
                      cx={(r.x / hud.minimap.width) * 90 + 5}
                      cy={(r.y / hud.minimap.height) * 62 + 12}
                      r="3"
                      fill="#38bdf8"
                      stroke="#0c2638"
                      strokeWidth="0.8"
                    />
                  ))}
                  {hud.minimap.boss && hud.minimap.boss.alive && (
                    <circle
                      cx={(hud.minimap.boss.x / hud.minimap.width) * 90 + 5}
                      cy={(hud.minimap.boss.y / hud.minimap.height) * 62 + 12}
                      r="4.2"
                      fill="#ef4444"
                      stroke="#fef08a"
                      strokeWidth="1"
                    />
                  )}
                  {hud.minimap.duelRival && (
                    <circle
                      cx={(hud.minimap.duelRival.x / hud.minimap.width) * 90 + 5}
                      cy={(hud.minimap.duelRival.y / hud.minimap.height) * 62 + 12}
                      r="4.2"
                      fill="#fb7185"
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                  )}
                  <circle
                    cx={(hud.minimap.playerX / hud.minimap.width) * 90 + 5}
                    cy={(hud.minimap.playerY / hud.minimap.height) * 62 + 12}
                    r="4"
                    fill="#4ade80"
                    stroke="#0b1f12"
                    strokeWidth="1.2"
                  />
                </svg>
                <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-full bg-black/75 font-bold text-sky-300 ${isCompact ? 'px-1 py-0 text-[8px]' : 'bottom-1 px-1.5 py-0.5 text-[9px]'}`}>
                  <Users size={isCompact ? 8 : 9} /> {hud.onlineCount}
                </span>
              </button>

              {/* Gear Settings Button anchored cleanly inside screen bounds */}
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                className={`hud-frame absolute flex items-center justify-center rounded-full text-amber-200 transition hover:border-amber-300 hover:text-white ${
                  isCompact ? 'bottom-0 right-0 h-7 w-7' : '-bottom-1.5 -right-1 h-8 w-8'
                }`}
                title="Settings"
                aria-label="Settings"
              >
                <Settings size={isCompact ? 13 : 16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / touch chat drawer positioned below top bar so it never collides with thumbstick */}
      {useMobileLayout && chatOpen && (
        <div className="pointer-events-auto fixed left-2 top-20 z-30 w-64 max-w-[88vw]">
          {renderChatBody()}
        </div>
      )}

      {/* Mobile boss bar */}
      {hud.bossBar && (
        <div className="pointer-events-none mx-auto -mt-1 w-11/12 max-w-xs md:hidden">
          <div className="relative h-4 overflow-hidden rounded-full border border-amber-500/80 bg-black/80">
            <div
              className="h-full"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%`,
                background: 'linear-gradient(90deg, #b91c1c, #f97316)'
              }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9.5px] font-black text-white text-shadow-ink">
              {hud.bossBar.name}: {fmtCompact(hud.bossBar.hp)}
            </span>
          </div>
        </div>
      )}

      {/* MIDDLE-BOTTOM: Interact Prompt + Touch Controls OR Desktop Chat */}
      <div className="mt-auto flex flex-col gap-1.5 pb-1">
        {hud.prompt && (
          <div className="pointer-events-auto mx-auto px-2">
            <button
              type="button"
              onClick={onInteract}
              onPointerDown={(e) => {
                if (showTouch) {
                  e.preventDefault();
                  onInteract();
                }
              }}
              className="hud-frame flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold text-amber-100 shadow-lg hover:border-amber-300 animate-pulse"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-500 text-[10px] font-black text-black">
                {hud.prompt.key}
              </span>
              <span>{hud.prompt.label}</span>
            </button>
          </div>
        )}

        {showTouch ? (
          <div className="safe-x px-2 pb-1">
            <TouchControls
              skills={cls.skills}
              cooldowns={hud.cooldowns}
              qi={hud.qi}
              consumables={save.consumables}
              compact={isShortLandscape || vp.width < 400}
              onTouchMove={onTouchMove}
              onTouchClimb={onTouchClimb}
              onTouchJump={onTouchJump}
              onTouchAttack={onTouchAttack}
              onSkillTrigger={onSkillTrigger}
              onConsumable={onConsumable}
            />
          </div>
        ) : !isCompact ? (
          <div className="flex items-end justify-between gap-2 px-3">
            {/* Desktop collapsible chat panel (left side) */}
            <div className="pointer-events-auto flex w-72 max-w-[60vw] flex-col">
              <button
                type="button"
                onClick={() => setChatOpen((v) => !v)}
                className="hud-frame inline-flex w-fit items-center gap-1.5 rounded-t-md px-2.5 py-1 text-[10.5px] font-bold text-amber-200 hover:border-amber-300"
              >
                <MessageSquare size={12} />
                <span>Chat ({messages.length})</span>
                {chatOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
              </button>
              {chatOpen && renderChatBody()}
            </div>
          </div>
        ) : null}
      </div>

      {/* BOTTOM DOCK */}
      <div className="pointer-events-auto relative flex w-full max-w-full flex-col">
        {/* Desktop mini consumables strip floating left above Character/Bag */}
        {!showTouch && !isCompact && (
          <div className="flex items-end justify-start gap-1.5 px-3 pb-1">
            {([
              { k: 'jerky' as const, key: '7', label: 'Jerky', color: '#f87171', emoji: '🥩' },
              { k: 'spiritDew' as const, key: '8', label: 'Dew', color: '#38bdf8', emoji: '💧' },
              { k: 'salve' as const, key: '9', label: 'Salve', color: '#34d399', emoji: '🌿' }
            ]).map((c) => (
              <button
                key={c.k}
                type="button"
                onClick={() => onConsumable(c.k)}
                title={`${c.label} (${c.key})`}
                className="hud-frame relative flex h-9 w-9 items-center justify-center rounded-md text-base transition hover:border-amber-300"
              >
                <span>{c.emoji}</span>
                <span className="absolute -left-0.5 -top-0.5 rounded bg-black/85 px-1 text-[8px] font-bold text-amber-200">
                  {c.key}
                </span>
                <span className="absolute -bottom-0.5 -right-0.5 rounded bg-black/90 px-1 text-[8.5px] font-black" style={{ color: c.color }}>
                  {save.consumables[c.k] || 0}
                </span>
              </button>
            ))}
          </div>
        )}

        {useMobileLayout ? (
          /* Mobile / Touch non-overflowing bottom dock */
          <div className="dock-bar safe-bottom safe-x flex w-full max-w-full flex-col overflow-hidden">
            {/* Compact skill strip when touch controls are explicitly disabled on a narrow screen */}
            {isCompact && !showTouch && (
              <div className="mx-auto grid w-full max-w-xs grid-cols-6 gap-1 px-2 pt-1.5">
                {cls.skills.map((sk, idx) => {
                  const cd = hud.cooldowns[sk.id] || 0;
                  const onCd = cd > 0;
                  const lowQi = hud.qi < sk.qiCost;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => onSkillTrigger(idx)}
                      title={`${sk.name} (${idx + 1})`}
                      className={`relative aspect-square w-full overflow-hidden rounded border-2 bg-stone-950 ${
                        onCd || lowQi ? 'border-stone-600 opacity-75' : 'border-amber-400/90'
                      }`}
                    >
                      <SkillIcon iconKey={sk.iconKey} color={sk.color} size={32} />
                      <span className="absolute left-0.5 top-0 text-[8px] font-black text-amber-200 text-shadow-ink">
                        {idx + 1}
                      </span>
                      {onCd && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-[9px] font-black text-white">
                          {cd.toFixed(1)}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Slim full-width XP bar across top of dock */}
            <div className="px-2 pt-1">
              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-amber-500/70 bg-black/80">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${xpPct}%`,
                    background: 'linear-gradient(90deg, #16a34a, #84cc16)'
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black leading-none text-white text-shadow-ink">
                  Lv.{save.level} • {xpPct}%
                </span>
              </div>
            </div>

            {/* Single compact dock row: Character, Bag, HP Orb, Qi Orb, Gameplay, Shop */}
            <div className="flex w-full items-center justify-around gap-1 px-1 py-1">
              <button
                type="button"
                onClick={() => onOpenModal('character')}
                className="relative flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Character, Stats & Dao Breakthrough (C)"
              >
                <DockButtonIcon kind="character" size={dockIconSize} />
                <span className="text-[9px] font-bold text-amber-100 text-shadow-ink">Char</span>
                {save.statPoints > 0 && (
                  <span className="absolute right-0.5 top-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-[8px] font-black text-black">
                    !
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenModal('bag')}
                className="relative flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Inventory Bag & Treasure Chests (B)"
              >
                <DockButtonIcon kind="bag" size={dockIconSize} />
                <span className="text-[9px] font-bold text-amber-100 text-shadow-ink">Bag</span>
                {hasNewBag && (
                  <span className="absolute right-1 top-0 h-2 w-2 rounded-full border border-black bg-emerald-400" />
                )}
              </button>

              <div className={`orb-shell shrink-0 ${orbSizeClass}`}>
                <div
                  className="orb-liquid-hp absolute bottom-0 left-0 right-0 transition-all duration-150"
                  style={{ height: `${hpPct}%` }}
                />
                <div className="orb-gloss pointer-events-none absolute inset-0" />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10.5px] font-black text-white text-shadow-ink">{hpPct}%</span>
                  <span className="text-[7.5px] font-bold leading-none text-rose-100/90 text-shadow-ink">HP</span>
                </div>
              </div>

              <div className={`orb-shell shrink-0 ${orbSizeClass}`}>
                <div
                  className="orb-liquid-qi absolute bottom-0 left-0 right-0 transition-all duration-150"
                  style={{ height: `${qiPct}%` }}
                />
                <div className="orb-gloss pointer-events-none absolute inset-0" />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10.5px] font-black text-white text-shadow-ink">{qiPct}%</span>
                  <span className="text-[7.5px] font-bold leading-none text-sky-100/90 text-shadow-ink">Qi</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenModal('world')}
                className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Zones, Quests, Multiplayer & Duels (M)"
              >
                <DockButtonIcon kind="gameplay" size={dockIconSize} />
                <span className="text-[9px] font-bold text-amber-100 text-shadow-ink">World</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenModal('shop')}
                className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Outfitter, Campfire Cook & Dao Forge"
              >
                <DockButtonIcon kind="shop" size={dockIconSize} />
                <span className="text-[9px] font-bold text-amber-100 text-shadow-ink">Shop</span>
              </button>
            </div>
          </div>
        ) : (
          /* Desktop Dock Bar (preserved) */
          <div className="dock-bar safe-bottom flex w-full max-w-full items-end justify-center gap-3 overflow-hidden px-4 pt-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('character')}
                className="relative flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Character, Stats & Dao Breakthrough (C)"
              >
                <DockButtonIcon kind="character" size={32} />
                <span className="text-[10.5px] font-bold text-amber-100 text-shadow-ink">Character</span>
                {save.statPoints > 0 && (
                  <span className="absolute right-1 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-black">
                    !
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('bag')}
                className="relative flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Inventory Bag & Treasure Chests (B)"
              >
                <DockButtonIcon kind="bag" size={32} />
                <span className="text-[10.5px] font-bold text-amber-100 text-shadow-ink">Bag</span>
                {hasNewBag && (
                  <span className="absolute right-1 top-0 h-2.5 w-2.5 rounded-full border border-black bg-emerald-400" />
                )}
              </button>
            </div>

            <div className="orb-shell -mt-6 h-[76px] w-[76px] shrink-0">
              <div
                className="orb-liquid-hp absolute bottom-0 left-0 right-0 transition-all duration-150"
                style={{ height: `${hpPct}%` }}
              />
              <div className="orb-gloss pointer-events-none absolute inset-0" />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-black text-white text-shadow-ink">{hpPct}%</span>
                <span className="text-[9px] font-bold text-rose-100/90 text-shadow-ink">
                  {fmtCompact(hud.hp)}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-1.5">
                {cls.skills.map((sk, idx) => {
                  const cd = hud.cooldowns[sk.id] || 0;
                  const onCd = cd > 0;
                  const lowQi = hud.qi < sk.qiCost;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => onSkillTrigger(idx)}
                      title={`${sk.name} (${idx + 1})\n${sk.description}\nQi: ${sk.qiCost} • CD: ${sk.cooldown}s`}
                      className={`relative h-11 w-11 overflow-hidden rounded border-2 bg-stone-950 transition ${
                        onCd || lowQi ? 'border-stone-600 opacity-75' : 'border-amber-400/90 hover:scale-105 hover:border-amber-200'
                      }`}
                    >
                      <SkillIcon iconKey={sk.iconKey} color={sk.color} size={40} />
                      <span className="absolute left-0.5 top-0 text-[8.5px] font-black text-amber-200 text-shadow-ink">
                        {idx + 1}
                      </span>
                      {onCd && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] font-black text-white">
                          {cd.toFixed(1)}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-amber-500/70 bg-black/80">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${xpPct}%`,
                    background: 'linear-gradient(90deg, #16a34a, #84cc16)'
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black leading-none text-white text-shadow-ink">
                  {xpPct}%
                </span>
              </div>
            </div>

            <div className="orb-shell -mt-6 h-[76px] w-[76px] shrink-0">
              <div
                className="orb-liquid-qi absolute bottom-0 left-0 right-0 transition-all duration-150"
                style={{ height: `${qiPct}%` }}
              />
              <div className="orb-gloss pointer-events-none absolute inset-0" />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-black text-white text-shadow-ink">{qiPct}%</span>
                <span className="text-[9px] font-bold text-sky-100/90 text-shadow-ink">
                  {fmtCompact(hud.qi)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('world')}
                className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Zones, Quests, Multiplayer & Duels (M)"
              >
                <DockButtonIcon kind="gameplay" size={32} />
                <span className="text-[10.5px] font-bold text-amber-100 text-shadow-ink">Gameplay</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('shop')}
                className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
                title="Outfitter, Campfire Cook & Dao Forge"
              >
                <DockButtonIcon kind="shop" size={32} />
                <span className="text-[10.5px] font-bold text-amber-100 text-shadow-ink">Shop</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Campfire Scripture & Frontier Moral Modal */}
      {devotionalOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDevotionalOpen(false)}
        >
          <div
            className="wood-panel w-full max-w-md rounded-2xl border-2 border-amber-500/70 p-5 text-left text-amber-50 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                📖 Campfire Devotional
              </span>
              <span className="text-[10px] font-bold text-stone-300">
                {FRONTIER_DEVOTIONALS[devotionalIdx].reference}
              </span>
            </div>
            <h3 className="text-lg font-black text-amber-200">
              {FRONTIER_DEVOTIONALS[devotionalIdx].virtue}
            </h3>
            <blockquote className="rounded-xl border border-amber-500/35 bg-black/45 p-3 text-xs italic text-amber-100 leading-relaxed">
              “{FRONTIER_DEVOTIONALS[devotionalIdx].verse}”
            </blockquote>
            <p className="text-xs text-stone-200 leading-relaxed">
              {FRONTIER_DEVOTIONALS[devotionalIdx].moral}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDevotionalIdx((i) => (i + 1) % FRONTIER_DEVOTIONALS.length)}
                className="flex-1 rounded-lg border border-amber-500/50 bg-stone-900 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-stone-800"
              >
                Next Verse →
              </button>
              <a
                href="/bible"
                className="rounded-lg border border-sky-400/50 bg-stone-900 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-stone-800"
              >
                Open Bible ↗
              </a>
              <button
                type="button"
                onClick={() => setDevotionalOpen(false)}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-black text-white hover:bg-amber-500"
              >
                Back to Trail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
