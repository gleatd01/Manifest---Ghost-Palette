import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  Crown,
  EyeOff,
  Gamepad2,
  Play,
  RefreshCw,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap
} from 'lucide-react';
import {
  ArenaInfo,
  DeathSummary,
  LeaderboardEntry,
  RadarBlip,
  SelfSnapshot
} from './types/game';
import { SKINS, getSkin } from './data/skins';
import { ARENA_MORALS, pickRunMoral } from './data/scripture';
import { sfx } from './utils/sfx';
import { PythonRenderer } from './engine/renderer';
import { ClientWorldState } from './engine/worldState';
import { OfflineArena } from './engine/offlineArena';
import { decodeBinaryFrame, encodeBinaryInput } from './engine/binaryProtocol';
import { normalizeAngle } from './engine/physics';
import { TouchPad } from './components/TouchPad';

type PlayMode = 'online' | 'offline';

interface HudViewModel {
  worldRadius: number;
  self: SelfSnapshot;
  leaderboard: LeaderboardEntry[];
  radar: RadarBlip[];
}

const BEST_MASS_KEY = 'python_io_best_mass_v1';
const NAME_KEY = 'python_io_name_v1';
const SKIN_KEY = 'python_io_skin_v1';
const RES_KEY = 'python_io_res_v1';
const PLAY_MODE_KEY = 'python_io_play_mode_v1';
const CLIENT_TOKEN_KEY = 'python_io_client_token_v1';

function loadInitialPlayMode(): PlayMode {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  try {
    const saved = localStorage.getItem(PLAY_MODE_KEY);
    if (saved === 'offline' || saved === 'online') return saved;
  } catch {}
  return 'online';
}

type ResScale = 0.65 | 1 | 1.5;

function loadResScale(): ResScale {
  try {
    const v = Number(localStorage.getItem(RES_KEY));
    if (v === 0.65 || v === 1 || v === 1.5) return v;
  } catch {}
  return 1;
}

function nextResScale(cur: ResScale): ResScale {
  if (cur === 1) return 0.65;
  if (cur === 0.65) return 1.5;
  return 1;
}

function resLabel(scale: ResScale): string {
  if (scale === 0.65) return 'LOW';
  if (scale === 1.5) return 'HI';
  return 'MED';
}

