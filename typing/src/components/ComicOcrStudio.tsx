import React, { useRef, useState } from 'react';
import { Camera, Crop, Play, RotateCcw, ScanText, Sparkles, Trash2 } from 'lucide-react';
import { ItemResult, OcrComicItem, OcrWordBox } from '../types/typing';
import {
  CropRect,
  normalizeComicText,
  preprocessComicCanvas,
  rebuildWordBoxesForText,
  renderSampleComicToCanvas,
  runComicOcr
} from '../utils/ocrEngine';

interface ComicOcrStudioProps {
  savedComics: OcrComicItem[];
  results: Record<string, ItemResult>;
  autoSentenceCaseDefault: boolean;
  onSaveAndPlay: (comic: OcrComicItem) => void;
  onPlayExisting: (comic: OcrComicItem) => void;
  onDelete: (id: string) => void;
}

export const ComicOcrStudio: React.FC<ComicOcrStudioProps> = ({
  savedComics,
  results,
  autoSentenceCaseDefault,
  onSaveAndPlay,
  onPlayExisting,
  onDelete
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [boostContrast, setBoostContrast] = useState(true);
  const [sentenceCase, setSentenceCase] = useState(autoSentenceCaseDefault);
  const [scanning, setScanning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Result pending save
  const [pendingTitle, setPendingTitle] = useState('My Scanned Comic');
  const [pendingText, setPendingText] = useState('');
  const [pendingWords, setPendingWords] = useState<OcrWordBox[]>([]);
  const [pendingDisplayUrl, setPendingDisplayUrl] = useState('');
  const [pendingDims, setPendingDims] = useState({ w: 960, h: 420 });

  const loadImageUrl = (url: string, suggestedTitle: string) => {
    setErrorMsg('');
    setPendingText('');
    setPendingWords([]);
    setCrop(null);
    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      setSourceUrl(url);
      setPendingTitle(suggestedTitle);
    };
    img.onerror = () => setErrorMsg('Could not read that image. Please try a PNG or JPG photo.');
    img.src = url;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const niceTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'My Scanned Comic';
        loadImageUrl(reader.result, niceTitle);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLoadSample = () => {
    const sample = renderSampleComicToCanvas();
    const url = sample.toDataURL('image/png');
    loadImageUrl(url, 'Pip & the Sunny Cloud Train (Sample OCR)');
  };

  const getRelPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = previewRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl || scanning) return;
    const pt = getRelPoint(e);
    dragStartRef.current = pt;
    setCrop({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const pt = getRelPoint(e);
    const sx = dragStartRef.current.x;
    const sy = dragStartRef.current.y;
    setCrop({
      x: Math.min(sx, pt.x),
      y: Math.min(sy, pt.y),
      w: Math.abs(pt.x - sx),
      h: Math.abs(pt.y - sy)
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    if (crop && (crop.w < 0.05 || crop.h < 0.05)) {
      setCrop(null);
    }
  };

  const handleScan = async () => {
    if (!sourceImg) return;
    setScanning(true);
    setErrorMsg('');
    setProgressPct(2);
    setProgressText('Preparing comic image...');
    try {
      const { ocrCanvas, displayDataUrl, width, height } = preprocessComicCanvas(sourceImg, {
        crop,
        boostContrast
      });
      const out = await runComicOcr(ocrCanvas, {
        autoSentenceCase: sentenceCase,
        onProgress: (pct, status) => {
          setProgressPct(pct);
          setProgressText(status);
        }
      });
      setPendingDisplayUrl(displayDataUrl);
      setPendingDims({ w: width, h: height });
      setPendingWords(out.words);
      setPendingText(out.text);
      if (!out.text) {
        setErrorMsg('No words detected yet. Try cropping tightly around one speech bubble or type the text manually below!');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `OCR could not finish (${err.message}). If offline, you can type the bubble words in the box below!`
          : 'OCR failed. Check your connection or type the bubble text below.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleSaveAndStart = () => {
    const clean = normalizeComicText(pendingText, false);
    if (!clean) {
      setErrorMsg('Please scan or type at least one word before saving.');
      return;
    }
    const item: OcrComicItem = {
      id: `ocr_${Date.now().toString(36)}`,
      title: pendingTitle.trim() || 'My Scanned Comic',
      imageDataUrl: pendingDisplayUrl || sourceUrl || '',
      imageWidth: pendingDims.w,
      imageHeight: pendingDims.h,
      text: clean,
      words: rebuildWordBoxesForText(clean, pendingWords),
      createdAt: new Date().toISOString()
    };
    onSaveAndPlay(item);
  };

  return (
    <div className="space-y-4">
      <div className="comic-card rounded-3xl bg-[#fffdf7] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900 sm:text-xl">
              Comic OCR Studio (100% Private in Browser)
            </h2>
            <p className="text-xs font-semibold text-slate-600">
              Snap a photo of any age-appropriate comic or storybook page—words turn green right on the comic as kids type!
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-sky-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow hover:bg-sky-300"
            >
              <Camera size={15} /> Upload / Snap Comic
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-amber-300 px-3.5 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-200"
            >
              <Sparkles size={15} /> Try Sample Comic OCR
            </button>
          </div>
        </div>

        {/* Upload / Preview + Crop area */}
        {sourceUrl ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1">
                <Crop size={14} /> Optional: Drag on the image to crop one panel or speech bubble.
              </span>
              {crop && (
                <button
                  type="button"
                  onClick={() => setCrop(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-400 bg-white px-2.5 py-0.5 text-[11px] font-bold hover:bg-slate-100"
                >
                  <RotateCcw size={12} /> Reset Crop
                </button>
              )}
            </div>

            <div
              ref={previewRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="relative mx-auto w-fit max-w-full cursor-crosshair overflow-hidden rounded-2xl border-2 border-slate-800 bg-slate-200 select-none touch-none"
            >
              <img
                src={sourceUrl}
                alt="Comic upload preview"
                draggable={false}
                className="block max-h-[340px] w-auto max-w-full"
              />
              {crop && crop.w > 0.01 && crop.h > 0.01 && (
                <div
                  className="pointer-events-none absolute border-4 border-amber-400 bg-amber-300/20"
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`
                  }}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold">
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={boostContrast}
                    onChange={(e) => setBoostContrast(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>Comic Contrast Boost</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={sentenceCase}
                    onChange={(e) => setSentenceCase(e.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>Convert ALL-CAPS to Sentence case</span>
                </label>
              </div>
              <button
                type="button"
                disabled={scanning}
                onClick={handleScan}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 px-4 py-2 text-xs font-black shadow ${
                  scanning
                    ? 'bg-slate-300 text-slate-600 cursor-wait'
                    : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                }`}
              >
                <ScanText size={15} /> {scanning ? `Scanning ${progressPct}%...` : 'Scan Comic Text (OCR)'}
              </button>
            </div>

            {scanning && (
              <div className="space-y-1">
                <div className="h-3 overflow-hidden rounded-full border-2 border-slate-800 bg-white">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="text-center text-[11px] font-bold capitalize text-slate-600">
                  {progressText}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-amber-50/70 px-4 py-10 text-center space-y-2">
            <p className="text-sm font-black text-slate-800">
              No comic image loaded yet!
            </p>
            <p className="text-xs font-semibold text-slate-600">
              Upload a family-friendly comic photo from your device or click <b>Try Sample Comic OCR</b> above to watch Tesseract.js read speech bubbles right in your browser.
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Verify / Edit OCR Result */}
        {pendingDisplayUrl && (
          <div className="space-y-3 rounded-2xl border-2 border-indigo-400 bg-indigo-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black uppercase tracking-wide text-indigo-900">
                Check &amp; Edit Detected Words ({pendingWords.length} word boxes aligned!)
              </div>
            </div>
            <input
              value={pendingTitle}
              onChange={(e) => setPendingTitle(e.target.value)}
              placeholder="Comic title..."
              className="w-full rounded-xl border-2 border-slate-800 bg-white px-3 py-1.5 text-sm font-extrabold text-slate-900"
            />
            <textarea
              value={pendingText}
              onChange={(e) => setPendingText(e.target.value)}
              rows={3}
              placeholder="Edit scanned words or type speech bubble text..."
              className="w-full rounded-xl border-2 border-slate-800 bg-white p-3 font-typing text-sm font-bold text-slate-900"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingText((t) => normalizeComicText(t, true))}
                className="rounded-xl border-2 border-slate-800 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-800 hover:bg-amber-100"
              >
                Auto Sentence-Case
              </button>
              <button
                type="button"
                onClick={handleSaveAndStart}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
              >
                <Play size={14} /> Save &amp; Type This Comic!
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Local OCR Comics Library */}
      {savedComics.length > 0 && (
        <div className="comic-card rounded-3xl bg-white p-4 space-y-3">
          <h3 className="text-base font-black text-slate-900">
            My Saved Comic Scans ({savedComics.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedComics.map((c) => {
              const res = results[`ocr_${c.id}`];
              return (
                <div key={c.id} className="comic-card-soft flex flex-col overflow-hidden rounded-2xl bg-[#fffdf7]">
                  <div className="h-28 overflow-hidden border-b-2 border-slate-800 bg-slate-200">
                    {c.imageDataUrl && (
                      <img src={c.imageDataUrl} alt={c.title} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3 space-y-2">
                    <div>
                      <div className="truncate text-sm font-black text-slate-900">{c.title}</div>
                      <div className="line-clamp-2 text-[11px] font-semibold text-slate-600">{c.text}</div>
                      {res && (
                        <div className="mt-1 text-[11px] font-black text-amber-600">
                          {'★'.repeat(res.stars)}{'☆'.repeat(3 - res.stars)} • Best {res.bestWpm} WPM ({res.bestAccuracy}%)
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onPlayExisting(c)}
                        className="flex-1 rounded-xl border-2 border-slate-900 bg-emerald-400 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-300"
                      >
                        Type It!
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(c.id)}
                        className="rounded-xl border-2 border-slate-800 bg-rose-100 px-2.5 py-1.5 text-rose-700 hover:bg-rose-200"
                        title="Delete scan"
                        aria-label={`Delete ${c.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
