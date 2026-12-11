/**
 * ChessNuts Internationalization (i18n) Engine
 *
 * Zero-dependency vanilla ESM resolver supporting:
 * - Dot-separated nested key lookups (`resolvePath`)
 * - Named `{paramName}` placeholder interpolation (`interpolate`)
 * - Deterministic fallback chain (`activeLocale -> 'en' -> '[missing:key]' | key`)
 * - Array pools (`tArray`) and non-repeating mascot reactions (`pickReaction`)
 * - Browser locale detection (`fr* -> 'fr'`, else `'en'`), `chessnuts_locale`
 *   persistence, `<html lang="...">` synchronization, and reactive listeners.
 */

export const DEFAULT_LOCALE = 'en';
export const SUPPORTED_LOCALES = Object.freeze(['en', 'fr']);
export const LOCALE_STORAGE_KEY = 'chessnuts_locale';

/**
 * Safely retrieve the global localStorage object without throwing in
 * restricted or headless environments.
 *
 * @returns {Storage | null}
 */
function getGlobalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted privacy contexts.
  }
  return null;
}

/**
 * Safely retrieve a global browser object property.
 *
 * @param {'document' | 'navigator'} prop
 * @returns {any}
 */
function getGlobalHost(prop) {
  try {
    if (typeof globalThis !== 'undefined' && globalThis[prop]) {
      return globalThis[prop];
    }
  } catch {
    // Ignore host access errors.
  }
  return null;
}

/**
 * Normalize a BCP-47 locale tag (e.g. `'fr-CA'`, `'EN-us'`) to a short
 * lowercase language code (`'fr'`, `'en'`).
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeLocale(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.startsWith('fr')) return 'fr';
  if (trimmed.startsWith('en')) return 'en';
  const base = trimmed.split(/[-_]/)[0];
  return base || null;
}

/**
 * Look up a dot-delimited path inside a nested dictionary object.
 * Guards against prototype chain lookups.
 *
 * @param {Record<string, unknown> | undefined} dict
 * @param {string} key
 * @returns {unknown}
 */
export function resolvePath(dict, key) {
  if (!dict || typeof dict !== 'object' || typeof key !== 'string' || !key) {
    return undefined;
  }
  return key.split('.').reduce((acc, segment) => {
    if (acc && typeof acc === 'object' && Object.prototype.hasOwnProperty.call(acc, segment)) {
      return acc[segment];
    }
    return undefined;
  }, dict);
}

/**
 * Replace `{paramName}` tokens inside a localized template string.
 * Unprovided placeholders are preserved verbatim so missing params stay visible.
 *
 * @param {string} template
 * @param {Record<string, string | number | boolean>} [params]
 * @returns {string}
 */
export function interpolate(template, params = {}) {
  if (typeof template !== 'string') return String(template ?? '');
  if (!params || typeof params !== 'object') return template;
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name) => {
    if (
      Object.prototype.hasOwnProperty.call(params, name) &&
      params[name] !== undefined &&
      params[name] !== null
    ) {
      return String(params[name]);
    }
    return match;
  });
}

/**
 * Detect the preferred locale from persisted storage first, then `navigator.language`.
 * Languages starting with `fr` resolve to `'fr'`; all others default to `'en'`.
 *
 * @param {object} [options]
 * @param {Pick<Storage, 'getItem'> | null} [options.storage]
 * @param {{ language?: string, languages?: readonly string[] } | null} [options.navigator]
 * @param {readonly string[]} [options.supportedLocales]
 * @param {string} [options.fallbackLocale='en']
 * @returns {string}
 */
export function detectLocale({
  storage = null,
  navigator: nav = null,
  supportedLocales = SUPPORTED_LOCALES,
  fallbackLocale = DEFAULT_LOCALE,
} = {}) {
  const allowed = new Set(supportedLocales);

  if (storage && typeof storage.getItem === 'function') {
    try {
      const persisted = normalizeLocale(storage.getItem(LOCALE_STORAGE_KEY));
      if (persisted && allowed.has(persisted)) {
        return persisted;
      }
    } catch {
      // Ignore storage read failures and fall through to navigator detection.
    }
  }

  const navLanguage =
    (nav && typeof nav.language === 'string' && nav.language) ||
    (nav && Array.isArray(nav.languages) && typeof nav.languages[0] === 'string' && nav.languages[0]) ||
    '';

  const detected = normalizeLocale(navLanguage);
  if (detected === 'fr' && allowed.has('fr')) {
    return 'fr';
  }

  return allowed.has(fallbackLocale) ? fallbackLocale : DEFAULT_LOCALE;
}

