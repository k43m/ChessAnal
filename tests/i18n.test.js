import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  LOCALE_STORAGE_KEY,
  createI18n,
  detectLocale,
  initI18n,
  registerDictionaries,
  t,
  tArray,
  pickReaction,
  setLocale,
  getLocale,
  onLocaleChange,
} from '../src/i18n/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadLocaleJson(localeCode) {
  const filePath = path.join(ROOT, 'locales', `${localeCode}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

function createMockDocument() {
  const attrs = new Map();
  return {
    documentElement: {
      setAttribute(name, value) {
        attrs.set(name, String(value));
      },
      getAttribute(name) {
        return attrs.has(name) ? attrs.get(name) : null;
      },
    },
  };
}

const SAMPLE_DICTS = {
  en: {
    app: { name: 'ChessNuts' },
    greeting: 'Hello, {name}! Step {current} of {total}.',
    en_only: 'English fallback line',
    mascot: {
      reactions: {
        blunder: ['Blunder A', 'Blunder B', 'Blunder C'],
        single: ['Only one reaction'],
      },
    },
  },
  fr: {
    app: { name: 'ChessNuts' },
    greeting: 'Salut, {name} ! Étape {current} sur {total}.',
    mascot: {
      reactions: {
        blunder: ['Gaffe A', 'Gaffe B', 'Gaffe C'],
      },
    },
  },
};

test('resolves dot-separated keys and interpolates {param} placeholders', () => {
  const i18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    locale: 'en',
    storage: null,
    document: null,
    navigator: null,
  });

  assert.equal(i18n.t('app.name'), 'ChessNuts');
  assert.equal(
    i18n.t('greeting', { name: 'Rookie', current: 0, total: 4 }),
    'Hello, Rookie! Step 0 of 4.'
  );
  // Missing params remain intact verbatim
  assert.equal(i18n.t('greeting', { name: 'Rookie' }), 'Hello, Rookie! Step {current} of {total}.');

  i18n.setLocale('fr');
  assert.equal(
    i18n.t('greeting', { name: 'Recrue', current: 2, total: 4 }),
    'Salut, Recrue ! Étape 2 sur 4.'
  );
});

test('fallback chain resolves activeLocale -> en -> [missing:key] in devMode or raw key', () => {
  const prodI18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    locale: 'fr',
    devMode: false,
    storage: null,
    document: null,
    navigator: null,
  });

  // Falls back from FR to EN
  assert.equal(prodI18n.t('en_only'), 'English fallback line');
  // Missing in all locales returns raw key when devMode is false
  assert.equal(prodI18n.t('totally.missing.key'), 'totally.missing.key');
  // Prototype properties are never exposed
  assert.equal(prodI18n.t('app.toString'), 'app.toString');

  const devI18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    locale: 'fr',
    devMode: true,
    storage: null,
    document: null,
    navigator: null,
  });

  assert.equal(devI18n.t('en_only'), 'English fallback line');
  assert.equal(devI18n.t('totally.missing.key'), '[missing:totally.missing.key]');
});

test('tArray resolves string arrays with EN fallback and empty array on missing keys', () => {
  const i18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    locale: 'fr',
    storage: null,
    document: null,
    navigator: null,
  });

  assert.deepEqual(i18n.tArray('mascot.reactions.blunder'), ['Gaffe A', 'Gaffe B', 'Gaffe C']);
  // Falls back to EN array when absent in FR
  assert.deepEqual(i18n.tArray('mascot.reactions.single'), ['Only one reaction']);
  // Returns empty array for non-array or missing keys
  assert.deepEqual(i18n.tArray('app.name'), []);
  assert.deepEqual(i18n.tArray('missing.pool'), []);
});

test('pickReaction returns { text, index } and never repeats lastIndex when pool length > 1', () => {
  const i18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    locale: 'en',
    storage: null,
    document: null,
    navigator: null,
  });

  let lastIndex = -1;
  for (let step = 0; step < 100; step += 1) {
    const pick = i18n.pickReaction('mascot.reactions.blunder', lastIndex);
    assert.equal(typeof pick.text, 'string');
    assert.equal(Number.isInteger(pick.index), true);
    assert.ok(pick.index >= 0 && pick.index < 3);
    assert.equal(pick.text, SAMPLE_DICTS.en.mascot.reactions.blunder[pick.index]);
    if (lastIndex !== -1) {
      assert.notEqual(pick.index, lastIndex, 'pickReaction must never repeat lastIndex back-to-back');
    }
    lastIndex = pick.index;
  }

  // Shorthand category support (e.g. 'blunder' -> 'mascot.reactions.blunder')
  const shorthandPick = i18n.pickReaction('blunder', 0);
  assert.notEqual(shorthandPick.index, 0);
  assert.equal(shorthandPick.text, SAMPLE_DICTS.en.mascot.reactions.blunder[shorthandPick.index]);

  // Single-item pool returns index 0 cleanly
  assert.deepEqual(i18n.pickReaction('mascot.reactions.single', 0), {
    text: 'Only one reaction',
    index: 0,
  });

  // Missing pool degrades safely
  assert.deepEqual(i18n.pickReaction('mascot.reactions.nonexistent', 0), {
    text: 'mascot.reactions.nonexistent',
    index: -1,
  });
});

test('detects locale from navigator.language, persists under chessnuts_locale, syncs <html lang>, and notifies listeners', () => {
  assert.equal(detectLocale({ navigator: { language: 'fr-FR' } }), 'fr');
  assert.equal(detectLocale({ navigator: { language: 'fr' } }), 'fr');
  assert.equal(detectLocale({ navigator: { language: 'en-GB' } }), 'en');
  assert.equal(detectLocale({ navigator: { language: 'es-ES' } }), 'en');

  const storage = createMemoryStorage();
  const doc = createMockDocument();

  const i18n = createI18n({
    dictionaries: SAMPLE_DICTS,
    storage,
    document: doc,
    navigator: { language: 'fr-CA' },
  });

  assert.equal(i18n.getLocale(), 'fr');
  assert.equal(doc.documentElement.getAttribute('lang'), 'fr');

  const events = [];
  const unsubscribe = i18n.onLocaleChange((next, prev) => {
    events.push({ next, prev });
  });

  i18n.setLocale('en');
  assert.equal(i18n.getLocale(), 'en');
  assert.equal(storage.getItem(LOCALE_STORAGE_KEY), 'en');
  assert.equal(doc.documentElement.getAttribute('lang'), 'en');
  assert.deepEqual(events, [{ next: 'en', prev: 'fr' }]);

  // Persisted preference overrides navigator.language on reload
  const reloaded = createI18n({
    dictionaries: SAMPLE_DICTS,
    storage,
    document: doc,
    navigator: { language: 'fr-FR' },
  });
  assert.equal(reloaded.getLocale(), 'en');

  // Unsubscribe stops notifications
  unsubscribe();
  i18n.setLocale('fr');
  assert.equal(events.length, 1);

  // Unsupported locale is safely ignored
  assert.equal(i18n.setLocale('de'), 'fr');
});

test('default singleton exports work end-to-end', () => {
  const storage = createMemoryStorage();
  const doc = createMockDocument();

  initI18n({ storage, document: doc, navigator: { language: 'en-US' }, devMode: true });
  registerDictionaries(SAMPLE_DICTS);

  assert.equal(getLocale(), 'en');
  assert.equal(t('app.name'), 'ChessNuts');
  assert.deepEqual(tArray('mascot.reactions.blunder'), ['Blunder A', 'Blunder B', 'Blunder C']);

  const changes = [];
  const unsub = onLocaleChange((next, prev) => changes.push(`${prev}->${next}`));
  setLocale('fr');
  assert.equal(getLocale(), 'fr');
  assert.deepEqual(changes, ['en->fr']);

  const reaction = pickReaction('mascot.reactions.blunder', 1);
  assert.notEqual(reaction.index, 1);
  assert.equal(reaction.text, SAMPLE_DICTS.fr.mascot.reactions.blunder[reaction.index]);

  unsub();
});

// ---------------------------------------------------------------------------
// Live schema parity & brand-safety validation between locales/en.json & fr.json
// ---------------------------------------------------------------------------

function extractPlaceholders(str) {
  const matches = str.match(/\{([A-Za-z0-9_]+)\}/g) || [];
  return Array.from(new Set(matches)).sort();
}

function collectLocaleSchema(obj, prefix = '', out = new Map()) {
  if (Array.isArray(obj)) {
    out.set(prefix, { type: 'array', length: obj.length, items: obj });
    obj.forEach((item, idx) => {
      if (typeof item === 'string') {
        out.set(`${prefix}[${idx}]`, { type: 'string', value: item });
      } else if (item && typeof item === 'object') {
        collectLocaleSchema(item, `${prefix}[${idx}]`, out);
      }
    });
    return out;
  }

  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      const nextPath = prefix ? `${prefix}.${key}` : key;
      if (typeof val === 'string') {
        out.set(nextPath, { type: 'string', value: val });
      } else if (Array.isArray(val) || (val && typeof val === 'object')) {
        collectLocaleSchema(val, nextPath, out);
      } else {
        out.set(nextPath, { type: typeof val, value: val });
      }
    }
  }
  return out;
}

test('live locales/en.json and locales/fr.json maintain 100% key, array length, and {placeholder} parity', () => {
  const en = loadLocaleJson('en');
  const fr = loadLocaleJson('fr');

  const enSchema = collectLocaleSchema(en);
  const frSchema = collectLocaleSchema(fr);

  const enKeys = Array.from(enSchema.keys()).sort();
  const frKeys = Array.from(frSchema.keys()).sort();

  const missingInFr = enKeys.filter((k) => !frSchema.has(k));
  const extraInFr = frKeys.filter((k) => !enSchema.has(k));

  assert.deepEqual(missingInFr, [], `Keys present in locales/en.json but missing in locales/fr.json: ${missingInFr.join(', ')}`);
  assert.deepEqual(extraInFr, [], `Extra keys in locales/fr.json not found in locales/en.json: ${extraInFr.join(', ')}`);

  for (const key of enKeys) {
    const enEntry = enSchema.get(key);
    const frEntry = frSchema.get(key);

    assert.equal(frEntry.type, enEntry.type, `Type mismatch at key "${key}": en=${enEntry.type}, fr=${frEntry.type}`);

    if (enEntry.type === 'array') {
      assert.equal(
        frEntry.length,
        enEntry.length,
        `Array length mismatch at key "${key}": en=${enEntry.length}, fr=${frEntry.length}`
      );
    }

    if (enEntry.type === 'string') {
      assert.ok(enEntry.value.trim().length > 0, `Empty string in locales/en.json at "${key}"`);
      assert.ok(frEntry.value.trim().length > 0, `Empty string in locales/fr.json at "${key}"`);

      const enTokens = extractPlaceholders(enEntry.value);
      const frTokens = extractPlaceholders(frEntry.value);
      assert.deepEqual(
        frTokens,
        enTokens,
        `Placeholder token mismatch at key "${key}": en=${JSON.stringify(enTokens)}, fr=${JSON.stringify(frTokens)}`
      );
    }
  }
});

test('brand-safety: locales/en.json and locales/fr.json contain zero forbidden legacy terms', () => {
  const forbiddenPatterns = [
    { label: 'ChessAnal', regex: /chessanal/i },
    { label: 'HK43M', regex: /hk43m/i },
    { label: 'Gland Pion', regex: /gland\s+pion/i },
  ];

  for (const localeCode of ['en', 'fr']) {
    const dict = loadLocaleJson(localeCode);
    const schema = collectLocaleSchema(dict);

    for (const [key, entry] of schema.entries()) {
      if (entry.type !== 'string') continue;
      for (const { label, regex } of forbiddenPatterns) {
        assert.equal(
          regex.test(entry.value),
          false,
          `Forbidden legacy string "${label}" found in locales/${localeCode}.json at "${key}"`
        );
      }
    }
  }
});
