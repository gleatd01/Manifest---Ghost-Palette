import { OcrWordBox } from '../types/typing';

export interface CropRect {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
}

export function cleanTypableAscii(raw: string): string {
  return raw
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, ' ')
    .trim();
}

export function toSmartSentenceCase(text: string): string {
  const letters = text.match(/[A-Za-z]/g) || [];
  const uppers = text.match(/[A-Z]/g) || [];
  const isMostlyCaps = letters.length >= 4 && uppers.length / letters.length > 0.7;
  if (!isMostlyCaps) return text;

  const lowered = text.toLowerCase();
  let result = lowered.replace(/(^|[.!?]\s+|"\s*)([a-z])/g, (_, prefix: string, ch: string) => {
    return `${prefix}${ch.toUpperCase()}`;
  });
  result = result.replace(/\bi\b/g, 'I').replace(/\bi'([a-z]+)/g, "I'$1");
  return result;
}

export function normalizeComicText(raw: string, autoSentenceCase: boolean): string {
  const ascii = cleanTypableAscii(raw);
  return autoSentenceCase ? toSmartSentenceCase(ascii) : ascii;
}

export function preprocessComicCanvas(
  img: HTMLImageElement,
  options: { crop?: CropRect | null; boostContrast: boolean }
): { ocrCanvas: HTMLCanvasElement; displayDataUrl: string; width: number; height: number } {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const crop = options.crop && options.crop.w > 0.04 && options.crop.h > 0.04
    ? options.crop
    : { x: 0, y: 0, w: 1, h: 1 };

  const sx = Math.max(0, Math.round(crop.x * srcW));
  const sy = Math.max(0, Math.round(crop.y * srcH));
  const sw = Math.max(10, Math.min(srcW - sx, Math.round(crop.w * srcW)));
  const sh = Math.max(10, Math.min(srcH - sy, Math.round(crop.h * srcH)));

  const maxW = 1400;
  const scale = sw > maxW ? maxW / sw : 1;
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = dw;
  colorCanvas.height = dh;
  const cCtx = colorCanvas.getContext('2d')!;
  cCtx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  const displayDataUrl = colorCanvas.toDataURL('image/jpeg', 0.86);

  const ocrCanvas = document.createElement('canvas');
  ocrCanvas.width = dw;
  ocrCanvas.height = dh;
  const oCtx = ocrCanvas.getContext('2d')!;
  oCtx.drawImage(colorCanvas, 0, 0);

  if (options.boostContrast) {
    const imgData = oCtx.getImageData(0, 0, dw, dh);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // Gentle comic bubble contrast boost to crisp up dark ink against light bubbles
      const stretched = Math.max(0, Math.min(255, (lum - 132) * 2.1 + 145));
      const v = lum > 175 ? 255 : stretched;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
    oCtx.putImageData(imgData, 0, 0);
  }

  return { ocrCanvas, displayDataUrl, width: dw, height: dh };
}

interface RawWordLike {
  text?: string;
  confidence?: number;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
}

interface RawRecognizeData {
  text?: string;
  words?: RawWordLike[];
  blocks?: {
    paragraphs?: {
      lines?: {
        words?: RawWordLike[];
      }[];
    }[];
  }[];
}

function extractRawWords(data: RawRecognizeData): RawWordLike[] {
  if (Array.isArray(data.words) && data.words.length > 0) {
    return data.words;
  }
  const out: RawWordLike[] = [];
  for (const block of data.blocks || []) {
    for (const para of block.paragraphs || []) {
      for (const line of para.lines || []) {
        for (const w of line.words || []) {
          out.push(w);
        }
      }
    }
  }
  return out;
}

export async function runComicOcr(
  imageCanvas: HTMLCanvasElement,
  options: { autoSentenceCase: boolean; onProgress?: (pct: number, status: string) => void }
): Promise<{ text: string; words: OcrWordBox[] }> {
  options.onProgress?.(5, 'Loading OCR engine...');
  const tesseract = await import('tesseract.js');
  const worker = await tesseract.createWorker('eng', 1, {
    logger: (m: { status?: string; progress?: number }) => {
      const pct = Math.max(5, Math.min(98, Math.round((m.progress || 0) * 100)));
      const label = m.status ? m.status.replace(/_/g, ' ') : 'Scanning comic text...';
      options.onProgress?.(pct, label);
    }
  });

  try {
    const result = await worker.recognize(imageCanvas);
    const data = result.data as unknown as RawRecognizeData;
    const rawWords = extractRawWords(data)
      .map((w) => ({
        text: cleanTypableAscii(w.text || ''),
        confidence: w.confidence ?? 100,
        bbox: w.bbox
      }))
      .filter((w) => w.text.length > 0 && w.bbox && w.confidence >= 25);

    const wImg = Math.max(1, imageCanvas.width);
    const hImg = Math.max(1, imageCanvas.height);

    if (rawWords.length === 0) {
      const fallbackText = normalizeComicText(data.text || '', options.autoSentenceCase);
      return { text: fallbackText, words: [] };
    }

    const joinedRaw = rawWords.map((w) => w.text).join(' ');
    const finalText = normalizeComicText(joinedRaw, options.autoSentenceCase);
    const finalTokens = finalText.split(' ');

    const boxes: OcrWordBox[] = [];
    let cursor = 0;
    for (let i = 0; i < rawWords.length; i++) {
      const rw = rawWords[i];
      const tok = finalTokens[i] || rw.text;
      const startIdx = cursor;
      const endIdx = cursor + tok.length;
      cursor = endIdx + 1;
      const b = rw.bbox!;
      boxes.push({
        text: tok,
        startIdx,
        endIdx,
        x: Math.max(0, b.x0 / wImg),
        y: Math.max(0, b.y0 / hImg),
        w: Math.max(0.01, (b.x1 - b.x0) / wImg),
        h: Math.max(0.01, (b.y1 - b.y0) / hImg)
      });
    }

    options.onProgress?.(100, 'Done!');
    return { text: finalText, words: boxes };
  } finally {
    await worker.terminate();
  }
}

export function rebuildWordBoxesForText(editedText: string, oldWords: OcrWordBox[]): OcrWordBox[] {
  const tokens = editedText.split(/\s+/).filter(Boolean);
  if (tokens.length === oldWords.length && oldWords.length > 0) {
    let cursor = 0;
    return tokens.map((tok, i) => {
      const startIdx = cursor;
      const endIdx = cursor + tok.length;
      cursor = endIdx + 1;
      return { ...oldWords[i], text: tok, startIdx, endIdx };
    });
  }
  return oldWords.filter((w) => w.endIdx <= editedText.length);
}

// Built-in canvas-rendered demo comic so anyone can immediately test real Tesseract.js OCR
export function renderSampleComicToCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Panel 1
  const drawPanel = (x: number, y: number, w: number, h: number, bg1: string, bg2: string) => {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, bg1);
    grad.addColorStop(1, bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(x, y, w, h);
  };

  drawPanel(20, 20, 445, 380, '#7dd3fc', '#fef3c7');
  // Fluffy clouds + sun
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(385, 95, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(110, 340, 62, 0, Math.PI * 2);
  ctx.arc(180, 330, 74, 0, Math.PI * 2);
  ctx.arc(265, 345, 58, 0, Math.PI * 2);
  ctx.fill();
  // Cute owl silhouette
  ctx.fillStyle = '#7c3aed';
  ctx.beginPath();
  ctx.ellipse(235, 295, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(220, 276, 12, 0, Math.PI * 2);
  ctx.arc(250, 276, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(220, 276, 5, 0, Math.PI * 2);
  ctx.arc(250, 276, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(235, 286);
  ctx.lineTo(226, 298);
  ctx.lineTo(244, 298);
  ctx.closePath();
  ctx.fill();

  // Speech bubble 1 (clean crisp high-contrast comic lettering)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(45, 42, 335, 130, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 31px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText('PIP! LOOK AT THE', 68, 92);
  ctx.fillText('SUNNY CLOUD TRAIN!', 68, 138);

  // Panel 2
  drawPanel(495, 20, 445, 380, '#a5b4fc', '#fbcfe8');
  // Train shape
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(620, 260, 170, 90);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(740, 210, 42, 55);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(660, 355, 24, 0, Math.PI * 2);
  ctx.arc(750, 355, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(650, 280, 46, 36);

  // Speech bubble 2
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(520, 42, 395, 130, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText('HOLD ON TIGHT! WE', 544, 92);
  ctx.fillText('FLY TO STORY ISLAND!', 544, 138);

  return canvas;
}
