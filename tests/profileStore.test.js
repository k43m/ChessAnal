import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STORAGE_KEYS,
  SKILL_BAND_ELO,
  OPENING_TIERS,
  SKILL_BAND_OPENING_TIER,
  DAILY_GOALS,
  NAV_TABS,
  createProfileStore,
  migrateLegacyStorage,
  profileStore,
} from '../src/state/profileStore.js';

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
    has(key) {
      return store.has(key);
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

test('initializes with clean default profile, daily goal, tab, and settings', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });
  const state = store.getState();

  assert.equal(state.onboardingCompleted, false);
  assert.equal(state.onboardingSkipped, false);
  assert.equal(state.skillBand, 'under_800');
  assert.equal(state.eloEstimate, 800);
  assert.equal(state.openingTier, 'under_1000');
  assert.equal(state.dailyGoalId, 'regular');
  assert.equal(state.dailyTargetMinutes, 5);
  assert.equal(state.dailyTargetExercises, 6);
  assert.equal(state.activeTab, 'today');
  assert.deepEqual(state.settings, {
    themeMode: 'dark',
    boardTheme: 'woodland',
    sfxEnabled: true,
    voiceEnabled: false,
  });

  // Singleton export exists and exposes the store API
  assert.equal(typeof profileStore.getState, 'function');
  assert.equal(typeof profileStore.subscribe, 'function');
});

test('maps all 4 skill bands to exact Elo estimates and ignores invalid bands', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  const expectedMap = {
    brand_new: 600,
    under_800: 800,
    '800_to_1100': 1000,
    '1100_to_1400': 1250,
  };

  assert.deepEqual(SKILL_BAND_ELO, expectedMap);

  for (const [band, expectedElo] of Object.entries(expectedMap)) {
    store.setSkillBand(band);
    assert.equal(store.getState().skillBand, band);
    assert.equal(store.getState().eloEstimate, expectedElo);
  }

  // Invalid band does not mutate state
  store.setSkillBand('grandmaster_3000');
  assert.equal(store.getState().skillBand, '1100_to_1400');
  assert.equal(store.getState().eloEstimate, 1250);
});

test('persists daily goal presets (casual, regular, serious) across reloads', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  assert.deepEqual(DAILY_GOALS.casual, { id: 'casual', minutes: 3, exercises: 4 });
  assert.deepEqual(DAILY_GOALS.regular, { id: 'regular', minutes: 5, exercises: 6 });
  assert.deepEqual(DAILY_GOALS.serious, { id: 'serious', minutes: 10, exercises: 9 });

  store.setDailyGoal('casual');
  assert.equal(store.getState().dailyGoalId, 'casual');
  assert.equal(store.getState().dailyTargetMinutes, 3);
  assert.equal(store.getState().dailyTargetExercises, 4);

  store.setDailyGoal('serious');
  assert.equal(store.getState().dailyGoalId, 'serious');
  assert.equal(store.getState().dailyTargetMinutes, 10);
  assert.equal(store.getState().dailyTargetExercises, 9);

  // Invalid goal ignored
  store.setDailyGoal('marathon_999');
  assert.equal(store.getState().dailyGoalId, 'serious');

  // Rehydrate new store from same storage
  const reloaded = createProfileStore({ storage });
  assert.equal(reloaded.getState().dailyGoalId, 'serious');
  assert.equal(reloaded.getState().dailyTargetMinutes, 10);
  assert.equal(reloaded.getState().dailyTargetExercises, 9);
});

