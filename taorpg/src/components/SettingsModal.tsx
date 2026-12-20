import { ChangeEvent, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  RefreshCw,
  RotateCcw,
  Settings,
  Smartphone,
  Upload,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import { CloudSyncState, GameState } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  state: GameState;
  cloudSync: CloudSyncState;
  swCachedReady: boolean;
  isOnline: boolean;
  canInstallNative: boolean;
  onClose: () => void;
  onSyncNow: () => void;
  onInstallNative: () => void;
  onCheckUpdate: () => void;
  onTogglePreference: (key: 'autoAdvanceDisciples' | 'showFloatingText', value: boolean) => void;
  onExportSave: () => string;
  onImportSave: (json: string) => boolean;
  onResetSave: () => void;
  onToast: (msg: string, tone?: 'jade' | 'gold' | 'crimson' | 'mythic') => void;
}

export function SettingsModal({
  open,
  state,
  cloudSync,
  swCachedReady,
  isOnline,
  canInstallNative,
  onClose,
  onSyncNow,
  onInstallNative,
  onCheckUpdate,
  onTogglePreference,
  onExportSave,
  onImportSave,
  onResetSave,
  onToast
}: SettingsModalProps) {
  const [pasteText, setPasteText] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleDownload = () => {
    const json = onExportSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taorpg-lineage-gen${state.generation}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Save scroll exported!', 'jade');
  };

  const handleCopy = async () => {
    const json = onExportSave();
    try {
      await navigator.clipboard.writeText(json);
      onToast('Save JSON copied to clipboard.', 'jade');
    } catch {
      setPasteText(json);
      onToast('Save JSON placed in box below.', 'gold');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      onImportSave(txt);
    });
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/55 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="taorpg-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="parchment-panel ink-brush-border flex max-h-[88dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl shadow-scroll">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink-700/15 bg-parchment-50/95 px-4 py-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-jade-600" />
            <h2 id="taorpg-settings-title" className="font-serif text-base font-bold text-ink-900">
              Sect Settings &amp; Offline App
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-ink-700/20 bg-parchment-200/80 text-ink-700 hover:bg-parchment-300"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="scroll-paper flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Manifest Database Cloud Sync Card */}
          <section className="rounded-xl border border-jade-500/40 bg-jade-100/35 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink-900">
                  {cloudSync.status === 'offline' || cloudSync.status === 'error' ? (
                    <CloudOff className="h-3.5 w-3.5 text-amber-700" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 text-jade-700" />
                  )}
                  <span>Manifest Database Cloud Sync</span>
                </div>
                <p className="mt-1 text-[10.5px] font-semibold text-ink-700">
                  {cloudSync.status === 'synced'
                    ? `All stats synced${
                        cloudSync.lastSyncedAt
                          ? ` • ${new Date(cloudSync.lastSyncedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}`
                          : ''
                      }`
                    : cloudSync.status === 'syncing'
                      ? 'Syncing all stats to Manifest PostgreSQL…'
                      : cloudSync.status === 'local'
                        ? 'Local dev preview (browser storage only)'
                        : cloudSync.errorText || 'Offline — cached locally until reconnected'}
                </p>
                <p className="mt-0.5 text-[9.5px] text-ink-600 leading-snug">
                  Auto-syncs every 15s and on major milestones across iPhone, iPad, and desktop while staying playable offline.
                </p>
              </div>
              <button
                type="button"
                disabled={cloudSync.status === 'syncing' || cloudSync.status === 'local'}
                onClick={onSyncNow}
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-colors ${
                  cloudSync.status === 'syncing' || cloudSync.status === 'local'
                    ? 'bg-parchment-300 text-ink-500 cursor-not-allowed'
                    : 'bg-jade-600 text-parchment-50 hover:bg-jade-500'
                }`}
              >
                <RefreshCw
                  className={`h-3 w-3 ${cloudSync.status === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>Sync Now</span>
              </button>
            </div>
          </section>

          {/* PWA Offline App Card (Piano-style) */}
          <section className="rounded-xl border border-jade-500/35 bg-parchment-50/95 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink-900">
                  <Smartphone className="h-3.5 w-3.5 text-jade-600" />
                  <span>Offline App (PWA)</span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-[10.5px] font-semibold text-ink-600">
                  {isOnline ? (
                    <Wifi className="h-3 w-3 shrink-0 text-jade-600" />
                  ) : (
                    <WifiOff className="h-3 w-3 shrink-0 text-imperial-600" />
                  )}
                  <span>
                    {!isOnline
                      ? 'Offline mode active (running from local cache)'
                      : swCachedReady
                        ? 'Ready offline • Cached on this device'
                        : 'Preparing offline app cache...'}
                  </span>
                </p>
                <p className="mt-1 text-[10px] text-ink-500 leading-snug">
                  On iPad/iPhone Safari, tap <strong>Share → Add to Home Screen</strong> to install TaoRPG as its own standalone app.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {canInstallNative && (
                  <button
                    type="button"
                    onClick={onInstallNative}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-jade-600 px-2.5 py-1.5 text-[10.5px] font-bold text-parchment-50 hover:bg-jade-500"
                  >
                    <Download className="h-3 w-3" />
                    <span>Install</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCheckUpdate}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-ink-700/20 bg-parchment-200 px-2.5 py-1.5 text-[10.5px] font-bold text-ink-800 hover:bg-parchment-300"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Update App</span>
                </button>
              </div>
            </div>
          </section>

          {/* Idle & RTS Preferences */}
          <section className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-3 space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink-600">
              Idle &amp; RTS Preferences
            </h3>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-ink-900">Auto-Advance Disciples</div>
                <div className="text-[10px] text-ink-500">
                  Automatically promote disciples when their Qi fills (up to Master&apos;s realm)
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.autoAdvanceDisciples}
                onChange={(e) => onTogglePreference('autoAdvanceDisciples', e.target.checked)}
                className="h-4 w-4 accent-jade-600 rounded"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer border-t border-ink-700/10 pt-2">
              <div>
                <div className="text-xs font-bold text-ink-900">Floating +Qi Numbers</div>
                <div className="text-[10px] text-ink-500">
                  Show animated +Qi numbers when tapping the meditation altar
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.showFloatingText}
                onChange={(e) => onTogglePreference('showFloatingText', e.target.checked)}
                className="h-4 w-4 accent-jade-600 rounded"
              />
            </label>
          </section>

          {/* Save Scroll Management */}
          <section className="rounded-xl border border-ink-700/15 bg-parchment-50/95 p-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink-600">
              Save Scroll (Local Backup)
            </h3>
            <p className="mt-0.5 text-[10px] text-ink-500">
              Auto-saved locally under your Manifest account ({state.cultivators.length} lineage members, {state.disciples.length} disciples).
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-jade-600 py-1.5 text-[11px] font-bold text-parchment-50 hover:bg-jade-500"
              >
                <Download className="h-3 w-3" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center rounded-lg border border-ink-700/20 bg-parchment-200 py-1.5 text-[11px] font-bold text-ink-800 hover:bg-parchment-300"
              >
                Copy JSON
              </button>
            </div>

            <div className="mt-2">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-jade-500/50 bg-jade-100/40 py-1.5 text-[11px] font-bold text-jade-700 hover:bg-jade-100/75"
              >
                <Upload className="h-3 w-3" />
                <span>Import Save JSON File</span>
              </button>
            </div>

            <div className="mt-2">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={2}
                placeholder="Or paste exported save JSON here..."
                className="w-full rounded-lg border border-ink-700/20 bg-parchment-100 p-1.5 font-mono text-[9.5px] text-ink-800 focus:border-jade-500 focus:outline-none"
              />
              {pasteText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (onImportSave(pasteText)) setPasteText('');
                  }}
                  className="mt-1 w-full rounded-lg bg-ink-900 py-1.5 text-[11px] font-bold text-parchment-100 hover:bg-ink-700"
                >
                  Load Pasted Save
                </button>
              )}
            </div>
          </section>

          {/* Reset Bloodline */}
          <section className="rounded-xl border border-cinnabar-500/35 bg-cinnabar-100/35 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="font-serif text-xs font-bold text-cinnabar-600">Reset Bloodline</h4>
                <p className="text-[10px] text-ink-700">Restart fresh from Gen 3.</p>
              </div>
              {!showResetConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-cinnabar-500/40 bg-parchment-50 px-2.5 py-1.5 text-[10.5px] font-bold text-cinnabar-600 hover:bg-cinnabar-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setShowResetConfirm(false);
                      onClose();
                    }}
                    className="rounded-lg bg-cinnabar-600 px-2.5 py-1.5 text-[10.5px] font-bold text-parchment-50"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="rounded-lg border border-ink-700/20 bg-parchment-50 px-2 py-1.5 text-[10.5px] font-bold text-ink-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
