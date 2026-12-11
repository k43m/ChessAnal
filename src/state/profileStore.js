/**
 * ChessNuts Player Profile, Onboarding, Navigation & Settings Store
 *
 * Zero-dependency reactive state store persisting under `chessnuts_*` storage
 * namespaces, plus one-time lossless migration from legacy `chessanal-*` keys.
 */

export const STORAGE_KEYS = Object.freeze({
  PROFILE: 'chessnuts_profile',
  THEME_MODE: 'chessnuts_theme_mode',
  BOARD_THEME: 'chessnuts_board_theme',
  MIGRATION_V1: 'chessnuts_migration_v1',
  OPENING_HISTORY: 'chessnuts_opening_history',
  SYNC_CONFIG: 'chessnuts_sync_config',
  VOICE_SETTINGS: 'chessnuts_voice_settings',
});

export const LEGACY_STORAGE_MAP = Object.freeze({
  'chessanal-opening-history': STORAGE_KEYS.OPENING_HISTORY,
  'chessanal-sync-config': STORAGE_KEYS.SYNC_CONFIG,
  'chessanal-voice-settings': STORAGE_KEYS.VOICE_SETTINGS,
});

export const SKILL_BAND_ELO = Object.freeze({
  brand_new: 600,
  under_800: 800,
  '800_to_1100': 1000,
  '1100_to_1400': 1250,
});

export const OPENING_TIERS = Object.freeze(['under_1000', '1000_to_1400']);

export const SKILL_BAND_OPENING_TIER = Object.freeze({
  brand_new: 'under_1000',
  under_800: 'under_1000',
  '800_to_1100': 'under_1000',
  '1100_to_1400': '1000_to_1400',
});

export const DAILY_GOALS = Object.freeze({
  casual: Object.freeze({ id: 'casual', minutes: 3, exercises: 4 }),
  regular: Object.freeze({ id: 'regular', minutes: 5, exercises: 6 }),
  serious: Object.freeze({ id: 'serious', minutes: 10, exercises: 9 }),
});

export const NAV_TABS = Object.freeze(['today', 'train', 'openings', 'oak', 'review']);
export const THEME_MODES = Object.freeze(['dark', 'light']);
export const BOARD_THEMES = Object.freeze(['woodland', 'oakWood', 'tealClub']);

/**
 * Safely retrieve the browser localStorage object when available.
 *
 * @returns {Storage | null}
 */
function getGlobalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return null;
}

/**
 * Build a fresh default profile state object.
 */
export function createDefaultProfileState() {
  const defaultGoal = DAILY_GOALS.regular;
  return {
    onboardingCompleted: false,
    onboardingSkipped: false,
    skillBand: 'under_800',
    eloEstimate: SKILL_BAND_ELO.under_800,
    openingTier: 'under_1000',
    openingTierManual: false,
    dailyGoalId: defaultGoal.id,
    dailyTargetMinutes: defaultGoal.minutes,
    dailyTargetExercises: defaultGoal.exercises,
    activeTab: 'today',
    settings: {
      themeMode: 'dark',
      boardTheme: 'woodland',
      sfxEnabled: true,
      voiceEnabled: false,
    },
  };
}

/**
 * Return an immutable snapshot clone of a profile state object.
 *
 * @param {ReturnType<typeof createDefaultProfileState>} state
 */
function cloneState(state) {
  return Object.freeze({
    ...state,
    settings: Object.freeze({ ...state.settings }),
  });
}

/**
 * Migrate legacy `chessanal-*` storage keys once into `chessnuts_*` namespaces
 * without deleting or overwriting existing player progress.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [storage]
 * @returns {{ migrated: boolean, alreadyMigrated: boolean, keys: string[] }}
 */