/**
 * Synchronize `<html lang="...">` on a document-like object when available.
 *
 * @param {{ documentElement?: { setAttribute?: (k: string, v: string) => void } } | null} doc
 * @param {string} locale
 */
function syncDocumentLang(doc, locale) {
  try {
    if (doc && doc.documentElement && typeof doc.documentElement.setAttribute === 'function') {
      doc.documentElement.setAttribute('lang', locale);
    }
  } catch {
    // Ignore DOM sync errors in non-browser environments.
  }
}

/**
 * Create an isolated i18n instance.
 *
 * @param {object} [options]
 * @param {Record<string, Record<string, unknown>>} [options.dictionaries={}]
 * @param {string} [options.locale]
 * @param {string} [options.fallbackLocale='en']
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [options.storage]
 * @param {{ documentElement?: { setAttribute?: (k: string, v: string) => void } } | null} [options.document]
 * @param {{ language?: string, languages?: readonly string[] } | null} [options.navigator]
 * @param {boolean} [options.devMode=false]
 * @param {() => number} [options.random=Math.random]
 */
export function createI18n({
  dictionaries = {},
  locale,
  fallbackLocale = DEFAULT_LOCALE,
  storage = undefined,
  document: docOption = undefined,
  navigator: navOption = undefined,
  devMode = false,
  random = Math.random,
} = {}) {
  const resolvedStorage = storage === undefined ? getGlobalStorage() : storage;
  const resolvedDocument = docOption === undefined ? getGlobalHost('document') : docOption;
  const resolvedNavigator = navOption === undefined ? getGlobalHost('navigator') : navOption;

  /** @type {Record<string, Record<string, unknown>>} */
  const dictStore = {};
  for (const [code, dict] of Object.entries(dictionaries || {})) {
    const normalized = normalizeLocale(code) || code;
    if (dict && typeof dict === 'object') {
      dictStore[normalized] = dict;
    }
  }

  /** @type {Set<(nextLocale: string, previousLocale: string) => void>} */
  const listeners = new Set();

  function getAvailableLocales() {
    const keys = Object.keys(dictStore);
    return keys.length > 0 ? keys : SUPPORTED_LOCALES;
  }

  function isLocaleAllowed(candidate) {
    if (!candidate) return false;
    const keys = Object.keys(dictStore);
    if (keys.length > 0) {
      return Object.prototype.hasOwnProperty.call(dictStore, candidate);
    }
    return SUPPORTED_LOCALES.includes(candidate);
  }

  const normalizedExplicit = normalizeLocale(locale);
  let currentLocale =
    normalizedExplicit && isLocaleAllowed(normalizedExplicit)
      ? normalizedExplicit
      : detectLocale({
          storage: resolvedStorage,
          navigator: resolvedNavigator,
          supportedLocales: getAvailableLocales(),
          fallbackLocale,
        });

  syncDocumentLang(resolvedDocument, currentLocale);

  /**
   * Register or update one or more locale dictionaries.
   *
   * @param {Record<string, Record<string, unknown>>} nextDictionaries
   * @returns {string[]}
   */
  function registerDictionaries(nextDictionaries = {}) {
    if (!nextDictionaries || typeof nextDictionaries !== 'object') {
      return Object.keys(dictStore);
    }
    for (const [code, dict] of Object.entries(nextDictionaries)) {
      const normalized = normalizeLocale(code) || code;
      if (dict && typeof dict === 'object') {
        dictStore[normalized] = dict;
      }
    }
    return Object.keys(dictStore);
  }

  /**
   * Return the active locale code (e.g. `'en'` or `'fr'`).
   *
   * @returns {string}
   */
  function getLocale() {
    return currentLocale;
  }

  /**
   * Switch the active locale, persist under `chessnuts_locale`, sync
   * `<html lang="...">`, and notify subscribed listeners.
   *
   * @param {string} nextLocale
   * @param {{ persist?: boolean }} [options]
   * @returns {string}
   */
  function setLocale(nextLocale, { persist = true } = {}) {
    const normalized = normalizeLocale(nextLocale);
    if (!normalized || !isLocaleAllowed(normalized)) {
      return currentLocale;
    }

    const previousLocale = currentLocale;
    currentLocale = normalized;
    syncDocumentLang(resolvedDocument, currentLocale);

    if (persist && resolvedStorage && typeof resolvedStorage.setItem === 'function') {
      try {
        resolvedStorage.setItem(LOCALE_STORAGE_KEY, currentLocale);
      } catch {
        // Ignore storage write errors (e.g. private browsing quota).
      }
    }

    if (currentLocale !== previousLocale) {
      for (const listener of Array.from(listeners)) {
        listener(currentLocale, previousLocale);
      }
    }

    return currentLocale;
  }

  /**
   * Subscribe to locale change events.
   *
   * @param {(nextLocale: string, previousLocale: string) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  function onLocaleChange(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /**
   * Translate a dot-separated key with optional `{param}` interpolation.
   * Fallback chain: active locale -> fallback locale (`en`) -> `[missing:key]`
   * in dev mode or raw `key` in production mode.
   *
   * @param {string} key
   * @param {Record<string, string | number | boolean>} [params={}]
   * @returns {string}
   */
  function t(key, params = {}) {
    const activeVal = resolvePath(dictStore[currentLocale], key);
    if (typeof activeVal === 'string') {
      return interpolate(activeVal, params);
    }

    const fallbackVal = resolvePath(dictStore[fallbackLocale], key);
    if (typeof fallbackVal === 'string') {
      return interpolate(fallbackVal, params);
    }

    const safeKey = typeof key === 'string' ? key : String(key ?? '');
    return devMode ? `[missing:${safeKey}]` : safeKey;
  }

  /**
   * Resolve a localized array of strings (e.g. mascot reaction pools).
   * Falls back to `fallbackLocale` when absent or empty in the active locale.
   *
   * @param {string} key
   * @returns {string[]}
   */
  function tArray(key) {
    const activeVal = resolvePath(dictStore[currentLocale], key);
    if (Array.isArray(activeVal)) {
      const strings = activeVal.filter((entry) => typeof entry === 'string');
      if (strings.length > 0) return strings;
    }

    const fallbackVal = resolvePath(dictStore[fallbackLocale], key);
    if (Array.isArray(fallbackVal)) {
      return fallbackVal.filter((entry) => typeof entry === 'string');
    }

    return [];
  }

  /**
   * Pick a random reaction from a localized pool while guaranteeing that
   * `lastIndex` is never repeated back-to-back when the pool has > 1 entries.
   *
   * Accepts either a full dot-separated key (e.g. `'mascot.reactions.blunder'`)
   * or a shorthand category name under `mascot.reactions.*` (e.g. `'blunder'`).
   *
   * @param {string} poolKey
   * @param {number} [lastIndex=-1]
   * @returns {{ text: string, index: number }}
   */
  function pickReaction(poolKey, lastIndex = -1) {
    let pool = tArray(poolKey);
    if (pool.length === 0 && typeof poolKey === 'string' && !poolKey.includes('.')) {
      pool = tArray(`mascot.reactions.${poolKey}`);
    }

    if (pool.length === 0) {
      const safeKey = typeof poolKey === 'string' ? poolKey : String(poolKey ?? '');
      return {
        text: devMode ? `[missing:${safeKey}]` : safeKey,
        index: -1,
      };
    }

    if (pool.length === 1) {
      return { text: pool[0], index: 0 };
    }

    const normalizedLast =
      Number.isInteger(lastIndex) && lastIndex >= 0 && lastIndex < pool.length ? lastIndex : -1;

    const rawRoll = Number(random());
    const clampedRoll = Number.isFinite(rawRoll) ? Math.min(Math.max(rawRoll, 0), 0.999999999999) : 0;

    let nextIndex;
    if (normalizedLast !== -1) {
      nextIndex = Math.floor(clampedRoll * (pool.length - 1));
      if (nextIndex >= normalizedLast) {
        nextIndex += 1;
      }
    } else {
      nextIndex = Math.floor(clampedRoll * pool.length);
    }

    return {
      text: pool[nextIndex],
      index: nextIndex,
    };
  }

  return Object.freeze({
    registerDictionaries,
    t,
    tArray,
    pickReaction,
    setLocale,
    getLocale,
    onLocaleChange,
  });
}

// Default singleton instance and convenience exports
let defaultInstance = createI18n();

/**
 * Initialize or re-initialize the default i18n singleton.
 *
 * @param {Parameters<typeof createI18n>[0]} [options]
 */
export function initI18n(options = {}) {
  defaultInstance = createI18n(options);
  return defaultInstance;
}

export function registerDictionaries(dictionaries) {
  return defaultInstance.registerDictionaries(dictionaries);
}

export function t(key, params) {
  return defaultInstance.t(key, params);
}

export function tArray(key) {
  return defaultInstance.tArray(key);
}

export function pickReaction(poolKey, lastIndex) {
  return defaultInstance.pickReaction(poolKey, lastIndex);
}

export function setLocale(nextLocale, options) {
  return defaultInstance.setLocale(nextLocale, options);
}

export function getLocale() {
  return defaultInstance.getLocale();
}

export function onLocaleChange(listener) {
  return defaultInstance.onLocaleChange(listener);
}

export default createI18n;
