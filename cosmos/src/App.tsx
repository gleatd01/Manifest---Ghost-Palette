import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Crosshair,
  HelpCircle,
  Magnet,
  Orbit,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CosmosEngine, FACTION_COLORS } from './engine/cosmosEngine';
import { CosmosRenderer } from './engine/cosmosRenderer';
import { TouchThruster } from './components/TouchThruster';
import { CREATION_MORALS, getSectorMoral } from './data/scripture';
import type { HudSnapshot } from './types/cosmos';
import { sfx } from './utils/sfx';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CosmosEngine | null>(null);
  const rendererRef = useRef<CosmosRenderer | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const touchThrustRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    mode: 'aim' | 'pan';
    planetId: string;
    startClientX: number;
    startClientY: number;
    startCamX: number;
    startCamY: number;
    moved: boolean;
  } | null>(null);

  if (!engineRef.current) {
    engineRef.current = new CosmosEngine();
  }
  if (!rendererRef.current) {
    rendererRef.current = new CosmosRenderer();
  }

  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current!.getHudSnapshot());
  const [aimMode, setAimMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showScripture, setShowScripture] = useState(false);
  const [scriptureIdx, setScriptureIdx] = useState(0);
  const aimModeRef = useRef(false);
  aimModeRef.current = aimMode;
  const sectorMoral = getSectorMoral(hud.sector);

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - rect.width * 0.5) / engine.cameraZoom + engine.cameraX,
      y: (sy - rect.height * 0.5) / engine.cameraZoom + engine.cameraY,
    };
  }, []);

  const syncThrust = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    let x = touchThrustRef.current.x;
    let y = touchThrustRef.current.y;
    const keys = keysRef.current;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    engine.setThrust(x, y);
  }, []);

  // Main 60fps simulation + canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current!;
    const renderer = rendererRef.current!;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(1.5, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      engine.step(dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderer.render(ctx, engine, width, height);

      hudTimer += dt;
      if (hudTimer >= 0.085) {
        hudTimer = 0;
        setHud(engine.getHudSnapshot());
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (engine.phase === 'void' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        engine.triggerGenesis(1, false);
        setHud(engine.getHudSnapshot());
        return;
      }

      if (e.code === 'Space' && engine.phase === 'playing') {
        e.preventDefault();
        engine.triggerGravityPulse();
        return;
      }

      if (e.code === 'Tab' && engine.phase === 'playing') {
        e.preventDefault();
        engine.cycleSelectedPlanet();
        setHud(engine.getHudSnapshot());
        return;
      }

      if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        engine.adjustZoom(0.14);
        return;
      }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        engine.adjustZoom(-0.14);
        return;
      }

      keysRef.current.add(e.code);
      syncThrust();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncThrust();
    };

    const onBlur = () => {
      keysRef.current.clear();
      touchThrustRef.current = { x: 0, y: 0 };
      syncThrust();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [syncThrust]);

  const handleTouchThrust = useCallback(
    (x: number, y: number) => {
      touchThrustRef.current = { x, y };
      syncThrust();
    },
    [syncThrust]
  );

  // Canvas pointer interactions:
  // - Tap any owned planet to select it
  // - Drag from your selected planet (or anywhere when Aim Mode is on / right-click drag) to slingshot a comet!
  // - Drag empty space to scout/pan briefly
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'playing') return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const world = screenToWorld(e.clientX, e.clientY);
    const hit = engine.findPlanetAt(world.x, world.y, 26);
    const sel = engine.getSelectedPlanet();

    // Right-click or Aim Mode always slingshots from selected planet
    if (sel && (aimModeRef.current || e.button === 2)) {
      dragRef.current = {
        pointerId: e.pointerId,
        mode: 'aim',
        planetId: sel.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCamX: engine.cameraX,
        startCamY: engine.cameraY,
        moved: false,
      };
      engine.updateAimPreview(sel.id, world.x, world.y, world.x, world.y);
      return;
    }

    if (hit && hit.faction === 'player') {
      engine.selectPlanet(hit.id);
      dragRef.current = {
        pointerId: e.pointerId,
        mode: 'aim',
        planetId: hit.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCamX: engine.cameraX,
        startCamY: engine.cameraY,
        moved: false,
      };
      setHud(engine.getHudSnapshot());
      return;
    }

    // If user drags near their selected planet (generous hitbox on mobile), also start slingshot!
    if (sel && Math.hypot(world.x - sel.x, world.y - sel.y) <= sel.radius + 78) {
      dragRef.current = {
        pointerId: e.pointerId,
        mode: 'aim',
        planetId: sel.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCamX: engine.cameraX,
        startCamY: engine.cameraY,
        moved: false,
      };
      return;
    }

    // Otherwise drag to pan / scout around the sector
    dragRef.current = {
      pointerId: e.pointerId,
      mode: 'pan',
      planetId: sel?.id || '',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCamX: engine.cameraX,
      startCamY: engine.cameraY,
      moved: false,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const engine = engineRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !engine) return;

    const moveDist = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);
    if (moveDist > 8) drag.moved = true;

    if (drag.mode === 'aim') {
      const startW = screenToWorld(drag.startClientX, drag.startClientY);
      const currW = screenToWorld(e.clientX, e.clientY);
      const p = engine.planets.find((pl) => pl.id === drag.planetId);
      if (p) {
        // Pull relative to drag origin so aiming works cleanly both from planet & in Aim Mode
        const pullX = p.x + (currW.x - startW.x);
        const pullY = p.y + (currW.y - startW.y);
        engine.updateAimPreview(p.id, p.x, p.y, pullX, pullY);
      }
    } else if (drag.mode === 'pan') {
      const dx = (e.clientX - drag.startClientX) / engine.cameraZoom;
      const dy = (e.clientY - drag.startClientY) / engine.cameraZoom;
      engine.focusWorldPoint(drag.startCamX - dx, drag.startCamY - dy);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const engine = engineRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !engine) return;
    dragRef.current = null;

    if (drag.mode === 'aim') {
      if (drag.moved && engine.aimPreview.active) {
        engine.releaseAimAndFire();
        setHud(engine.getHudSnapshot());
      } else {
        engine.clearAimPreview();
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'playing') return;
    engine.adjustZoom(e.deltaY > 0 ? -0.09 : 0.09);
  };

  const handleStartGenesis = () => {
    engineRef.current?.triggerGenesis(1, false);
    setHud(engineRef.current!.getHudSnapshot());
  };

  const handleNextSector = () => {
    const nextSec = (engineRef.current?.sector || 1) + 1;
    engineRef.current?.triggerGenesis(nextSec, false);
    setHud(engineRef.current!.getHudSnapshot());
  };

  const handleRestartSector = () => {
    const sec = engineRef.current?.sector || 1;
    engineRef.current?.triggerGenesis(sec, false);
    setHud(engineRef.current!.getHudSnapshot());
  };

  const handleContinueEndless = () => {
    engineRef.current?.continueEndless();
    setHud(engineRef.current!.getHudSnapshot());
  };

  const handleToggleMute = () => {
    setMuted(sfx.toggleMute());
  };

  const handleMiniMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const wx = nx * engine.worldRadius;
    const wy = ny * engine.worldRadius;
    const hit = engine.findPlanetAt(wx, wy, 140);
    if (hit && hit.faction === 'player') {
      engine.selectPlanet(hit.id);
    } else {
      engine.focusWorldPoint(wx, wy);
    }
    setHud(engine.getHudSnapshot());
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#030611] select-none">
      {/* Live 60fps Cosmic Simulation Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full touch-none cursor-crosshair"
      />

      {/* PHASE 1: PRIMORDIAL VOID INTRO — GOD POPS THE UNIVERSE INTO EXISTENCE */}
      {hud.phase === 'void' && (
        <div className="absolute inset-0 flex flex-col items-center justify-between py-10 px-5 pointer-events-none">
          <div className="w-full max-w-xl flex items-center justify-between pointer-events-auto">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-300 bg-slate-900/80 border border-slate-700/70 hover:text-white hover:border-amber-400/50 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Manifest
            </a>
            <button
              onClick={handleToggleMute}
              aria-label="Toggle Sound"
              className="p-2 rounded-full bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:text-amber-300 transition"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-col items-center text-center max-w-lg mt-24 pointer-events-auto">
            <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-amber-300/90 mb-2">
              Genesis 1:1 · In The Beginning God Created The Heaven And The Earth
            </p>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-sky-400 drop-shadow-[0_0_25px_rgba(250,204,21,0.35)]">
              GENESIS WORLDS
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
              “And God said, Let there be light: and there was light.” Pull stardust into your gravity well, slingshot
              comets with real collision physics, and steward a growing galaxy of worlds.
            </p>

            <button
              onClick={handleStartGenesis}
              className="mt-7 group relative inline-flex items-center gap-2.5 px-8 py-4 rounded-full font-black text-base tracking-wide text-slate-950 bg-gradient-to-r from-amber-200 via-yellow-300 to-sky-300 shadow-[0_0_40px_rgba(250,204,21,0.5)] hover:scale-105 active:scale-95 transition"
            >
              <Sparkles className="w-5 h-5" />
              LET THERE BE LIGHT
            </button>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
              <span className="px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800">
                Real Newtonian Gravity
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800">
                Comet Shatter Physics
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800">
                Best Sector: {hud.bestSector}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500">
            Desktop: WASD + Drag planet to slingshot · Mobile: Thruster + Drag to slingshot
          </div>
        </div>
      )}

      {/* PHASE 2: BIG BANG GENESIS CAPTION */}
      {hud.phase === 'genesis' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 flex flex-col items-center px-6 text-center">
          <div className="px-5 py-2.5 rounded-full bg-slate-950/80 border border-amber-300/40 shadow-[0_0_30px_rgba(250,204,21,0.25)]">
            <span className="text-sm sm:text-lg font-extrabold tracking-[0.14em] uppercase text-amber-200">
              {hud.genesisCaption}
            </span>
          </div>
        </div>
      )}

      {/* PHASE 3: ACTIVE GAMEPLAY HUD */}
      {hud.phase === 'playing' && (
        <>
          {/* Top Bar */}
          <div className="pointer-events-none absolute top-0 inset-x-0 safe-top safe-x flex items-start justify-between gap-2 z-20">
            {/* Left: Back + Sector & Empire Stats */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
              <a
                href="/"
                title="Back to Manifest"
                className="cosmos-panel px-2.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-amber-300 inline-flex items-center gap-1 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Manifest</span>
              </a>

              <div className="cosmos-panel px-3 py-1.5 rounded-xl flex items-center gap-3">
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-amber-300/85 font-bold">
                    Sector {hud.sector}
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white leading-tight">
                    {hud.playerPlanets}/{hud.totalPlanets} Worlds
                  </div>
                </div>
                <div className="h-6 w-px bg-slate-700/70" />
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-sky-300/85 font-bold">
                    Empire Mass
                  </div>
                  <div className="text-xs sm:text-sm font-black text-sky-200 leading-tight">
                    {hud.totalEmpireMass.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Utility Buttons + Mini Radar */}
            <div className="pointer-events-auto flex items-start gap-2">
              <div className="flex flex-col sm:flex-row gap-1.5">
                <button
                  onClick={() => {
                    setScriptureIdx((hud.sector - 1) % CREATION_MORALS.length);
                    setShowScripture(true);
                  }}
                  title="Creation Scripture & Moral"
                  className="cosmos-panel p-2 rounded-xl text-amber-300 hover:text-amber-200 transition"
                >
                  <BookOpen className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowHelp(true)}
                  title="How to Play"
                  className="cosmos-panel p-2 rounded-xl text-slate-200 hover:text-amber-300 transition"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
                <button
                  onClick={handleToggleMute}
                  title="Toggle Audio"
                  className="cosmos-panel p-2 rounded-xl text-slate-200 hover:text-amber-300 transition"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleRestartSector}
                  title="Re-pop Sector"
                  className="cosmos-panel p-2 rounded-xl text-slate-200 hover:text-amber-300 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Interactive Mini-Radar */}
              <div
                onClick={handleMiniMapClick}
                title="Click radar to scout or select your worlds"
                className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full cosmos-panel overflow-hidden cursor-pointer shrink-0"
              >
                <div className="absolute inset-2 rounded-full border border-sky-400/20 pointer-events-none" />
                <div className="absolute inset-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-amber-300/40 pointer-events-none" />
                {hud.miniMapPlanets.map((mp) => {
                  const leftPct = 50 + (mp.x / hud.worldRadius) * 44;
                  const topPct = 50 + (mp.y / hud.worldRadius) * 44;
                  const size = Math.max(4, Math.min(10, mp.radius / 8));
                  return (
                    <span
                      key={mp.id}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${size}px`,
                        height: `${size}px`,
                        backgroundColor: FACTION_COLORS[mp.faction].primary,
                        boxShadow: mp.isSelected ? '0 0 0 2px #fde047' : undefined,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Center Dynamic Hint Pill */}
          <div className="pointer-events-none absolute top-[62px] sm:top-3 left-1/2 -translate-x-1/2 z-10 hidden md:block">
            <div className="px-3.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/60 text-[11px] font-medium text-slate-200 whitespace-nowrap">
              {hud.hintText}
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="pointer-events-none absolute bottom-0 inset-x-0 safe-bottom safe-x flex items-end justify-between gap-2 z-20">
            {/* Bottom-Left: Touch Thruster (visible on touch/mobile & small viewports) */}
            <div className="pointer-events-auto flex items-end gap-2">
              <div className="md:hidden">
                <TouchThruster onThrustChange={handleTouchThrust} />
              </div>

              {/* Selected World Card */}
              {hud.selectedPlanet && (
                <div className="cosmos-panel px-3 py-2 rounded-2xl min-w-[165px] sm:min-w-[210px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-amber-200 truncate">
                      {hud.selectedPlanet.name}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
                      {hud.selectedPlanet.tierLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                    <span>
                      Mass: <strong className="text-white">{hud.selectedPlanet.mass}</strong>
                    </span>
                    <span>
                      Hull: <strong className="text-emerald-300">{hud.selectedPlanet.stability}%</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {hud.playerPlanets > 1 && (
                      <button
                        onClick={() => {
                          engineRef.current?.cycleSelectedPlanet();
                          setHud(engineRef.current!.getHudSnapshot());
                        }}
                        className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-200 inline-flex items-center justify-center gap-1 transition"
                      >
                        <Orbit className="w-3 h-3" />
                        Next World
                      </button>
                    )}
                    <button
                      onClick={() => engineRef.current?.adjustZoom(-0.14)}
                      aria-label="Zoom Out"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => engineRef.current?.adjustZoom(0.14)}
                      aria-label="Zoom In"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom-Right: Slingshot Aim Toggle + Gravity Pulse Action */}
            <div className="pointer-events-auto flex flex-col sm:flex-row items-end sm:items-center gap-2">
              <button
                onClick={() => setAimMode((v) => !v)}
                className={`px-3.5 py-2.5 rounded-2xl font-bold text-xs inline-flex items-center gap-1.5 border transition shadow-lg ${
                  aimMode
                    ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-amber-400/30'
                    : 'cosmos-panel text-amber-200 hover:border-amber-300/70'
                }`}
              >
                <Crosshair className="w-4 h-4" />
                {aimMode ? 'Aim Lock ON' : 'Comet Aim'}
              </button>

              <button
                onClick={() => engineRef.current?.triggerGravityPulse()}
                disabled={!hud.selectedPlanet || hud.selectedPlanet.pulseCooldown > 0}
                className={`px-4 py-3 rounded-2xl font-black text-xs sm:text-sm inline-flex items-center gap-2 border transition shadow-lg ${
                  hud.selectedPlanet?.pulseActive
                    ? 'bg-sky-400 text-slate-950 border-white shadow-sky-400/40'
                    : hud.selectedPlanet && hud.selectedPlanet.pulseCooldown <= 0
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white border-sky-300/60 hover:brightness-110 active:scale-95'
                      : 'bg-slate-900/90 text-slate-400 border-slate-700 cursor-not-allowed'
                }`}
              >
                <Magnet className="w-4 h-4" />
                {hud.selectedPlanet?.pulseActive
                  ? 'PULSING...'
                  : hud.selectedPlanet && hud.selectedPlanet.pulseCooldown > 0
                    ? `Pulse ${hud.selectedPlanet.pulseCooldown.toFixed(0)}s`
                    : 'Gravity Pulse'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* SECTOR VICTORY MODAL */}
      {hud.phase === 'victory' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="cosmos-panel max-w-md w-full rounded-3xl p-6 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 mb-3">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-amber-200">SECTOR {hud.sector} CLAIMED!</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Every world in this sector orbits under your Genesis banner.
            </p>

            <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-300/35 text-left">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                📖 {sectorMoral.dayLabel} · {sectorMoral.reference}
              </div>
              <p className="mt-1 text-xs italic text-amber-100 leading-relaxed">“{sectorMoral.verse}”</p>
              <p className="mt-1.5 text-[11px] text-slate-300">
                <strong className="text-sky-300">{sectorMoral.moralTitle}:</strong> {sectorMoral.moral}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Empire Mass</div>
                <div className="text-lg font-black text-sky-300">{hud.totalEmpireMass.toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Comets Fired</div>
                <div className="text-lg font-black text-amber-300">{hud.stats.cometsFired}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Debris Shattered</div>
                <div className="text-lg font-black text-orange-300">{hud.stats.debrisShattered}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Peak World Mass</div>
                <div className="text-lg font-black text-emerald-300">{hud.stats.peakPlanetMass}</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={handleNextSector}
                className="flex-1 py-3 px-4 rounded-xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-300 to-sky-300 hover:brightness-110 transition inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Pop Sector {hud.sector + 1}
              </button>
              <button
                onClick={handleContinueEndless}
                className="py-3 px-4 rounded-xl font-bold text-sm text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition inline-flex items-center justify-center gap-1.5"
              >
                <Compass className="w-4 h-4" />
                Sandbox
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL */}
      {hud.phase === 'defeat' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="cosmos-panel max-w-sm w-full rounded-3xl p-6 text-center">
            <h2 className="text-2xl font-black text-rose-300">STARLIGHT EXTINGUISHED</h2>
            <p className="mt-2 text-sm text-slate-300">
              Rival worlds claimed your last planet. Speak a new universe into existence!
            </p>
            <button
              onClick={handleRestartSector}
              className="mt-5 w-full py-3 rounded-xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-300 to-sky-300"
            >
              Re-Pop Sector {hud.sector}
            </button>
          </div>
        </div>
      )}

      {/* HOW TO PLAY MODAL */}
      {showHelp && (
        <div
          onClick={() => setShowHelp(false)}
          className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="cosmos-panel max-w-md w-full rounded-3xl p-6 text-left"
          >
            <h3 className="text-lg font-black text-amber-200 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-300" />
              How to Play Genesis Worlds
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <li>
                <strong className="text-sky-300">1. Move & Absorb:</strong> Pilot your active planet with{' '}
                <strong>WASD / Arrow Keys</strong> (or the <strong>Thruster Pad</strong> on touch) to pull cosmic dust
                and debris into your gravity well and evolve from an Asteroid Core into a Blazing Star.
              </li>
              <li>
                <strong className="text-amber-300">2. Slingshot Comets:</strong> Drag backward directly from your
                planet (or toggle <strong>Comet Aim</strong> / Right-Click Drag) to eject a comet along a live
                gravity-curved path. Impacts obey real momentum conservation and blast collectible chunks off rival &
                neutral planets!
              </li>
              <li>
                <strong className="text-emerald-300">3. Claim New Worlds:</strong> Orbit near a neutral planet (or a
                cracked rival planet) to lock your <strong>Genesis Claim Beam</strong>. Use{' '}
                <strong>Gravity Pulse (Space)</strong> to vacuum loose debris and speed up claiming!
              </li>
              <li>
                <strong className="text-purple-300">4. Expand Your Empire:</strong> Click/tap any of your blue planets
                (or press <strong>Tab</strong>) to pilot it, or launch comets gently into your other worlds to feed
                them mass across space.
              </li>
            </ul>
            <button
              onClick={() => setShowHelp(false)}
              className="mt-5 w-full py-2.5 rounded-xl font-bold text-sm text-slate-950 bg-amber-300 hover:bg-amber-200 transition"
            >
              Got It — Back to Space
            </button>
          </div>
        </div>
      )}

      {/* CREATION SCRIPTURE & MORAL MODAL */}
      {showScripture && (
        <div
          onClick={() => setShowScripture(false)}
          className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="cosmos-panel max-w-md w-full rounded-3xl p-6 text-left"
          >
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-amber-300">
              📖 {CREATION_MORALS[scriptureIdx].dayLabel}
            </div>
            <h3 className="mt-1 text-lg font-black text-white">
              {CREATION_MORALS[scriptureIdx].moralTitle}
            </h3>
            <blockquote className="mt-3 p-3.5 rounded-2xl bg-slate-900/90 border border-amber-300/30 text-sm italic text-amber-100 leading-relaxed">
              “{CREATION_MORALS[scriptureIdx].verse}”
              <footer className="mt-1.5 not-italic text-xs font-bold text-amber-300">
                — {CREATION_MORALS[scriptureIdx].reference}
              </footer>
            </blockquote>
            <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {CREATION_MORALS[scriptureIdx].moral}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={() => setScriptureIdx((i) => (i + 1) % CREATION_MORALS.length)}
                className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs text-amber-200 bg-slate-800 hover:bg-slate-700 border border-amber-400/35"
              >
                Next Reflection →
              </button>
              <a
                href="/bible"
                className="py-2.5 px-3 rounded-xl font-bold text-xs text-sky-200 bg-slate-800 hover:bg-slate-700 border border-sky-400/35"
              >
                Open Bible ↗
              </a>
              <button
                onClick={() => setShowScripture(false)}
                className="py-2.5 px-4 rounded-xl font-black text-xs text-slate-950 bg-amber-300 hover:bg-amber-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