function getOrCreateClientToken(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_TOKEN_KEY);
    if (existing && existing.length >= 6) return existing;
    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    sessionStorage.setItem(CLIENT_TOKEN_KEY, token);
    return token;
  } catch {
    return `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function fmtMass(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString();
}

export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PythonRenderer | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const worldRef = useRef<ClientWorldState>(new ClientWorldState());
  const offlineArenaRef = useRef<OfflineArena>(new OfflineArena());
  const angleRef = useRef<number>(0);
  const boostRef = useRef<boolean>(false);
  const lastTierRef = useRef<string>('Hatchling');
  const prevHiddenRef = useRef<number>(0);
  const keysRef = useRef<Set<string>>(new Set());
  const rttMsRef = useRef<number>(60);
  const inputSeqRef = useRef<number>(0);
  const lastInputStepAtRef = useRef<number>(performance.now());
  const lastSentAngleRef = useRef<number>(0);
  const lastSentBoostRef = useRef<boolean>(false);
  const lastSentAtRef = useRef<number>(0);
  const bytesAccumRef = useRef<number>(0);

  const [playMode, setPlayMode] = useState<PlayMode>(loadInitialPlayMode);
  const [mode, setMode] = useState<'lobby' | 'playing' | 'dead'>('lobby');
  const [name, setName] = useState<string>(() => localStorage.getItem(NAME_KEY) || '');
  const [skinId, setSkinId] = useState<string>(() => localStorage.getItem(SKIN_KEY) || 'emerald');
  const [bestMass, setBestMass] = useState<number>(() => Number(localStorage.getItem(BEST_MASS_KEY) || 0));
  const [resScale, setResScale] = useState<ResScale>(loadResScale);
  const [arenaInfo, setArenaInfo] = useState<ArenaInfo | null>(null);
  const [hud, setHud] = useState<HudViewModel | null>(null);
  const [death, setDeath] = useState<DeathSummary | null>(null);
  const [connStatus, setConnStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [offlineReady, setOfflineReady] = useState<boolean>(
    () => typeof navigator !== 'undefined' && Boolean(navigator.serviceWorker?.controller)
  );
  const [netInfo, setNetInfo] = useState<{ pingMs: number | null; transport: string; kbps: number }>({
    pingMs: null,
    transport: '--',
    kbps: 0
  });
  const [stalled, setStalled] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [touchMode, setTouchMode] = useState<'auto' | 'on' | 'off'>('auto');

  const playModeRef = useRef<PlayMode>(playMode);
  const bestMassRef = useRef<number>(bestMass);
  const modeRef = useRef<'lobby' | 'playing' | 'dead'>(mode);
  const nameRef = useRef<string>(name);
  const skinIdRef = useRef<string>(skinId);
  const clientTokenRef = useRef<string>(getOrCreateClientToken());
  const lastHudAtRef = useRef<number>(0);
  const lastPacketAtRef = useRef<number>(Date.now());
  const lastAliveRef = useRef<boolean>(false);
  const stalledRef = useRef<boolean>(false);

  useEffect(() => { playModeRef.current = playMode; }, [playMode]);
  useEffect(() => { bestMassRef.current = bestMass; }, [bestMass]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { nameRef.current = name; }, [name]);
  useEffect(() => { skinIdRef.current = skinId; }, [skinId]);
  useEffect(() => { stalledRef.current = stalled; }, [stalled]);

  const isCoarse =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const showTouch = touchMode === 'on' || (touchMode === 'auto' && isCoarse);

  useEffect(() => {
    sfx.enabled = sfxOn;
  }, [sfxOn]);

  useEffect(() => {
    rendererRef.current?.setResolutionScale(resScale);
    try { localStorage.setItem(RES_KEY, String(resScale)); } catch {}
  }, [resScale]);

  // Track PWA offline readiness & browser online/offline transitions
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setOfflineReady(true))
        .catch(() => {});
    }
    const onBrowserOffline = () => {
      if (playModeRef.current === 'online') setConnStatus('offline');
    };
    window.addEventListener('offline', onBrowserOffline);
    return () => {
      window.removeEventListener('offline', onBrowserOffline);
    };
  }, []);

  // Fetch initial arena info & Manifest username if signed in (only when online)
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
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

  const emitInput = useCallback((force = false) => {
    if (playModeRef.current !== 'online') return;
    const sock = socketRef.current;
    if (!sock?.connected || modeRef.current !== 'playing') return;
    const now = performance.now();
    const boost = boostRef.current;
    const angle = angleRef.current;
    const boostChanged = boost !== lastSentBoostRef.current;
    const angleDiff = Math.abs(normalizeAngle(angle - lastSentAngleRef.current));

    if (force || boostChanged || (angleDiff >= 0.04 && now - lastSentAtRef.current >= 25)) {
      const dtSec = Math.min(0.1, Math.max(0.01, (now - lastInputStepAtRef.current) / 1000));
      lastInputStepAtRef.current = now;
      lastSentAngleRef.current = angle;
      lastSentBoostRef.current = boost;
      lastSentAtRef.current = now;
      const seq = (inputSeqRef.current % 65535) + 1;
      inputSeqRef.current = seq;
      worldRef.current.recordInput(seq, angle, boost, dtSec);
      sock.emit('i', encodeBinaryInput(seq, angle, boost));
    }
  }, []);

  // Mount Canvas 2D renderer loop with 60fps local client-side prediction
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new PythonRenderer(canvas);
    renderer.setResolutionScale(loadResScale());
    rendererRef.current = renderer;

    const onResize = () => renderer.resize();
    window.addEventListener('resize', onResize);

    let raf = 0;
    let lastTs = performance.now();
    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      // Keyboard fallback steering (A/D or ArrowLeft/ArrowRight)
      let steered = false;
      if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) {
        angleRef.current = normalizeAngle(angleRef.current - 3.6 * dt);
        steered = true;
      }
      if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) {
        angleRef.current = normalizeAngle(angleRef.current + 3.6 * dt);
        steered = true;
      }
      if (steered) emitInput();

      if (playModeRef.current === 'offline') {
        const ev = offlineArenaRef.current.step(dt, angleRef.current, boostRef.current);
        const arena = offlineArenaRef.current;
        if (modeRef.current === 'playing') {
          if (ev.ateCount > 0) sfx.eat(ev.ateMega);
          for (let i = 0; i < ev.kills.length; i++) {
            const k = ev.kills[i];
            sfx.kill();
            renderer.pushBanner(`ELIMINATED ${k.victimName} (+${fmtMass(k.victimMass)})!`, '#fb7185');
          }
          if (ev.death) {
            sfx.die();
            boostRef.current = false;
            modeRef.current = 'dead';
            setDeath(ev.death);
            setMode('dead');
          } else if (arena.selfMeta && arena.selfMeta.alive) {
            const selfSnap = arena.selfMeta;
            let tierChanged = false;
            if (selfSnap.mass > bestMassRef.current) {
              bestMassRef.current = selfSnap.mass;
              setBestMass(selfSnap.mass);
              try { localStorage.setItem(BEST_MASS_KEY, String(selfSnap.mass)); } catch {}
            }
            if (selfSnap.tier !== lastTierRef.current) {
              lastTierRef.current = selfSnap.tier;
              tierChanged = true;
              sfx.tierUp();
              renderer.pushBanner(`NEW TIER: ${selfSnap.tier.toUpperCase()}!`, '#fde047');
            }
            if (selfSnap.hiddenMicroCount > prevHiddenRef.current && selfSnap.hiddenMicroCount >= 3 && prevHiddenRef.current < 3) {
              renderer.pushBanner('You outgrew the smallest snakes!', '#34d399');
            }
            prevHiddenRef.current = selfSnap.hiddenMicroCount;

            const nowMs = Date.now();
            if (lastHudAtRef.current === 0 || tierChanged || nowMs - lastHudAtRef.current >= 160) {
              lastHudAtRef.current = nowMs;
              setHud({
                worldRadius: arena.worldRadius,
                self: selfSnap,
                leaderboard: arena.leaderboard,
                radar: arena.radar
              });
            }
          }
        }
        renderer.draw(arena, dt);
      } else {
        worldRef.current.step(dt, angleRef.current, boostRef.current);
        renderer.draw(worldRef.current, dt);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      rendererRef.current = null;
    };
  }, [emitInput]);

  // Connect Socket.IO /python namespace ONLY while in Online mode (zero network/battery in Offline mode!)
  useEffect(() => {
    if (playMode !== 'online') {
      socketRef.current = null;
      setConnStatus('offline');
      if (stalledRef.current) {
        stalledRef.current = false;
        setStalled(false);
      }
      return;
    }

    setConnStatus('connecting');
    const socket = io('/python', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 4000,
      timeout: 15000
    });
    socketRef.current = socket;

    const readTransport = () => {
      const name = socket.io.engine?.transport?.name;
      return name === 'websocket' ? 'WS' : name === 'polling' ? 'HTTP' : '--';
    };

    const bindTransportListener = () => {
      const engine = socket.io.engine;
      if (!engine) return;
      engine.off('upgrade');
      engine.on('upgrade', () => {
        setNetInfo((prev) => ({ ...prev, transport: readTransport() }));
      });
    };

    socket.on('connect', () => {
      setConnStatus('online');
      setNetInfo((prev) => ({ ...prev, transport: readTransport() }));
      bindTransportListener();
      lastPacketAtRef.current = Date.now();
      if (stalledRef.current) {
        stalledRef.current = false;
        setStalled(false);
      }
      if (modeRef.current === 'playing') {
        socket.emit('python:resume', {
          clientToken: clientTokenRef.current,
          name: nameRef.current,
          skinId: skinIdRef.current
        });
      }
    });
    socket.on('connect_error', () => setConnStatus('offline'));
    socket.on('disconnect', () => setConnStatus('offline'));

    socket.on('python:joined', (info?: { resumed?: boolean }) => {
      modeRef.current = 'playing';
      lastPacketAtRef.current = Date.now();
      lastHudAtRef.current = 0;
      if (stalledRef.current) {
        stalledRef.current = false;
        setStalled(false);
      }
      setMode('playing');
      setDeath(null);
      if (info?.resumed) {
        rendererRef.current?.pushBanner('RECONNECTED!', '#34d399');
      } else {
        lastTierRef.current = 'Hatchling';
        prevHiddenRef.current = 0;
      }
    });

    socket.on('b', (raw: ArrayBuffer | Uint8Array) => {
      const now = Date.now();
      const frame = decodeBinaryFrame(raw);
      bytesAccumRef.current += frame.byteLength;
      const { isFreshSelf, initialAngle } = worldRef.current.applyBinaryFrame(
        frame,
        angleRef.current,
        boostRef.current
      );
      if (isFreshSelf) {
        angleRef.current = initialAngle;
        lastSentAngleRef.current = initialAngle;
        lastInputStepAtRef.current = performance.now();
      }
      lastPacketAtRef.current = now;
      if (stalledRef.current) {
        stalledRef.current = false;
        setStalled(false);
      }

      if (frame.ateCount > 0) {
        sfx.eat(frame.ateMega);
      }

      const selfSnap = worldRef.current.selfMeta;
      if (!selfSnap) return;

      let tierOrAliveChanged = selfSnap.alive !== lastAliveRef.current;
      lastAliveRef.current = selfSnap.alive;

      if (selfSnap.alive) {
        if (selfSnap.mass > bestMassRef.current) {
          bestMassRef.current = selfSnap.mass;
          setBestMass(selfSnap.mass);
          try { localStorage.setItem(BEST_MASS_KEY, String(selfSnap.mass)); } catch {}
        }
        if (selfSnap.tier !== lastTierRef.current) {
          lastTierRef.current = selfSnap.tier;
          tierOrAliveChanged = true;
          sfx.tierUp();
          rendererRef.current?.pushBanner(`NEW TIER: ${selfSnap.tier.toUpperCase()}!`, '#fde047');
        }
        if (selfSnap.hiddenMicroCount > prevHiddenRef.current && selfSnap.hiddenMicroCount >= 3 && prevHiddenRef.current < 3) {
          rendererRef.current?.pushBanner('You outgrew the smallest snakes!', '#34d399');
        }
        prevHiddenRef.current = selfSnap.hiddenMicroCount;
      }

      // Throttle React HUD re-renders to ~6Hz while keeping canvas & local prediction at 60fps
      if (
        lastHudAtRef.current === 0 ||
        tierOrAliveChanged ||
        frame.hasMeta ||
        now - lastHudAtRef.current >= 160
      ) {
        lastHudAtRef.current = now;
        const w = worldRef.current;
        setHud({
          worldRadius: w.worldRadius,
          self: selfSnap,
          leaderboard: w.leaderboard,
          radar: w.radar
        });
      }
    });

    socket.on('python:kill', (d: { victimName: string; victimMass: number }) => {
      sfx.kill();
      rendererRef.current?.pushBanner(`ELIMINATED ${d.victimName} (+${fmtMass(d.victimMass)})!`, '#fb7185');
    });

    socket.on('python:dead', (summary: DeathSummary) => {
      sfx.die();
      boostRef.current = false;
      modeRef.current = 'dead';
      if (stalledRef.current) {
        stalledRef.current = false;
        setStalled(false);
      }
      setDeath(summary);
      setMode('dead');
    });

    // Rolling KB/s bandwidth meter every 1s
    const bwTimer = window.setInterval(() => {
      const kb = bytesAccumRef.current / 1024;
      bytesAccumRef.current = 0;
      setNetInfo((prev) => ({ ...prev, kbps: Number(kb.toFixed(1)) }));
    }, 1000);

    // Live RTT ping + transport check every 2.5s
    const pingTimer = window.setInterval(() => {
      if (!socket.connected) return;
      const sent = performance.now();
      socket.emit('python:ping', sent, (echoTs: number) => {
        const rtt = Math.max(1, performance.now() - (typeof echoTs === 'number' ? echoTs : sent));
        rttMsRef.current = rttMsRef.current * 0.6 + rtt * 0.4;
        setNetInfo((prev) => ({
          ...prev,
          pingMs: Math.round(rtt),
          transport: readTransport()
        }));
      });
    }, 2500);

    return () => {
      window.clearInterval(bwTimer);
      window.clearInterval(pingTimer);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [playMode]);

  // Auto-recovery watchdog: detect stalled packet stream in Online mode only
  useEffect(() => {
    if (mode !== 'playing' || playMode !== 'online') return;
    lastPacketAtRef.current = Date.now();
    const watch = window.setInterval(() => {
      const sock = socketRef.current;
      const silenceMs = Date.now() - lastPacketAtRef.current;
      if (silenceMs > 3000 && !stalledRef.current) {
        stalledRef.current = true;
        setStalled(true);
      }
      if (!sock) return;
      if (silenceMs > 4500 && silenceMs <= 7500 && sock.connected) {
        sock.emit('python:resume', {
          clientToken: clientTokenRef.current,
          name: nameRef.current,
          skinId: skinIdRef.current
        });
      } else if (silenceMs > 7500) {
        lastPacketAtRef.current = Date.now() - 2500;
        sock.disconnect();
        sock.connect();
      }
    }, 1000);
    return () => window.clearInterval(watch);
  }, [mode, playMode]);

  // 15Hz heartbeat keeps input sequence replay tightly aligned with server ticks (Online mode only)
  useEffect(() => {
    if (mode !== 'playing' || playMode !== 'online') return;
    lastInputStepAtRef.current = performance.now();
    const t = window.setInterval(() => {
      emitInput(true);
    }, 66);
    return () => window.clearInterval(t);
  }, [mode, playMode, emitInput]);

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
        emitInput();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (showTouch) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
      if (e.button === 0) {
        if (!boostRef.current) sfx.boostStart();
        boostRef.current = true;
        emitInput();
      }
    };
    const onMouseUp = () => {
      boostRef.current = false;
      emitInput();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        if (!boostRef.current) sfx.boostStart();
        boostRef.current = true;
        emitInput();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        boostRef.current = false;
        emitInput();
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
  }, [mode, showTouch, emitInput]);

  const handleStartOffline = useCallback((forcedName?: string, forcedSkin?: string) => {
    const cleanName = (forcedName ?? nameRef.current).trim() || `Python${Math.floor(100 + Math.random() * 899)}`;
    const chosenSkin = forcedSkin ?? skinIdRef.current;
    setName(cleanName);
    nameRef.current = cleanName;
    skinIdRef.current = chosenSkin;
    playModeRef.current = 'offline';
    setPlayMode('offline');
    try {
      localStorage.setItem(NAME_KEY, cleanName);
      localStorage.setItem(SKIN_KEY, chosenSkin);
      localStorage.setItem(PLAY_MODE_KEY, 'offline');
    } catch {}

    const arena = offlineArenaRef.current;
    const { initialAngle } = arena.startGame(cleanName, chosenSkin);
    angleRef.current = initialAngle;
    boostRef.current = false;
    lastTierRef.current = 'Hatchling';
    prevHiddenRef.current = 0;
    lastHudAtRef.current = 0;
    if (stalledRef.current) {
      stalledRef.current = false;
      setStalled(false);
    }
    modeRef.current = 'playing';
    setDeath(null);
    setMode('playing');
    if (arena.selfMeta) {
      setHud({
        worldRadius: arena.worldRadius,
        self: arena.selfMeta,
        leaderboard: arena.leaderboard,
        radar: arena.radar
      });
    }
    rendererRef.current?.pushBanner('OFFLINE SOLO — 0ms LAG', '#34d399');
  }, []);

  const handleSwitchPlayMode = useCallback((next: PlayMode) => {
    playModeRef.current = next;
    setPlayMode(next);
    try { localStorage.setItem(PLAY_MODE_KEY, next); } catch {}
    if (stalledRef.current) {
      stalledRef.current = false;
      setStalled(false);
    }
    if (next === 'offline') {
      offlineArenaRef.current.stopGame();
    }
  }, []);

  const handleJoin = useCallback(() => {
    const cleanName = name.trim() || `Python${Math.floor(100 + Math.random() * 899)}`;
    setName(cleanName);
    nameRef.current = cleanName;
    skinIdRef.current = skinId;
    try {
      localStorage.setItem(NAME_KEY, cleanName);
      localStorage.setItem(SKIN_KEY, skinId);
    } catch {}
    if (playModeRef.current === 'offline') {
      handleStartOffline(cleanName, skinId);
      return;
    }
    const sock = socketRef.current;
    if (!sock) return;
    if (!sock.connected) {
      sock.connect();
    }
    sock.emit(mode === 'dead' ? 'python:respawn' : 'python:join', {
      name: cleanName,
      skinId,
      clientToken: clientTokenRef.current
    });
  }, [name, skinId, mode, handleStartOffline]);

  const handleForceReconnect = useCallback(() => {
    const sock = socketRef.current;
    if (!sock) return;
    lastPacketAtRef.current = Date.now();
    if (!sock.connected) {
      setConnStatus('connecting');
      sock.connect();
    } else {
      sock.emit('python:resume', {
        clientToken: clientTokenRef.current,
        name: nameRef.current,
        skinId: skinIdRef.current
      });
    }
  }, []);

  const handleTouchAngle = useCallback((angle: number) => {
    angleRef.current = angle;
    emitInput();
  }, [emitInput]);

  const handleTouchBoost = useCallback((active: boolean) => {
    if (active && !boostRef.current) sfx.boostStart();
    boostRef.current = active;
    emitInput();
  }, [emitInput]);

  const activeSkin = getSkin(skinId);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#071019]">
      {/* Live 60FPS Arena Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* Non-blocking Reconnecting Banner during Online gameplay (with 1-tap Offline fallback!) */}
      {mode === 'playing' && playMode === 'online' && (connStatus !== 'online' || stalled) && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 safe-top">
          <div className="pointer-events-auto glass-panel flex flex-wrap items-center justify-center gap-2 rounded-full border-amber-400/70 bg-slate-950/90 px-3.5 py-2 text-xs font-bold text-amber-200 shadow-lg">
            <WifiOff size={14} className="shrink-0 text-amber-400" />
            <span>Connection lost</span>
            <button
              type="button"
              onClick={handleForceReconnect}
              className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950 hover:bg-amber-300"
            >
              <RefreshCw size={11} /> Reconnect
            </button>
            <button
              type="button"
              onClick={() => handleStartOffline()}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-black text-emerald-200 hover:bg-emerald-500/40"
            >
              <Bot size={11} /> Play Offline
            </button>
          </div>
        </div>
      )}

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
                {playMode === 'offline' ? (
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-[9.5px] font-black text-emerald-300">
                    OFFLINE • 0ms • 24 AI
                  </span>
                ) : (
                  netInfo.pingMs !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-black border ${
                        netInfo.transport !== 'WS' || netInfo.pingMs > 220
                          ? 'border-rose-400/50 bg-rose-500/20 text-rose-300'
                          : netInfo.pingMs > 100
                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                            : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {netInfo.pingMs}ms • {netInfo.transport} • {netInfo.kbps.toFixed(1)} KB/s
                    </span>
                  )
                )}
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
              onClick={() => setResScale((r) => nextResScale(r))}
              className="glass-panel flex h-9 items-center justify-center rounded-full px-2.5 text-[10px] font-black text-sky-300 hover:border-emerald-300"
              title="Cycle render resolution (LOW 0.65× / MED 1× / HI 1.5×)"
              aria-label="Cycle render resolution"
            >
              {resLabel(resScale)}
            </button>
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
                {playMode === 'offline' ? (
                  <>
                    <Bot size={12} /> Offline Solo • 24 Local AI • 0ms Lag
                  </>
                ) : (
                  <>
                    <Users size={12} />{' '}
                    {connStatus === 'online'
                      ? `Live Arena • ${arenaInfo?.onlineHumans || 0} Players + ${arenaInfo?.npcCount || 24} NPCs`
                      : connStatus === 'connecting'
                        ? 'Connecting to arena...'
                        : 'Offline / Reconnecting...'}
                  </>
                )}
              </div>
              <h1 className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-4xl">
                Python.io
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Eat orbs, grow endlessly—and when you turn gigantic, tiny snakes vanish right beneath your scales!
              </p>
              <div className="mt-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-left">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  📖 {ARENA_MORALS[0].title} · {ARENA_MORALS[0].reference}
                </div>
                <p className="mt-0.5 text-[11px] italic text-amber-100/95 leading-snug">
                  “{ARENA_MORALS[0].verse}”
                </p>
              </div>
            </div>

            {/* Online / Offline Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-950/75 p-1">
              <button
                type="button"
                onClick={() => handleSwitchPlayMode('online')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                  playMode === 'online'
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                    : 'text-slate-400 border border-transparent hover:text-slate-200'
                }`}
              >
                <Wifi size={14} /> Online Arena
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPlayMode('offline')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                  playMode === 'offline'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60'
                    : 'text-slate-400 border border-transparent hover:text-slate-200'
                }`}
              >
                <Bot size={14} /> Offline Solo
              </button>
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
              disabled={playMode === 'online' && connStatus !== 'online'}
              onClick={handleJoin}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 py-3 text-base font-black shadow-lg transition ${
                playMode === 'offline' || connStatus === 'online'
                  ? 'border-emerald-200 bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 hover:brightness-110'
                  : 'border-slate-700 bg-slate-800 text-slate-400 cursor-wait'
              }`}
            >
              <Play size={18} className="fill-slate-950" />{' '}
              {playMode === 'offline' ? 'Play Offline!' : 'Slither In!'}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-400">
              <span>
                {offlineReady ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <CheckCircle2 size={12} /> Offline Ready
                  </span>
                ) : (
                  'Drag / Mouse • Boost'
                )}
              </span>
              <button
                type="button"
                onClick={() => setResScale((r) => nextResScale(r))}
                className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-black text-sky-300 hover:border-sky-300"
              >
                Res: {resLabel(resScale)}
              </button>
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

            {(() => {
              const runMoral = pickRunMoral(death.finalMass, death.kills);
              return (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-left">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <span>📖 {runMoral.title}</span>
                    <span>{runMoral.reference}</span>
                  </div>
                  <p className="mt-1 text-[11px] italic text-amber-100 leading-snug">“{runMoral.verse}”</p>
                  <p className="mt-1 text-[11px] text-slate-300 leading-snug">{runMoral.moral}</p>
                </div>
              );
            })()}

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
