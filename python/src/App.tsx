import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ArrowLeft,
  Crown,
  EyeOff,
  Gamepad2,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import { ArenaInfo, DeathSummary, PythonStateSnapshot } from './types/game';
import { SKINS, getSkin } from './data/skins';
import { sfx } from './utils/sfx';
import { PythonRenderer } from './engine/renderer';
import { TouchPad } from './components/TouchPad';

const BEST_MASS_KEY = 'python_io_best_mass_v1';
const NAME_KEY = 'python_io_name_v1';
const SKIN_KEY = 'python_io_skin_v1';

function fmtMass(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString();
}

export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PythonRenderer | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const snapRef = useRef<PythonStateSnapshot | null>(null);
  const angleRef = useRef<number>(0);
  const boostRef = useRef<boolean>(false);
  const lastTierRef = useRef<string>('Hatchling');
  const prevHiddenRef = useRef<number>(0);
  const keysRef = useRef<Set<string>>(new Set());

  const [mode, setMode] = useState<'lobby' | 'playing' | 'dead'>('lobby');
  const [name, setName] = useState<string>(() => localStorage.getItem(NAME_KEY) || '');
  const [skinId, setSkinId] = useState<string>(() => localStorage.getItem(SKIN_KEY) || 'emerald');
  const [bestMass, setBestMass] = useState<number>(() => Number(localStorage.getItem(BEST_MASS_KEY) || 0));
  const [arenaInfo, setArenaInfo] = useState<ArenaInfo | null>(null);
  const [hud, setHud] = useState<PythonStateSnapshot | null>(null);
  const [death, setDeath] = useState<DeathSummary | null>(null);
  const [connStatus, setConnStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [sfxOn, setSfxOn] = useState(true);
  const [touchMode, setTouchMode] = useState<'auto' | 'on' | 'off'>('auto');

  const isCoarse =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const showTouch = touchMode === 'on' || (touchMode === 'auto' && isCoarse);

  useEffect(() => {
    sfx.enabled = sfxOn;
  }, [sfxOn]);

  // Fetch initial arena info & Manifest username if signed in
  useEffect(() => {
    fetch('/api/python/info', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ArenaInfo | null) => {
        if (!d) return;
        setArenaInfo(d);
        if (d.user?.username && !localStorage.getItem(NAME_KEY)) {
          setName(d.user.username.slice(0, 18));
        }
      })
      .catch(() => {});
  }, []);

  // Mount Canvas 2D renderer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new PythonRenderer(canvas);
    rendererRef.current = renderer;

    const onResize = () => renderer.resize();
    window.addEventListener('resize', onResize);

    let raf = 0;
    let lastTs = performance.now();
    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      // Keyboard fallback steering (A/D or ArrowLeft/ArrowRight)
      if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) {
        angleRef.current -= 3.2 * dt;
      }
      if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) {
        angleRef.current += 3.2 * dt;
      }

      renderer.draw(snapRef.current, dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      rendererRef.current = null;
    };
  }, []);

  // Connect Socket.IO /python namespace
  useEffect(() => {
    const socket = io('/python', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnStatus('online'));
    socket.on('connect_error', () => setConnStatus('offline'));
    socket.on('disconnect', () => setConnStatus('offline'));

    socket.on('python:joined', () => {
      setMode('playing');
      setDeath(null);
      lastTierRef.current = 'Hatchling';
      prevHiddenRef.current = 0;
    });

    socket.on('python:state', (snap: PythonStateSnapshot) => {
      snapRef.current = snap;
      setHud(snap);

      if (snap.self.alive) {
        if (snap.self.mass > bestMass) {
          setBestMass(snap.self.mass);
          try { localStorage.setItem(BEST_MASS_KEY, String(snap.self.mass)); } catch {}
        }
        if (snap.self.tier !== lastTierRef.current) {
          lastTierRef.current = snap.self.tier;
          sfx.tierUp();
          rendererRef.current?.pushBanner(`NEW TIER: ${snap.self.tier.toUpperCase()}!`, '#fde047');
        }
        if (snap.self.hiddenMicroCount > prevHiddenRef.current && snap.self.hiddenMicroCount >= 3 && prevHiddenRef.current < 3) {
          rendererRef.current?.pushBanner('You outgrew the smallest snakes!', '#34d399');
        }
        prevHiddenRef.current = snap.self.hiddenMicroCount;
      }
    });

    socket.on('python:eat', (d: { mega?: boolean }) => {
      sfx.eat(Boolean(d?.mega));
    });

    socket.on('python:kill', (d: { victimName: string; victimMass: number }) => {
      sfx.kill();
      rendererRef.current?.pushBanner(`ELIMINATED ${d.victimName} (+${fmtMass(d.victimMass)})!`, '#fb7185');
    });

    socket.on('python:dead', (summary: DeathSummary) => {
      sfx.die();
      boostRef.current = false;
      setDeath(summary);
      setMode('dead');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [bestMass]);

  // Stream player input at 20Hz while playing
  useEffect(() => {
    if (mode !== 'playing') return;
    const t = window.setInterval(() => {
      socketRef.current?.emit('python:input', {
        angle: angleRef.current,
        boost: boostRef.current
      });
    }, 50);
    return () => window.clearInterval(t);
  }, [mode]);

  // Desktop mouse steering + Space/Click boost
  useEffect(() => {
    if (mode !== 'playing') return;
    const onMove = (e: MouseEvent) => {
      if (showTouch) return;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (Math.hypot(dx, dy) > 12) {
        angleRef.current = Math.atan2(dy, dx);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (showTouch) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
      if (e.button === 0) {
        if (!boostRef.current) sfx.boostStart();
        boostRef.current = true;
      }
    };
    const onMouseUp = () => {
      boostRef.current = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        if (!boostRef.current) sfx.boostStart();
        boostRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        boostRef.current = false;
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      boostRef.current = false;
    };
  }, [mode, showTouch]);

  const handleJoin = useCallback(() => {
    const cleanName = name.trim() || `Python${Math.floor(100 + Math.random() * 899)}`;
    setName(cleanName);
    try {
      localStorage.setItem(NAME_KEY, cleanName);
      localStorage.setItem(SKIN_KEY, skinId);
    } catch {}
    socketRef.current?.emit(mode === 'dead' ? 'python:respawn' : 'python:join', {
      name: cleanName,
      skinId
    });
  }, [name, skinId, mode]);

  const handleTouchAngle = useCallback((angle: number) => {
    angleRef.current = angle;
  }, []);

  const handleTouchBoost = useCallback((active: boolean) => {
    if (active && !boostRef.current) sfx.boostStart();
    boostRef.current = active;
  }, []);

  const activeSkin = getSkin(skinId);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#071019]">
      {/* Live 60FPS Arena Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* Top HUD during gameplay */}
      {mode === 'playing' && hud && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 safe-top safe-x sm:p-3">
          {/* Top-left Stats & Scale Visibility Meter */}
          <div className="flex flex-col gap-1.5">
            <div className="glass-panel rounded-2xl px-3 py-2 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-2.5 font-black">
                <span className="text-emerald-300">Mass: {fmtMass(hud.self.mass)}</span>
                <span className="text-sky-300">Rank #{hud.self.rank}/{hud.self.totalSnakes}</span>
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10.5px] text-amber-300 border border-amber-400/40">
                  {hud.self.tier}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[10.5px] font-bold text-slate-300">
                <span>Length: {fmtMass(hud.self.length)}</span>
                <span>Scale: {hud.self.zoom.toFixed(2)}×</span>
                <span>Kills: {hud.self.kills}</span>
              </div>
            </div>

            {/* Signature Scale-Visibility Culling Pill */}
            <div className="glass-panel inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-bold">
              <EyeOff size={13} className="text-emerald-400" />
              {hud.self.hiddenMicroCount > 0 ? (
                <span className="text-emerald-200">
                  {hud.self.hiddenMicroCount} tiny snake{hud.self.hiddenMicroCount === 1 ? '' : 's'} too small to see!
                </span>
              ) : (
                <span className="text-slate-300">
                  Hiding snakes smaller than radius {hud.self.minVisibleRadius.toFixed(0)}
                </span>
              )}
            </div>
          </div>

          {/* Top-right Top-10 Leaderboard */}
          <div className="glass-panel w-40 rounded-2xl px-2.5 py-2 text-[10.5px] sm:w-48 sm:text-xs">
            <div className="mb-1 flex items-center justify-between font-black text-amber-300">
              <span className="inline-flex items-center gap-1"><Trophy size={12} /> Leaderboard</span>
              <span className="text-[9.5px] text-slate-400">{hud.self.totalSnakes} live</span>
            </div>
            <div className="space-y-0.5">
              {hud.leaderboard.slice(0, 8).map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-1.5 rounded px-1 py-0.5 ${
                    entry.isSelf ? 'bg-emerald-500/25 font-black text-amber-200' : 'text-slate-200'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1 truncate">
                    <span className="w-3.5 text-[9.5px] font-bold text-slate-400">{idx + 1}</span>
                    {idx === 0 && <Crown size={10} className="shrink-0 text-amber-400" />}
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <span className="shrink-0 font-bold text-emerald-300">{fmtMass(entry.mass)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD: Radar Minimap (left) + Quick controls (right) */}
      {mode === 'playing' && hud && (
        <>
          {/* Circular Radar Minimap — reflects scale visibility culling! */}
          <div className="pointer-events-none fixed bottom-3 left-3 z-20 hidden flex-col items-center gap-1 sm:flex">
            <div className="glass-panel relative h-28 w-28 overflow-hidden rounded-full border-emerald-400/50 p-1">
              <svg viewBox="-105 -105 210 210" className="h-full w-full">
                <circle cx="0" cy="0" r="98" fill="rgba(7,16,25,0.85)" stroke="rgba(244,63,94,0.65)" strokeWidth="2.5" />
                <circle cx="0" cy="0" r="50" fill="none" stroke="rgba(56,189,248,0.18)" strokeDasharray="4 4" strokeWidth="1" />
                {hud.radar.map((b) => {
                  const rx = (b.x / hud.worldRadius) * 94;
                  const ry = (b.y / hud.worldRadius) * 94;
                  if (b.orb) {
                    return <circle key={b.id} cx={rx} cy={ry} r="2.2" fill="#facc15" opacity="0.85" />;
                  }
                  if (b.self) {
                    return <circle key={b.id} cx={rx} cy={ry} r="4.6" fill="#34d399" stroke="#ffffff" strokeWidth="1.2" />;
                  }
                  const dotR = Math.max(2, Math.min(6, (b.r / 40) * 2.8));
                  return <circle key={b.id} cx={rx} cy={ry} r={dotR} fill={b.bot ? '#94a3b8' : '#38bdf8'} />;
                })}
              </svg>
            </div>
            <span className="text-[9.5px] font-bold text-slate-300">Visible-Scale Radar</span>
          </div>

          {/* Right Quick Actions */}
          <div className="fixed bottom-3 right-3 z-30 flex items-center gap-1.5 safe-bottom safe-x">
            {!showTouch && (
              <div className="glass-panel hidden items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold text-amber-200 sm:flex">
                <Zap size={12} /> Hold Click / Space to Boost
              </div>
            )}
            <button
              type="button"
              onClick={() => setSfxOn((v) => !v)}
              className="glass-panel flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:border-emerald-300"
              title="Toggle sound"
              aria-label="Toggle sound"
            >
              {sfxOn ? <Volume2 size={16} /> : <VolumeX size={16} className="text-rose-400" />}
            </button>
            <button
              type="button"
              onClick={() => setTouchMode((m) => (m === 'on' ? 'off' : 'on'))}
              className={`glass-panel flex h-9 w-9 items-center justify-center rounded-full hover:border-emerald-300 ${
                showTouch ? 'text-emerald-300' : 'text-slate-400'
              }`}
              title="Toggle touch controls"
              aria-label="Toggle touch controls"
            >
              <Gamepad2 size={16} />
            </button>
            <a
              href="/"
              className="glass-panel flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:border-emerald-300"
              title="Back to Manifest"
              aria-label="Back to Manifest"
            >
              <ArrowLeft size={16} />
            </a>
          </div>

          {showTouch && (
            <TouchPad onAngleChange={handleTouchAngle} onBoostChange={handleTouchBoost} />
          )}
        </>
      )}

      {/* Lobby Overlay */}
      {mode === 'lobby' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-3">
          <div className="glass-panel w-full max-w-md rounded-3xl p-5 text-center space-y-4 sm:p-6">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                <Users size={12} />{' '}
                {connStatus === 'online'
                  ? `Live Arena • ${arenaInfo?.onlineHumans || 0} Players + ${arenaInfo?.npcCount || 24} NPCs`
                  : connStatus === 'connecting'
                    ? 'Connecting to arena...'
                    : 'Reconnecting...'}
              </div>
              <h1 className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-4xl">
                Python.io
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Eat orbs, grow endlessly—and when you turn gigantic, tiny snakes vanish right beneath your scales!
              </p>
            </div>

            {/* Name Input */}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleJoin();
              }}
              maxLength={18}
              placeholder="Enter snake name..."
              className="w-full rounded-xl border-2 border-emerald-400/45 bg-slate-950/75 px-4 py-2.5 text-center text-sm font-bold text-white outline-none focus:border-emerald-300"
            />

            {/* Skin Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Skin: <span className="text-emerald-300">{activeSkin.name}</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SKINS.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => setSkinId(sk.id)}
                    title={sk.name}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      skinId === sk.id ? 'scale-110 border-white ring-2 ring-emerald-400' : 'border-slate-700 hover:scale-105'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${sk.colors.join(', ')})`
                    }}
                  />
                ))}
              </div>
            </div>

            {bestMass > 0 && (
              <div className="text-xs font-bold text-amber-300">
                Personal Best Mass: {fmtMass(bestMass)}
              </div>
            )}

            <button
              type="button"
              disabled={connStatus !== 'online'}
              onClick={handleJoin}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 py-3 text-base font-black shadow-lg transition ${
                connStatus === 'online'
                  ? 'border-emerald-200 bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 hover:brightness-110'
                  : 'border-slate-700 bg-slate-800 text-slate-400 cursor-wait'
              }`}
            >
              <Play size={18} className="fill-slate-950" /> Slither In!
            </button>

            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span>Mouse / Touch to steer • Click / Space to boost</span>
              <a href="/" className="text-emerald-300 hover:underline">← Manifest</a>
            </div>
          </div>
        </div>
      )}

      {/* Death / Instant Respawn Overlay */}
      {mode === 'dead' && death && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs">
          <div className="glass-panel w-full max-w-sm rounded-3xl p-5 text-center space-y-4">
            <div>
              <h2 className="text-2xl font-black text-rose-400">Eliminated!</h2>
              <p className="text-xs font-semibold text-slate-300">
                Outmaneuvered by <b className="text-amber-300">{death.killedBy}</b>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-slate-950/65 p-2.5">
                <div className="text-slate-400">Final Mass</div>
                <div className="text-base font-black text-emerald-300">{fmtMass(death.finalMass)}</div>
              </div>
              <div className="rounded-xl bg-slate-950/65 p-2.5">
                <div className="text-slate-400">Peak Tier</div>
                <div className="text-sm font-black text-amber-300">{death.peakTier}</div>
              </div>
              <div className="rounded-xl bg-slate-950/65 p-2.5">
                <div className="text-slate-400">Eliminations</div>
                <div className="text-base font-black text-rose-300">{death.kills}</div>
              </div>
              <div className="rounded-xl bg-slate-950/65 p-2.5">
                <div className="text-slate-400">Outgrown Micros</div>
                <div className="text-base font-black text-sky-300">{death.hiddenMicroCount}</div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('lobby')}
                className="flex-1 rounded-xl border border-slate-600 bg-slate-900 py-2.5 text-xs font-bold text-slate-200 hover:border-slate-400"
              >
                Change Skin
              </button>
              <button
                type="button"
                onClick={handleJoin}
                className="flex-[1.6] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-500 to-cyan-500 py-2.5 text-sm font-black text-slate-950 hover:brightness-110"
              >
                <RotateCcw size={16} /> Play Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
