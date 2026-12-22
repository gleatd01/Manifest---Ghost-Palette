import React, { useState } from 'react';
import { MessageSquare, Send, Settings, Skull, Users, ChevronDown, ChevronUp } from 'lucide-react';
import { CharacterSave, ChatMessage, DerivedStats, HudLiveState } from '../types/game';
import { CLASSES } from '../data/classes';
import { getCultivationStage } from '../data/cultivation';
import { getZone } from '../data/zones';
import {
  DockButtonIcon,
  EnhancementSparkIcon,
  GoldCoinIcon,
  PortraitSvg,
  SkillIcon,
  SpiritJadeIcon
} from './ItemIcons';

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
}

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString();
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
  onTouchJump
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatChannel, setChatChannel] = useState<'zone' | 'world'>('zone');
  const [chatDraft, setChatDraft] = useState('');

  const cls = CLASSES[save.classId] || CLASSES.woodsman;
  const stage = getCultivationStage(save.realmIndex);
  const zone = getZone(hud.minimap.zoneId);
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const qiPct = Math.max(0, Math.min(100, Math.round((hud.qi / Math.max(1, hud.maxQi)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((save.xp / Math.max(1, save.xpToNext)) * 100)));
  const hasNewBag = save.bag.some((b) => b.isNew);
  const isTouch =
    save.settings.touchControls === 'on' ||
    (save.settings.touchControls === 'auto' && typeof window !== 'undefined' && 'ontouchstart' in window);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = chatDraft.trim();
    if (!t) return;
    onSendChat(t, chatChannel);
    setChatDraft('');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 p-2 sm:p-3">
        {/* TOP-LEFT: Portrait, Level, Name, Power, Gold/Jade, Buffs, Combo */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-start gap-2">
            {/* Framed Portrait + level badge */}
            <button
              type="button"
              onClick={() => onOpenModal('character')}
              className="relative h-14 w-14 shrink-0 overflow-visible rounded-lg border-2 border-amber-400 bg-stone-950 shadow-lg transition hover:brightness-110 sm:h-16 sm:w-16"
              title="Open Character & Dao Cultivation (C)"
            >
              <div className="h-full w-full overflow-hidden rounded-md">
                <PortraitSvg classId={save.classId} size={64} />
              </div>
              <span className="absolute -bottom-1.5 -left-1.5 flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-amber-300 bg-stone-950 px-1 text-[11px] font-black text-amber-100 shadow">
                {save.level}
              </span>
            </button>

            <div className="flex flex-col gap-1 pt-0.5">
              {/* Name + Currency pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="hud-frame flex items-center gap-1.5 rounded-md px-2.5 py-0.5">
                  <span className="text-xs font-extrabold tracking-wide text-amber-100 sm:text-sm text-shadow-ink">
                    {save.charName}
                  </span>
                </div>
                <div className="hud-frame flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  <GoldCoinIcon size={14} />
                  <span>{fmtCompact(save.gold)}</span>
                </div>
                <div className="hud-frame flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-sky-200">
                  <SpiritJadeIcon size={14} />
                  <span>{fmtCompact(save.jade)}</span>
                </div>
                <div className="hud-frame hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-purple-200 sm:flex" title="Enhancement Points">
                  <EnhancementSparkIcon size={13} />
                  <span>{fmtCompact(save.enhancementPoints)} EP</span>
                </div>
              </div>

              {/* Power & Dao Realm row */}
              <div className="flex flex-wrap items-center gap-2 pl-0.5">
                <span className="text-xs font-black tracking-tight text-amber-300 text-shadow-ink sm:text-sm">
                  ⚔ {fmtCompact(derived.combatPower)}
                </span>
                <span className="rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/35">
                  {stage.realmName} • {stage.subStage}
                </span>
              </div>
            </div>
          </div>

          {/* Active buffs row */}
          {hud.activeBuffs.length > 0 && (
            <div className="flex flex-wrap gap-1 pl-1">
              {hud.activeBuffs.map((b) => (
                <span
                  key={b.id}
                  className="rounded border bg-black/70 px-1.5 py-0.5 text-[10px] font-bold shadow"
                  style={{ borderColor: b.color, color: b.color }}
                >
                  {b.label} {b.remaining}s
                </span>
              ))}
            </div>
          )}

          {/* Combo + DMG Callout matching Screenshot 1 */}
          {hud.comboCount > 0 && (
            <div className="pl-1 pt-1 select-none">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black italic text-amber-300 text-shadow-ink sm:text-3xl">
                  {hud.comboCount}
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-orange-200 text-shadow-ink">
                  Combo
                </span>
              </div>
              <div className="text-[11px] font-bold text-amber-100/90 text-shadow-ink">
                DMG {fmtCompact(hud.comboDamage)}
              </div>
            </div>
          )}
        </div>

        {/* TOP-CENTER: Boss or Duel HP bar */}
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

        {/* TOP-RIGHT: Zone Title + Circular Minimap + Settings Gear */}
        <div className="pointer-events-auto flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => onOpenModal('world')}
            className="text-right text-[11px] font-extrabold tracking-wide text-amber-100 hover:text-amber-300 text-shadow-ink sm:text-xs"
            title="Open World Map & Fast Travel (M)"
          >
            {zone.name}
          </button>

          <div className="relative">
            {/* Circular radar minimap */}
            <button
              type="button"
              onClick={() => onOpenModal('world')}
              className="relative h-24 w-24 overflow-hidden rounded-full border-[3px] border-amber-500 bg-stone-950/90 shadow-xl transition hover:border-amber-300 sm:h-28 sm:w-28"
              title="Click to open World Map & Multiplayer"
            >
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <circle cx="50" cy="50" r="49" fill="#1e2a23" />
                <circle cx="50" cy="50" r="36" fill="none" stroke="#3c5244" strokeWidth="0.6" strokeDasharray="3 3" />
                {/* Ground line */}
                <line x1="5" y1="68" x2="95" y2="68" stroke="#6c5a3e" strokeWidth="2.5" />
                {/* Platforms */}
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
                {/* Portals */}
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
                {/* Remote players */}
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
                {/* Boss horned skull marker */}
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
                {/* Duel rival marker */}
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
                {/* Local player green dot */}
                <circle
                  cx={(hud.minimap.playerX / hud.minimap.width) * 90 + 5}
                  cy={(hud.minimap.playerY / hud.minimap.height) * 62 + 12}
                  r="4"
                  fill="#4ade80"
                  stroke="#0b1f12"
                  strokeWidth="1.2"
                />
              </svg>
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-full bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                <Users size={9} /> {hud.onlineCount}
              </span>
            </button>

            {/* Gear Settings Button tucked bottom-right matching Screenshot 1 */}
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="hud-frame absolute -bottom-1.5 -right-1 flex h-8 w-8 items-center justify-center rounded-full text-amber-200 transition hover:text-white hover:border-amber-300"
              title="Settings"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile boss bar */}
      {hud.bossBar && (
        <div className="pointer-events-none mx-auto -mt-2 w-11/12 max-w-xs md:hidden">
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

      {/* MIDDLE-BOTTOM: Interact Prompt + Collapsible Chat + Touch Controls */}
      <div className="mt-auto flex flex-col gap-1.5 px-2 pb-1 sm:px-3">
        {/* Context Interact Prompt */}
        {hud.prompt && (
          <div className="pointer-events-auto mx-auto">
            <button
              type="button"
              onClick={onInteract}
              className="hud-frame flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold text-amber-100 shadow-lg hover:border-amber-300 animate-pulse"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-500 text-[10px] font-black text-black">
                {hud.prompt.key}
              </span>
              <span>{hud.prompt.label}</span>
            </button>
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          {/* Collapsible Chat panel (left side) */}
          <div className="pointer-events-auto flex w-64 max-w-[60vw] flex-col sm:w-72">
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              className="hud-frame inline-flex w-fit items-center gap-1.5 rounded-t-md px-2.5 py-1 text-[10.5px] font-bold text-amber-200 hover:border-amber-300"
            >
              <MessageSquare size={12} />
              <span>Chat ({messages.length})</span>
              {chatOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
            </button>
            {chatOpen && (
              <div className="wood-panel flex flex-col rounded-b-md rounded-tr-md p-2 text-[11px]">
                <div className="mb-1 flex gap-1">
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
            )}
          </div>

          {/* Mobile / iPad Touch Controls */}
          {isTouch && (
            <div className="pointer-events-auto flex items-center gap-2 pb-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => onTouchMove(-1)}
                  onPointerUp={() => onTouchMove(0)}
                  onPointerLeave={() => onTouchMove(0)}
                  className="hud-frame flex h-12 w-12 items-center justify-center rounded-full text-lg font-black text-amber-100 active:bg-amber-600/50"
                >
                  ◀
                </button>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onPointerDown={() => onTouchClimb(-1)}
                    onPointerUp={() => onTouchClimb(0)}
                    onPointerLeave={() => onTouchClimb(0)}
                    className="hud-frame flex h-7 w-10 items-center justify-center rounded text-xs font-bold text-amber-100"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onTouchClimb(1)}
                    onPointerUp={() => onTouchClimb(0)}
                    onPointerLeave={() => onTouchClimb(0)}
                    className="hud-frame flex h-7 w-10 items-center justify-center rounded text-xs font-bold text-amber-100"
                  >
                    ▼
                  </button>
                </div>
                <button
                  type="button"
                  onPointerDown={() => onTouchMove(1)}
                  onPointerUp={() => onTouchMove(0)}
                  onPointerLeave={() => onTouchMove(0)}
                  className="hud-frame flex h-12 w-12 items-center justify-center rounded-full text-lg font-black text-amber-100 active:bg-amber-600/50"
                >
                  ▶
                </button>
              </div>
              <button
                type="button"
                onPointerDown={onTouchJump}
                className="hud-frame flex h-12 w-12 items-center justify-center rounded-full border-emerald-400 text-xs font-black text-emerald-200 active:bg-emerald-600/50"
              >
                JUMP
              </button>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM DOCK (Faithful to reference screenshots) */}
      <div className="pointer-events-auto relative flex flex-col">
        {/* Mini consumables strip floating left above Character/Bag */}
        <div className="flex items-end justify-start gap-1.5 px-2 pb-1 sm:px-3">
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

        {/* Main Dock Bar */}
        <div className="dock-bar flex items-end justify-between gap-1 px-1.5 pb-1 pt-1.5 sm:justify-center sm:gap-3 sm:px-4">
          {/* Left Dock Buttons: Character & Bag */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('character')}
              className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
              title="Character, Stats & Dao Breakthrough (C)"
            >
              <DockButtonIcon kind="character" size={32} />
              <span className="text-[9.5px] font-bold text-amber-100 text-shadow-ink sm:text-[10.5px]">Character</span>
              {save.statPoints > 0 && (
                <span className="absolute -mt-1 ml-7 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-black">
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
              <span className="text-[9.5px] font-bold text-amber-100 text-shadow-ink sm:text-[10.5px]">Bag</span>
              {hasNewBag && (
                <span className="absolute right-1 top-0 h-2.5 w-2.5 rounded-full border border-black bg-emerald-400" />
              )}
            </button>
          </div>

          {/* CRIMSON HP ORB */}
          <div className="orb-shell -mt-4 h-14 w-14 shrink-0 sm:-mt-6 sm:h-[76px] sm:w-[76px]">
            <div
              className="orb-liquid-hp absolute bottom-0 left-0 right-0 transition-all duration-150"
              style={{ height: `${hpPct}%` }}
            />
            <div className="orb-gloss pointer-events-none absolute inset-0" />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-black text-white text-shadow-ink sm:text-sm">{hpPct}%</span>
              <span className="hidden text-[9px] font-bold text-rose-100/90 text-shadow-ink sm:block">
                {fmtCompact(hud.hp)}
              </span>
            </div>
          </div>

          {/* CENTER: 6 Skill Slots + XP/Dao Bar */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1 sm:gap-1.5">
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
                    className={`relative h-9 w-9 overflow-hidden rounded border-2 bg-stone-950 transition sm:h-11 sm:w-11 ${
                      onCd || lowQi ? 'border-stone-600 opacity-75' : 'border-amber-400/90 hover:border-amber-200 hover:scale-105'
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
            {/* Green XP Bar matching screenshot */}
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

          {/* AZURE QI ORB */}
          <div className="orb-shell -mt-4 h-14 w-14 shrink-0 sm:-mt-6 sm:h-[76px] sm:w-[76px]">
            <div
              className="orb-liquid-qi absolute bottom-0 left-0 right-0 transition-all duration-150"
              style={{ height: `${qiPct}%` }}
            />
            <div className="orb-gloss pointer-events-none absolute inset-0" />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-black text-white text-shadow-ink sm:text-sm">{qiPct}%</span>
              <span className="hidden text-[9px] font-bold text-sky-100/90 text-shadow-ink sm:block">
                {fmtCompact(hud.qi)}
              </span>
            </div>
          </div>

          {/* Right Dock Buttons: Gameplay & Shop */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('world')}
              className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
              title="Zones, Quests, Multiplayer & Duels (M)"
            >
              <DockButtonIcon kind="gameplay" size={32} />
              <span className="text-[9.5px] font-bold text-amber-100 text-shadow-ink sm:text-[10.5px]">Gameplay</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('shop')}
              className="flex flex-col items-center rounded-md px-1.5 py-0.5 transition hover:bg-white/10"
              title="Outfitter, Campfire Cook & Dao Forge"
            >
              <DockButtonIcon kind="shop" size={32} />
              <span className="text-[9.5px] font-bold text-amber-100 text-shadow-ink sm:text-[10.5px]">Shop</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