test('supports onboarding completion and skip behavior with persistence', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  store.completeOnboarding({ skillBand: '800_to_1100', dailyGoalId: 'casual' });
  assert.equal(store.getState().onboardingCompleted, true);
  assert.equal(store.getState().onboardingSkipped, false);
  assert.equal(store.getState().skillBand, '800_to_1100');
  assert.equal(store.getState().eloEstimate, 1000);
  assert.equal(store.getState().dailyGoalId, 'casual');

  const reloadedAfterComplete = createProfileStore({ storage });
  assert.equal(reloadedAfterComplete.getState().onboardingCompleted, true);
  assert.equal(reloadedAfterComplete.getState().onboardingSkipped, false);
  assert.equal(reloadedAfterComplete.getState().eloEstimate, 1000);

  // Skip flow on fresh storage
  const skipStorage = createMemoryStorage();
  const skipStore = createProfileStore({ storage: skipStorage });
  skipStore.skipOnboarding();
  assert.equal(skipStore.getState().onboardingCompleted, true);
  assert.equal(skipStore.getState().onboardingSkipped, true);
  assert.equal(skipStore.getState().eloEstimate, 800);
  assert.equal(skipStore.getState().dailyGoalId, 'regular');

  const reloadedAfterSkip = createProfileStore({ storage: skipStorage });
  assert.equal(reloadedAfterSkip.getState().onboardingCompleted, true);
  assert.equal(reloadedAfterSkip.getState().onboardingSkipped, true);
});

test('validates and routes across the 5 navigation tabs (today | train | openings | oak | review)', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  const notifications = [];
  const unsubscribe = store.subscribe((snapshot) => {
    notifications.push(snapshot.activeTab);
  });

  for (const tab of ['train', 'openings', 'oak', 'review', 'today']) {
    assert.equal(NAV_TABS.includes(tab), true);
    store.setActiveTab(tab);
    assert.equal(store.getState().activeTab, tab);
  }
  assert.deepEqual(notifications, ['train', 'openings', 'oak', 'review', 'today']);

  // Invalid tab and duplicate tab should neither mutate nor notify
  store.setActiveTab('invalid_tab');
  store.setActiveTab('today');
  assert.equal(store.getState().activeTab, 'today');
  assert.equal(notifications.length, 5);

  unsubscribe();
  store.setActiveTab('oak');
  assert.equal(store.getState().activeTab, 'oak');
  assert.equal(notifications.length, 5);
});

test('persists appearance and audio settings under chessnuts_profile, chessnuts_theme_mode, and chessnuts_board_theme', () => {
  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  store.updateSettings({
    themeMode: 'light',
    boardTheme: 'tealClub',
    sfxEnabled: false,
    voiceEnabled: true,
  });

  assert.equal(storage.getItem(STORAGE_KEYS.THEME_MODE), 'light');
  assert.equal(storage.getItem(STORAGE_KEYS.BOARD_THEME), 'tealClub');
  assert.ok(storage.getItem(STORAGE_KEYS.PROFILE));

  // Invalid settings are rejected without mutating valid values
  store.updateSettings({
    themeMode: 'neon_pink',
    boardTheme: 'marble_invalid',
    sfxEnabled: 'yes',
    voiceEnabled: 123,
  });

  const current = store.getState().settings;
  assert.deepEqual(current, {
    themeMode: 'light',
    boardTheme: 'tealClub',
    sfxEnabled: false,
    voiceEnabled: true,
  });

  // Dedicated theme storage keys override cleanly on reload
  storage.setItem(STORAGE_KEYS.BOARD_THEME, 'oakWood');
  const reloaded = createProfileStore({ storage });
  assert.deepEqual(reloaded.getState().settings, {
    themeMode: 'light',
    boardTheme: 'oakWood',
    sfxEnabled: false,
    voiceEnabled: true,
  });
});

