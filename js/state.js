/**
 * Local State Store & Safe localStorage Persistence
 */

const KEYS = {
  DRAFT: 'orthogonal:v1:draft',
  HISTORY: 'orthogonal:v1:history',
  PREFS: 'orthogonal:v1:prefs',
};

const MAX_HISTORY = 50;

let memoryFallback = {
  draft: null,
  history: [],
  prefs: { locale: 'pt-BR', reducedMotion: false },
};
let storageAvailable = true;
let onStorageError = null;

export function setStorageErrorHandler(fn) {
  onStorageError = fn;
}

export function isStorageAvailable() {
  return storageAvailable;
}

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    storageAvailable = false;
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    storageAvailable = true;
    return true;
  } catch {
    storageAvailable = false;
    if (typeof onStorageError === 'function') {
      onStorageError();
    }
    return false;
  }
}

function removeKey(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    storageAvailable = false;
  }
}

export function sanitizeLabel(text, maxLen = 30) {
  if (typeof text !== 'string') return '';
  return text.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function getDraft() {
  const data = storageAvailable ? readJson(KEYS.DRAFT, null) : memoryFallback.draft;
  if (!data || typeof data !== 'object') return null;
  if (data.mode !== 'quick' && data.mode !== 'full') return null;
  if (typeof data.currentIndex !== 'number' || !Number.isFinite(data.currentIndex)) return null;
  if (!data.answers || typeof data.answers !== 'object') return null;
  return data;
}

export function saveDraft(draft) {
  const clean = {
    mode: draft.mode === 'full' ? 'full' : 'quick',
    currentIndex: Math.max(0, Math.floor(Number(draft.currentIndex) || 0)),
    answers: { ...draft.answers },
    updatedAt: new Date().toISOString(),
  };
  memoryFallback.draft = clean;
  writeJson(KEYS.DRAFT, clean);
  return clean;
}

export function clearDraft() {
  memoryFallback.draft = null;
  removeKey(KEYS.DRAFT);
}

export function getHistory() {
  const data = storageAvailable ? readJson(KEYS.HISTORY, []) : memoryFallback.history;
  if (!Array.isArray(data)) return [];
  return data.filter((item) => item && typeof item.id === 'string' && typeof item.token === 'string');
}

export function addHistoryEntry(entry) {
  const list = getHistory();
  const clean = {
    id: entry.id || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    label: sanitizeLabel(entry.label || '', 30),
    createdAt: entry.createdAt || new Date().toISOString(),
    mode: entry.mode === 'full' ? 'full' : 'quick',
    token: String(entry.token || ''),
    topCareerSlug: String(entry.topCareerSlug || ''),
    archetypeSlug: String(entry.archetypeSlug || ''),
    compass: {
      x: Number(entry.compass?.x ?? 0),
      y: Number(entry.compass?.y ?? 0),
    },
  };
  const next = [clean, ...list].slice(0, MAX_HISTORY);
  memoryFallback.history = next;
  writeJson(KEYS.HISTORY, next);
  return clean;
}

export function renameHistoryEntry(id, newLabel) {
  const list = getHistory();
  const cleanLabel = sanitizeLabel(newLabel, 30);
  const next = list.map((item) => (item.id === id ? { ...item, label: cleanLabel } : item));
  memoryFallback.history = next;
  writeJson(KEYS.HISTORY, next);
  return next;
}

export function deleteHistoryEntry(id) {
  const list = getHistory();
  const next = list.filter((item) => item.id !== id);
  memoryFallback.history = next;
  writeJson(KEYS.HISTORY, next);
  return next;
}

export function clearHistory() {
  memoryFallback.history = [];
  removeKey(KEYS.HISTORY);
}

export function getPrefs() {
  const data = storageAvailable ? readJson(KEYS.PREFS, null) : memoryFallback.prefs;
  if (!data || typeof data !== 'object') {
    return { locale: 'pt-BR', reducedMotion: false };
  }
  return {
    locale: typeof data.locale === 'string' ? data.locale : 'pt-BR',
    reducedMotion: Boolean(data.reducedMotion),
  };
}

export function savePrefs(prefs) {
  const clean = { ...getPrefs(), ...prefs };
  memoryFallback.prefs = clean;
  writeJson(KEYS.PREFS, clean);
  return clean;
}