export function migrateLegacyStorage(storage = undefined) {
  const targetStorage = storage === undefined ? getGlobalStorage() : storage;
  if (
    !targetStorage ||
    typeof targetStorage.getItem !== 'function' ||
    typeof targetStorage.setItem !== 'function'
  ) {
    return { migrated: false, alreadyMigrated: false, keys: [] };
  }

  try {
    if (targetStorage.getItem(STORAGE_KEYS.MIGRATION_V1)) {
      return { migrated: false, alreadyMigrated: true, keys: [] };
    }

    const migratedKeys = [];
    for (const [legacyKey, nextKey] of Object.entries(LEGACY_STORAGE_MAP)) {
      const legacyValue = targetStorage.getItem(legacyKey);
      if (legacyValue !== null && legacyValue !== undefined) {
        const existingValue = targetStorage.getItem(nextKey);
        if (existingValue === null || existingValue === undefined) {
          targetStorage.setItem(nextKey, legacyValue);
          migratedKeys.push(nextKey);
        }
      }
    }

    targetStorage.setItem(STORAGE_KEYS.MIGRATION_V1, '1');
    return {
      migrated: migratedKeys.length > 0,
      alreadyMigrated: false,
      keys: migratedKeys,
    };
  } catch {
    return { migrated: false, alreadyMigrated: false, keys: [] };
  }
}

/**
 * Hydrate and validate persisted profile and theme settings from storage.
 *
 * @param {Pick<Storage, 'getItem'> | null} storage
 */
function loadInitialState(storage) {
  const state = createDefaultProfileState();
  if (!storage || typeof storage.getItem !== 'function') {
    return state;
  }

  try {
    const rawProfile = storage.getItem(STORAGE_KEYS.PROFILE);
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.onboardingCompleted === 'boolean') {
          state.onboardingCompleted = parsed.onboardingCompleted;
        }
        if (typeof parsed.onboardingSkipped === 'boolean') {
          state.onboardingSkipped = parsed.onboardingSkipped;
        }
        if (
          typeof parsed.skillBand === 'string' &&
          Object.prototype.hasOwnProperty.call(SKILL_BAND_ELO, parsed.skillBand)
        ) {
          state.skillBand = parsed.skillBand;
          state.eloEstimate = SKILL_BAND_ELO[parsed.skillBand];
          state.openingTier = SKILL_BAND_OPENING_TIER[parsed.skillBand] || 'under_1000';
        }
        if (typeof parsed.openingTier === 'string' && OPENING_TIERS.includes(parsed.openingTier)) {
          state.openingTier = parsed.openingTier;
        }
        if (typeof parsed.openingTierManual === 'boolean') {
          state.openingTierManual = parsed.openingTierManual;
        }
        if (
          typeof parsed.dailyGoalId === 'string' &&
          Object.prototype.hasOwnProperty.call(DAILY_GOALS, parsed.dailyGoalId)
        ) {
          const goal = DAILY_GOALS[parsed.dailyGoalId];
          state.dailyGoalId = goal.id;
          state.dailyTargetMinutes = goal.minutes;
          state.dailyTargetExercises = goal.exercises;
        }
        if (typeof parsed.activeTab === 'string' && NAV_TABS.includes(parsed.activeTab)) {
          state.activeTab = parsed.activeTab;
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          if (THEME_MODES.includes(parsed.settings.themeMode)) {
            state.settings.themeMode = parsed.settings.themeMode;
          }
          if (BOARD_THEMES.includes(parsed.settings.boardTheme)) {
            state.settings.boardTheme = parsed.settings.boardTheme;
          }
          if (typeof parsed.settings.sfxEnabled === 'boolean') {
            state.settings.sfxEnabled = parsed.settings.sfxEnabled;
          }
          if (typeof parsed.settings.voiceEnabled === 'boolean') {
            state.settings.voiceEnabled = parsed.settings.voiceEnabled;
          }
        }
      }
    }
  } catch {
    // Corrupted JSON falls back cleanly to defaults.
  }

  // Dedicated theme keys are synchronized alongside chessnuts_profile.
  try {
    const storedMode = storage.getItem(STORAGE_KEYS.THEME_MODE);
    if (storedMode && THEME_MODES.includes(storedMode)) {
      state.settings.themeMode = storedMode;
    }
    const storedBoard = storage.getItem(STORAGE_KEYS.BOARD_THEME);
    if (storedBoard && BOARD_THEMES.includes(storedBoard)) {
      state.settings.boardTheme = storedBoard;
    }
  } catch {
    // Ignore storage read errors.
  }

  return state;
}

/**
 * Create a reactive ChessNuts profile store.
 *
 * @param {object} [options]
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [options.storage]
 * @param {boolean} [options.autoMigrate=true]
 */