test('migrates legacy chessanal-* keys once into chessnuts_* without deleting or losing data', () => {
  const legacyHistory = JSON.stringify({ italian: { solved: 12 } });
  const legacySync = JSON.stringify({ enabled: true, gistId: 'abc123' });
  const legacyVoice = JSON.stringify({ provider: 'browser', rate: 1.05 });

  const storage = createMemoryStorage({
    'chessanal-opening-history': legacyHistory,
    'chessanal-sync-config': legacySync,
    'chessanal-voice-settings': legacyVoice,
  });

  const firstRun = migrateLegacyStorage(storage);
  assert.equal(firstRun.migrated, true);
  assert.equal(firstRun.alreadyMigrated, false);
  assert.deepEqual(firstRun.keys.sort(), [
    STORAGE_KEYS.OPENING_HISTORY,
    STORAGE_KEYS.SYNC_CONFIG,
    STORAGE_KEYS.VOICE_SETTINGS,
  ].sort());

  // New keys contain exact migrated payloads
  assert.equal(storage.getItem(STORAGE_KEYS.OPENING_HISTORY), legacyHistory);
  assert.equal(storage.getItem(STORAGE_KEYS.SYNC_CONFIG), legacySync);
  assert.equal(storage.getItem(STORAGE_KEYS.VOICE_SETTINGS), legacyVoice);
  assert.equal(storage.getItem(STORAGE_KEYS.MIGRATION_V1), '1');

  // Legacy keys are NOT deleted
  assert.equal(storage.getItem('chessanal-opening-history'), legacyHistory);
  assert.equal(storage.getItem('chessanal-sync-config'), legacySync);
  assert.equal(storage.getItem('chessanal-voice-settings'), legacyVoice);

  // Subsequent runs are no-ops and do not overwrite newer ChessNuts data
  const updatedHistory = JSON.stringify({ italian: { solved: 25 } });
  storage.setItem(STORAGE_KEYS.OPENING_HISTORY, updatedHistory);

  const secondRun = migrateLegacyStorage(storage);
  assert.equal(secondRun.migrated, false);
  assert.equal(secondRun.alreadyMigrated, true);
  assert.deepEqual(secondRun.keys, []);
  assert.equal(storage.getItem(STORAGE_KEYS.OPENING_HISTORY), updatedHistory);
});

test('auto-migrates legacy storage on createProfileStore and stays safe without storage', () => {
  const storage = createMemoryStorage({
    'chessanal-opening-history': '{"games":7}',
  });

  createProfileStore({ storage });
  assert.equal(storage.getItem(STORAGE_KEYS.OPENING_HISTORY), '{"games":7}');
  assert.equal(storage.getItem(STORAGE_KEYS.MIGRATION_V1), '1');

  // Headless / null storage safety
  assert.deepEqual(migrateLegacyStorage(null), {
    migrated: false,
    alreadyMigrated: false,
    keys: [],
  });
  const headlessStore = createProfileStore({ storage: null });
  headlessStore.setActiveTab('review');
  assert.equal(headlessStore.getState().activeTab, 'review');
});

test('manages openingTier auto-mapping from skillBand and explicit setOpeningTier persistence', () => {
  assert.deepEqual(OPENING_TIERS, ['under_1000', '1000_to_1400']);
  assert.deepEqual(SKILL_BAND_OPENING_TIER, {
    brand_new: 'under_1000',
    under_800: 'under_1000',
    '800_to_1100': 'under_1000',
    '1100_to_1400': '1000_to_1400',
  });

  const storage = createMemoryStorage();
  const store = createProfileStore({ storage });

  // Default tier is under_1000
  assert.equal(store.getState().openingTier, 'under_1000');

  // Auto-updates when skill band changes before any manual override
  store.setSkillBand('1100_to_1400');
  assert.equal(store.getState().openingTier, '1000_to_1400');
  store.setSkillBand('under_800');
  assert.equal(store.getState().openingTier, 'under_1000');

  // Explicit override persists and is not clobbered by subsequent setSkillBand
  store.setOpeningTier('1000_to_1400');
  assert.equal(store.getState().openingTier, '1000_to_1400');
  store.setSkillBand('brand_new');
  assert.equal(store.getState().openingTier, '1000_to_1400');

  // Invalid tier is safely ignored
  store.setOpeningTier('grandmaster_2700');
  assert.equal(store.getState().openingTier, '1000_to_1400');

  // Reloading from chessnuts_profile preserves the manual openingTier
  const reloaded = createProfileStore({ storage });
  assert.equal(reloaded.getState().openingTier, '1000_to_1400');
  reloaded.setSkillBand('under_800');
  assert.equal(reloaded.getState().openingTier, '1000_to_1400');
});
