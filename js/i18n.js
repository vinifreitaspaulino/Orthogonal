/**
 * Decoupled i18n & Data Loader
 */

export const DEFAULT_LOCALE = 'pt-BR';

let currentLocale = DEFAULT_LOCALE;
const localeCache = new Map();
let coreCache = null;

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${url}`);
  }
  return res.json();
}

export async function loadCoreData(appVersion = '1.0.0') {
  if (coreCache) return coreCache;
  const v = `?v=${encodeURIComponent(appVersion)}`;
  const [dimensions, questions, careers, archetypes, figures] = await Promise.all([
    fetchJson(`./data/core/dimensions.json${v}`),
    fetchJson(`./data/core/questions.json${v}`),
    fetchJson(`./data/core/careers.json${v}`),
    fetchJson(`./data/core/archetypes.json${v}`),
    fetchJson(`./data/core/figures.json${v}`),
  ]);
  coreCache = {
    dimensions: dimensions.dimensions,
    questions: questions.questions,
    careers: careers.careers,
    archetypes: archetypes.archetypes,
    figures: figures.figures,
  };
  return coreCache;
}

export async function loadLocale(locale = DEFAULT_LOCALE, appVersion = '1.0.0') {
  const v = `?v=${encodeURIComponent(appVersion)}`;
  if (!localeCache.has(DEFAULT_LOCALE) && locale !== DEFAULT_LOCALE) {
    await loadLocale(DEFAULT_LOCALE, appVersion);
  }
  if (localeCache.has(locale)) {
    currentLocale = locale;
    return localeCache.get(locale);
  }

  const base = `./data/i18n/${locale}`;
  const [ui, dimensions, questions, careers, archetypes, figures, methodology] = await Promise.all([
    fetchJson(`${base}/ui.json${v}`),
    fetchJson(`${base}/dimensions.json${v}`),
    fetchJson(`${base}/questions.json${v}`),
    fetchJson(`${base}/careers.json${v}`),
    fetchJson(`${base}/archetypes.json${v}`),
    fetchJson(`${base}/figures.json${v}`),
    fetchJson(`${base}/methodology.json${v}`),
  ]);

  const bundle = { ui, dimensions, questions, careers, archetypes, figures, methodology };
  localeCache.set(locale, bundle);
  currentLocale = locale;
  return bundle;
}

export function getLocale() {
  return currentLocale;
}

export function getLocaleData(section = null) {
  const bundle = localeCache.get(currentLocale) || localeCache.get(DEFAULT_LOCALE);
  if (!bundle) return null;
  return section ? bundle[section] : bundle;
}

export function getCoreData() {
  return coreCache;
}

function resolvePath(obj, keyPath) {
  if (!obj || !keyPath) return undefined;
  return keyPath.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

export function t(keyPath, params = {}) {
  const active = localeCache.get(currentLocale)?.ui;
  let value = resolvePath(active, keyPath);

  if (value === undefined && currentLocale !== DEFAULT_LOCALE) {
    const fallback = localeCache.get(DEFAULT_LOCALE)?.ui;
    value = resolvePath(fallback, keyPath);
    if (value !== undefined) {
      console.warn(`[i18n] Missing key "${keyPath}" in ${currentLocale}, using ${DEFAULT_LOCALE}`);
    }
  }

  if (value === undefined) {
    console.warn(`[i18n] Missing key "${keyPath}"`);
    return keyPath;
  }

  if (typeof value !== 'string') return value;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name) =>
    params[name] !== undefined ? String(params[name]) : `{{${name}}}`
  );
}

export function formatDate(isoString) {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat(currentLocale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatPct(val) {
  const num = Math.round(Number(val) || 0);
  return `${num}%`;
}
