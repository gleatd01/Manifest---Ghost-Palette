import { OcrComicItem, TypingConfig, TypingProgress } from '../types/typing';

const PROGRESS_KEY = 'typing_quest_progress_v1';
const OCR_DB_NAME = 'typing_quest_ocr_db';
const OCR_STORE = 'ocr_comics';

export const DEFAULT_CONFIG: TypingConfig = {
  configured: false,
  childName: 'Friend',
  mascot: 'owlet',
  layout: 'qwerty_us',
  inputMode: 'both',
  mistakeMode: 'stop_and_fix',
  targetWpm: 14,
  showFingerColors: true,
  showHandsGuide: true,
  showNextKeyGlow: true,
  requireShift: true,
  sfx: true,
  metronomeBpm: 0,
  readAloud: false,
  autoSentenceCaseOcr: true
};

export const DEFAULT_PROGRESS: TypingProgress = {
  config: DEFAULT_CONFIG,
  keyStats: {},
  results: {},
  totalCharsTyped: 0,
  totalMinutes: 0,
  streakDays: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  unlockedBadges: []
};

export function loadProgress(): TypingProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, config: { ...DEFAULT_CONFIG } };
    const parsed = JSON.parse(raw) as Partial<TypingProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      config: { ...DEFAULT_CONFIG, ...(parsed.config || {}) },
      keyStats: parsed.keyStats || {},
      results: parsed.results || {},
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : []
    };
  } catch {
    return { ...DEFAULT_PROGRESS, config: { ...DEFAULT_CONFIG } };
  }
}

export function saveProgress(progress: TypingProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeStars(accuracy: number, wpm: number, targetWpm: number): 1 | 2 | 3 {
  if (accuracy >= 95 && wpm >= targetWpm) return 3;
  if (accuracy >= 90) return 2;
  return 1;
}

// IndexedDB storage for locally scanned OCR comics (100% private in browser)
let memoryFallback: OcrComicItem[] = [];

function openOcrDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(OCR_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OCR_STORE)) {
          db.createObjectStore(OCR_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listOcrComics(): Promise<OcrComicItem[]> {
  const db = await openOcrDb();
  if (!db) return [...memoryFallback];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OCR_STORE, 'readonly');
      const req = tx.objectStore(OCR_STORE).getAll();
      req.onsuccess = () => {
        const items = (Array.isArray(req.result) ? req.result : []) as OcrComicItem[];
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        resolve(items);
      };
      req.onerror = () => resolve([...memoryFallback]);
    } catch {
      resolve([...memoryFallback]);
    }
  });
}

export async function saveOcrComic(item: OcrComicItem): Promise<void> {
  const db = await openOcrDb();
  if (!db) {
    memoryFallback = [item, ...memoryFallback.filter((x) => x.id !== item.id)];
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OCR_STORE, 'readwrite');
      tx.objectStore(OCR_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      memoryFallback = [item, ...memoryFallback.filter((x) => x.id !== item.id)];
      resolve();
    }
  });
}

export async function deleteOcrComic(id: string): Promise<void> {
  const db = await openOcrDb();
  if (!db) {
    memoryFallback = memoryFallback.filter((x) => x.id !== id);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(OCR_STORE, 'readwrite');
      tx.objectStore(OCR_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      memoryFallback = memoryFallback.filter((x) => x.id !== id);
      resolve();
    }
  });
}