export function createProfileStore({ storage = undefined, autoMigrate = true } = {}) {
  const resolvedStorage = storage === undefined ? getGlobalStorage() : storage;

  if (autoMigrate) {
    migrateLegacyStorage(resolvedStorage);
  }

  let state = loadInitialState(resolvedStorage);

  /** @type {Set<(snapshot: ReturnType<typeof cloneState>) => void>} */
  const listeners = new Set();

  function persist() {
    if (!resolvedStorage || typeof resolvedStorage.setItem !== 'function') {
      return;
    }
    try {
      resolvedStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state));
      resolvedStorage.setItem(STORAGE_KEYS.THEME_MODE, state.settings.themeMode);
      resolvedStorage.setItem(STORAGE_KEYS.BOARD_THEME, state.settings.boardTheme);
    } catch {
      // Ignore quota / privacy mode write failures.
    }
  }

  function notify() {
    const snapshot = cloneState(state);
    for (const listener of Array.from(listeners)) {
      listener(snapshot);
    }
    return snapshot;
  }

  function commit() {
    persist();
    return notify();
  }

  function getState() {
    return cloneState(state);
  }

  /**
   * Subscribe to state changes.
   *
   * @param {(state: ReturnType<typeof cloneState>) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  function subscribe(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /**
   * Set the player's skill band and update the mapped Elo estimate.
   * Auto-updates `openingTier` unless the player explicitly overrode it.
   *
   * @param {'brand_new' | 'under_800' | '800_to_1100' | '1100_to_1400'} skillBand
   */
  function setSkillBand(skillBand) {
    if (!Object.prototype.hasOwnProperty.call(SKILL_BAND_ELO, skillBand)) {
      return getState();
    }
    const nextElo = SKILL_BAND_ELO[skillBand];
    const nextOpeningTier = state.openingTierManual
      ? state.openingTier
      : SKILL_BAND_OPENING_TIER[skillBand] || 'under_1000';
    if (
      state.skillBand === skillBand &&
      state.eloEstimate === nextElo &&
      state.openingTier === nextOpeningTier
    ) {
      return getState();
    }
    state = {
      ...state,
      skillBand,
      eloEstimate: nextElo,
      openingTier: nextOpeningTier,
    };
    return commit();
  }

  /**
   * Explicitly set the player's Opening Survival curriculum tier
   * (`under_1000` or `1000_to_1400`) and persist it in `chessnuts_profile`.
   *
   * @param {'under_1000' | '1000_to_1400'} tier
   */
  function setOpeningTier(tier) {
    if (!OPENING_TIERS.includes(tier)) {
      return getState();
    }
    if (state.openingTier === tier && state.openingTierManual === true) {
      return getState();
    }
    state = {
      ...state,
      openingTier: tier,
      openingTierManual: true,
    };
    return commit();
  }

  /**
   * Set the player's daily goal preset (`casual`, `regular`, or `serious`).
   *
   * @param {'casual' | 'regular' | 'serious'} goalId
   */
  function setDailyGoal(goalId) {
    if (!Object.prototype.hasOwnProperty.call(DAILY_GOALS, goalId)) {
      return getState();
    }
    const goal = DAILY_GOALS[goalId];
    if (
      state.dailyGoalId === goal.id &&
      state.dailyTargetMinutes === goal.minutes &&
      state.dailyTargetExercises === goal.exercises
    ) {
      return getState();
    }
    state = {
      ...state,
      dailyGoalId: goal.id,
      dailyTargetMinutes: goal.minutes,
      dailyTargetExercises: goal.exercises,
    };
    return commit();
  }

  /**
   * Mark onboarding as completed, optionally applying final skill band
   * and daily goal selections atomically.
   *
   * @param {{ skillBand?: string, dailyGoalId?: string }} [selections]
   */
  function completeOnboarding(selections = {}) {
    const next = {
      ...state,
      onboardingCompleted: true,
      onboardingSkipped: false,
    };

    if (
      selections &&
      typeof selections.skillBand === 'string' &&
      Object.prototype.hasOwnProperty.call(SKILL_BAND_ELO, selections.skillBand)
    ) {
      next.skillBand = selections.skillBand;
      next.eloEstimate = SKILL_BAND_ELO[selections.skillBand];
      if (!state.openingTierManual) {
        next.openingTier = SKILL_BAND_OPENING_TIER[selections.skillBand] || 'under_1000';
      }
    }

    if (
      selections &&
      typeof selections.openingTier === 'string' &&
      OPENING_TIERS.includes(selections.openingTier)
    ) {
      next.openingTier = selections.openingTier;
      next.openingTierManual = true;
    }

    if (
      selections &&
      typeof selections.dailyGoalId === 'string' &&
      Object.prototype.hasOwnProperty.call(DAILY_GOALS, selections.dailyGoalId)
    ) {
      const goal = DAILY_GOALS[selections.dailyGoalId];
      next.dailyGoalId = goal.id;
      next.dailyTargetMinutes = goal.minutes;
      next.dailyTargetExercises = goal.exercises;
    }

    state = next;
    return commit();
  }

  /**
   * Skip onboarding while preserving sensible default level and daily goal.
   */
  function skipOnboarding() {
    state = {
      ...state,
      onboardingCompleted: true,
      onboardingSkipped: true,
    };
    return commit();
  }

  /**
   * Reset onboarding completion flags (useful for replaying onboarding).
   */
  function resetOnboarding() {
    state = {
      ...state,
      onboardingCompleted: false,
      onboardingSkipped: false,
    };
    return commit();
  }

  /**
   * Route to one of the 4 primary navigation tabs (`today | train | oak | review`).
   * Invalid tab identifiers are safely ignored.
   *
   * @param {'today' | 'train' | 'oak' | 'review'} tab
   */
  function setActiveTab(tab) {
    if (!NAV_TABS.includes(tab) || state.activeTab === tab) {
      return getState();
    }
    state = {
      ...state,
      activeTab: tab,
    };
    return commit();
  }

  /**
   * Update one or more user settings with strict enum/type validation.
   *
   * @param {Partial<{
   *   themeMode: 'dark' | 'light',
   *   boardTheme: 'woodland' | 'oakWood' | 'tealClub',
   *   sfxEnabled: boolean,
   *   voiceEnabled: boolean
   * }>} [partial]
   */
  function updateSettings(partial = {}) {
    if (!partial || typeof partial !== 'object') {
      return getState();
    }

    const nextSettings = { ...state.settings };
    let changed = false;

    if (THEME_MODES.includes(partial.themeMode) && nextSettings.themeMode !== partial.themeMode) {
      nextSettings.themeMode = partial.themeMode;
      changed = true;
    }
    if (
      BOARD_THEMES.includes(partial.boardTheme) &&
      nextSettings.boardTheme !== partial.boardTheme
    ) {
      nextSettings.boardTheme = partial.boardTheme;
      changed = true;
    }
    if (typeof partial.sfxEnabled === 'boolean' && nextSettings.sfxEnabled !== partial.sfxEnabled) {
      nextSettings.sfxEnabled = partial.sfxEnabled;
      changed = true;
    }
    if (
      typeof partial.voiceEnabled === 'boolean' &&
      nextSettings.voiceEnabled !== partial.voiceEnabled
    ) {
      nextSettings.voiceEnabled = partial.voiceEnabled;
      changed = true;
    }

    if (!changed) {
      return getState();
    }

    state = {
      ...state,
      settings: nextSettings,
    };
    return commit();
  }

  function setThemeMode(themeMode) {
    return updateSettings({ themeMode });
  }

  function setBoardTheme(boardTheme) {
    return updateSettings({ boardTheme });
  }

  function setSfxEnabled(sfxEnabled) {
    return updateSettings({ sfxEnabled });
  }

  function setVoiceEnabled(voiceEnabled) {
    return updateSettings({ voiceEnabled });
  }

  /**
   * Reset the profile store back to clean default state.
   */
  function reset() {
    state = createDefaultProfileState();
    return commit();
  }

  return Object.freeze({
    getState,
    subscribe,
    setSkillBand,
    setOpeningTier,
    setDailyGoal,
    completeOnboarding,
    skipOnboarding,
    resetOnboarding,
    setActiveTab,
    updateSettings,
    setThemeMode,
    setBoardTheme,
    setSfxEnabled,
    setVoiceEnabled,
    reset,
  });
}

export const profileStore = createProfileStore();

export default profileStore;
