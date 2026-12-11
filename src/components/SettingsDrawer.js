import { boardThemes } from '../theme/theme.js';
import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

const BOARD_THEME_ORDER = Object.freeze(['woodland', 'oakWood', 'tealClub']);
const OPENING_TIER_ORDER = Object.freeze(['under_1000', '1000_to_1400']);

function normalizeOpeningTier(value) {
  return OPENING_TIER_ORDER.includes(value) ? value : 'under_1000';
}

/**
 * Create the slide-over SettingsDrawer component (Spec 00 Section 3.4).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {boolean} [options.open=false]
 * @param {'en' | 'fr'} [options.locale='en']
 * @param {'dark' | 'light'} [options.colorMode='dark']
 * @param {'woodland' | 'oakWood' | 'tealClub'} [options.boardTheme='woodland']
 * @param {string[]} [options.unlockedBoards=['woodland']]
 * @param {boolean} [options.sfxEnabled=true]
 * @param {boolean} [options.voiceEnabled=false]
 * @param {boolean} [options.unlockAll=false]
 * @param {boolean} [options.advancedExpanded=false]
 * @param {() => void} [options.onClose]
 * @param {(locale: 'en' | 'fr') => void} [options.onLocaleChange]
 * @param {(mode: 'dark' | 'light') => void} [options.onColorModeChange]
 * @param {(themeId: 'woodland' | 'oakWood' | 'tealClub') => void} [options.onBoardThemeChange]
 * @param {(enabled: boolean) => void} [options.onSfxToggle]
 * @param {(enabled: boolean) => void} [options.onVoiceToggle]
 * @param {() => void} [options.onConfigureVoice]
 * @param {() => void} [options.onOpenSync]
 * @param {(enabled: boolean) => void} [options.onUnlockAllToggle]
 * @param {'under_1000' | '1000_to_1400'} [options.openingTier='under_1000']
 * @param {(tierId: 'under_1000' | '1000_to_1400') => void} [options.onOpeningTierChange]
 */
export function createSettingsDrawer(options = {}) {
  const titleId = `cn-settings-title-${Math.random().toString(36).slice(2, 8)}`;

  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    open: Boolean(options.open),
    locale: options.locale === 'fr' ? 'fr' : 'en',
    colorMode: options.colorMode === 'light' ? 'light' : 'dark',
    boardTheme: boardThemes[options.boardTheme] ? options.boardTheme : 'woodland',
    unlockedBoards: Array.isArray(options.unlockedBoards)
      ? [...options.unlockedBoards]
      : ['woodland'],
    sfxEnabled: options.sfxEnabled !== undefined ? Boolean(options.sfxEnabled) : true,
    voiceEnabled: Boolean(options.voiceEnabled),
    unlockAll: Boolean(options.unlockAll),
    advancedExpanded: Boolean(options.advancedExpanded),
    onClose: typeof options.onClose === 'function' ? options.onClose : () => {},
    onLocaleChange: typeof options.onLocaleChange === 'function' ? options.onLocaleChange : () => {},
    onColorModeChange:
      typeof options.onColorModeChange === 'function' ? options.onColorModeChange : () => {},
    onBoardThemeChange:
      typeof options.onBoardThemeChange === 'function' ? options.onBoardThemeChange : () => {},
    onSfxToggle: typeof options.onSfxToggle === 'function' ? options.onSfxToggle : () => {},
    onVoiceToggle: typeof options.onVoiceToggle === 'function' ? options.onVoiceToggle : () => {},
    onConfigureVoice:
      typeof options.onConfigureVoice === 'function' ? options.onConfigureVoice : () => {},
    onOpenSync: typeof options.onOpenSync === 'function' ? options.onOpenSync : () => {},
    onUnlockAllToggle:
      typeof options.onUnlockAllToggle === 'function' ? options.onUnlockAllToggle : () => {},
    openingTier: normalizeOpeningTier(options.openingTier),
    onOpeningTierChange:
      typeof options.onOpeningTierChange === 'function' ? options.onOpeningTierChange : () => {},
  };

  const root = createEl('div', {
    className: 'cn-settings',
    attrs: { hidden: !state.open },
  });

  function onKeyDown(event) {
    if (!state.open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      state.open = false;
      render();
      state.onClose();
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  function isBoardUnlocked(themeId) {
    if (themeId === 'woodland' || state.unlockAll) return true;
    return state.unlockedBoards.includes(themeId);
  }

  function buildToggleSwitch(labelText, checked, datasetKey, onToggle) {
    return createEl('div', { className: 'cn-settings__switch-row' }, [
      createEl('span', { className: 'cn-settings__row-label', text: labelText }),
      createEl(
        'button',
        {
          type: 'button',
          className: `cn-settings__switch${checked ? ' is-on' : ''}`,
          dataset: { setting: datasetKey },
          attrs: {
            role: 'switch',
            'aria-checked': String(checked),
            'aria-label': labelText,
          },
          on: {
            click: () => onToggle(!checked),
          },
        },
        [createEl('span', { className: 'cn-settings__switch-thumb', attrs: { 'aria-hidden': 'true' } })]
      ),
    ]);
  }

  function render() {
    root.hidden = !state.open;
    root.classList.toggle('is-open', state.open);
    root.replaceChildren();

    if (!state.open) return;

    const t = state.t;

    const backdrop = createEl('div', {
      className: 'cn-settings__backdrop',
      on: {
        click: () => {
          state.open = false;
          render();
          state.onClose();
        },
      },
    });

    const header = createEl('header', { className: 'cn-settings__header' }, [
      createEl('h2', {
        id: titleId,
        className: 'cn-settings__title',
        text: t('settings.title'),
      }),
      createEl(
        'button',
        {
          type: 'button',
          className: 'cn-settings__close-btn',
          attrs: { 'aria-label': t('settings.close') },
          on: {
            click: () => {
              state.open = false;
              render();
              state.onClose();
            },
          },
        },
        [createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '✕' })]
      ),
    ]);

    // 1. Language Section
    const languageSection = createEl('section', { className: 'cn-settings__section' }, [
      createEl('div', { className: 'cn-settings__inline-row' }, [
        createEl('span', {
          className: 'cn-settings__section-label',
          text: t('settings.language.label'),
        }),
        createEl(
          'div',
          {
            className: 'cn-settings__segmented',
            attrs: { role: 'group', 'aria-label': t('settings.language.label') },
          },
          ['en', 'fr'].map((code) =>
            createEl('button', {
              type: 'button',
              className: `cn-settings__seg-btn${state.locale === code ? ' is-active' : ''}`,
              dataset: { locale: code },
              attrs: { 'aria-pressed': String(state.locale === code) },
              text: code.toUpperCase(),
              on: {
                click: () => {
                  if (state.locale === code) return;
                  state.locale = code;
                  state.onLocaleChange(code);
                  render();
                },
              },
            })
          )
        ),
      ]),
    ]);

    // 1b. Opening Level Section (Opening Survival tier)
    const selectOpeningTier = (tierId, focusAfter) => {
      if (state.openingTier !== tierId) {
        state.openingTier = tierId;
        state.onOpeningTierChange(tierId);
        render();
      }
      if (focusAfter) {
        const next = root.querySelector(`.cn-settings__seg-btn[data-opening-tier="${tierId}"]`);
        if (next) next.focus();
      }
    };

    const openingTierSection = createEl('section', { className: 'cn-settings__section' }, [
      createEl('span', {
        className: 'cn-settings__section-label',
        text: t('settings.opening_tier.label'),
      }),
      createEl(
        'div',
        {
          className: 'cn-settings__segmented is-full is-tier',
          attrs: { role: 'radiogroup', 'aria-label': t('settings.opening_tier.label') },
        },
        OPENING_TIER_ORDER.map((tierId, index) => {
          const active = state.openingTier === tierId;
          return createEl('button', {
            type: 'button',
            className: `cn-settings__seg-btn is-tier${active ? ' is-active' : ''}`,
            dataset: { openingTier: tierId },
            attrs: {
              role: 'radio',
              'aria-checked': String(active),
              tabindex: active ? '0' : '-1',
            },
            text: t(`train_hub.opening_tier.${tierId}`),
            on: {
              click: () => selectOpeningTier(tierId, false),
              keydown: (event) => {
                const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
                if (!keys.includes(event.key)) return;
                event.preventDefault();
                const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
                const nextIndex =
                  (index + step + OPENING_TIER_ORDER.length) % OPENING_TIER_ORDER.length;
                selectOpeningTier(OPENING_TIER_ORDER[nextIndex], true);
              },
            },
          });
        })
      ),
    ]);

    // 2. Appearance Section (Color Mode + Board Themes)
    const modeToggle = createEl(
      'div',
      {
        className: 'cn-settings__segmented is-full',
        attrs: { role: 'group', 'aria-label': t('settings.appearance.title') },
      },
      [
        { id: 'dark', icon: '🌙', key: 'settings.appearance.mode_dark' },
        { id: 'light', icon: '☀️', key: 'settings.appearance.mode_light' },
      ].map((m) =>
        createEl(
          'button',
          {
            type: 'button',
            className: `cn-settings__seg-btn${state.colorMode === m.id ? ' is-active' : ''}`,
            dataset: { colorMode: m.id },
            attrs: { 'aria-pressed': String(state.colorMode === m.id) },
            on: {
              click: () => {
                if (state.colorMode === m.id) return;
                state.colorMode = m.id;
                state.onColorModeChange(m.id);
                render();
              },
            },
          },
          [
            createEl('span', { attrs: { 'aria-hidden': 'true' }, text: m.icon }),
            createEl('span', { text: t(m.key) }),
          ]
        )
      )
    );

    const boardCards = BOARD_THEME_ORDER.map((themeId) => {
      const themeObj = boardThemes[themeId];
      const unlocked = isBoardUnlocked(themeId);
      const active = state.boardTheme === themeId;

      const swatch = createEl('span', { className: 'cn-settings__swatch', attrs: { 'aria-hidden': 'true' } }, [
        createEl('span', { style: { background: themeObj.lightSquare } }),
        createEl('span', { style: { background: themeObj.darkSquare } }),
        createEl('span', { style: { background: themeObj.darkSquare } }),
        createEl('span', { style: { background: themeObj.lightSquare } }),
      ]);

      const cardChildren = [
        swatch,
        createEl('span', {
          className: 'cn-settings__board-name',
          text: t(themeObj.labelKey),
        }),
      ];

      if (!unlocked) {
        cardChildren.push(
          createEl('span', {
            className: 'cn-settings__lock-badge',
            attrs: { 'aria-hidden': 'true' },
            text: '🔒',
          })
        );
      }

      return createEl(
        'button',
        {
          type: 'button',
          className: `cn-settings__board-btn${active ? ' is-active' : ''}${
            unlocked ? '' : ' is-locked'
          }`,
          dataset: { boardTheme: themeId },
          disabled: !unlocked,
          attrs: {
            'aria-pressed': String(active),
            'aria-disabled': String(!unlocked),
          },
          on: {
            click: () => {
              if (!unlocked) return;
              state.boardTheme = themeId;
              state.onBoardThemeChange(themeId);
              render();
            },
          },
        },
        cardChildren
      );
    });

    const appearanceSection = createEl('section', { className: 'cn-settings__section' }, [
      createEl('h3', {
        className: 'cn-settings__section-title',
        text: t('settings.appearance.title'),
      }),
      modeToggle,
      createEl('div', { className: 'cn-settings__board-grid' }, boardCards),
    ]);

    // 3. Audio Section (SFX + Voice Coach + Configure Voice)
    const audioChildren = [
      buildToggleSwitch(t('settings.audio.sfx_label'), state.sfxEnabled, 'sfx', (next) => {
        state.sfxEnabled = next;
        state.onSfxToggle(next);
        render();
      }),
      buildToggleSwitch(t('settings.audio.voice_label'), state.voiceEnabled, 'voice', (next) => {
        state.voiceEnabled = next;
        state.onVoiceToggle(next);
        render();
      }),
      createEl(
        'button',
        {
          type: 'button',
          className: `cn-settings__action-row${state.voiceEnabled ? ' is-highlighted' : ''}`,
          dataset: { action: 'configure-voice' },
          on: { click: () => state.onConfigureVoice() },
        },
        [
          createEl('span', { text: t('settings.audio.voice_configure') }),
          createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '›' }),
        ]
      ),
    ];

    const audioSection = createEl('section', { className: 'cn-settings__section' }, audioChildren);

    // 4. Collapsible Advanced Accordion
    const accordionTrigger = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-settings__accordion-btn',
        dataset: { action: 'toggle-advanced' },
        attrs: { 'aria-expanded': String(state.advancedExpanded) },
        on: {
          click: () => {
            state.advancedExpanded = !state.advancedExpanded;
            render();
          },
        },
      },
      [
        createEl('span', { text: t('settings.advanced.title') }),
        createEl('span', {
          className: `cn-settings__chevron${state.advancedExpanded ? ' is-open' : ''}`,
          attrs: { 'aria-hidden': 'true' },
          text: '▾',
        }),
      ]
    );

    const advancedChildren = [accordionTrigger];
    if (state.advancedExpanded) {
      advancedChildren.push(
        createEl('div', { className: 'cn-settings__accordion-body' }, [
          createEl(
            'button',
            {
              type: 'button',
              className: 'cn-settings__action-row',
              dataset: { action: 'open-sync' },
              on: { click: () => state.onOpenSync() },
            },
            [
              createEl('span', { text: t('settings.advanced.sync_label') }),
              createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '›' }),
            ]
          ),
          buildToggleSwitch(
            t('settings.advanced.unlock_all_label'),
            state.unlockAll,
            'unlockAll',
            (next) => {
              state.unlockAll = next;
              state.onUnlockAllToggle(next);
              render();
            }
          ),
        ])
      );
    }

    const advancedSection = createEl(
      'section',
      { className: 'cn-settings__section is-advanced' },
      advancedChildren
    );

    const panel = createEl(
      'aside',
      {
        className: 'cn-settings__panel',
        attrs: {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': titleId,
        },
      },
      [
        header,
        createEl('div', { className: 'cn-settings__body' }, [
          languageSection,
          openingTierSection,
          appearanceSection,
          audioSection,
          advancedSection,
        ]),
      ]
    );

    root.appendChild(backdrop);
    root.appendChild(panel);
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.open !== undefined) state.open = Boolean(nextProps.open);
    if (nextProps.locale === 'en' || nextProps.locale === 'fr') state.locale = nextProps.locale;
    if (nextProps.colorMode === 'dark' || nextProps.colorMode === 'light') {
      state.colorMode = nextProps.colorMode;
    }
    if (nextProps.boardTheme && boardThemes[nextProps.boardTheme]) {
      state.boardTheme = nextProps.boardTheme;
    }
    if (Array.isArray(nextProps.unlockedBoards)) {
      state.unlockedBoards = [...nextProps.unlockedBoards];
    }
    if (nextProps.sfxEnabled !== undefined) state.sfxEnabled = Boolean(nextProps.sfxEnabled);
    if (nextProps.voiceEnabled !== undefined) state.voiceEnabled = Boolean(nextProps.voiceEnabled);
    if (nextProps.unlockAll !== undefined) state.unlockAll = Boolean(nextProps.unlockAll);
    if (nextProps.advancedExpanded !== undefined) {
      state.advancedExpanded = Boolean(nextProps.advancedExpanded);
    }
    if (typeof nextProps.onClose === 'function') state.onClose = nextProps.onClose;
    if (typeof nextProps.onLocaleChange === 'function') state.onLocaleChange = nextProps.onLocaleChange;
    if (typeof nextProps.onColorModeChange === 'function') {
      state.onColorModeChange = nextProps.onColorModeChange;
    }
    if (typeof nextProps.onBoardThemeChange === 'function') {
      state.onBoardThemeChange = nextProps.onBoardThemeChange;
    }
    if (typeof nextProps.onSfxToggle === 'function') state.onSfxToggle = nextProps.onSfxToggle;
    if (typeof nextProps.onVoiceToggle === 'function') state.onVoiceToggle = nextProps.onVoiceToggle;
    if (typeof nextProps.onConfigureVoice === 'function') {
      state.onConfigureVoice = nextProps.onConfigureVoice;
    }
    if (typeof nextProps.onOpenSync === 'function') state.onOpenSync = nextProps.onOpenSync;
    if (typeof nextProps.onUnlockAllToggle === 'function') {
      state.onUnlockAllToggle = nextProps.onUnlockAllToggle;
    }
    if (nextProps.openingTier !== undefined) {
      state.openingTier = normalizeOpeningTier(nextProps.openingTier);
    }
    if (typeof nextProps.onOpeningTierChange === 'function') {
      state.onOpeningTierChange = nextProps.onOpeningTierChange;
    }
    render();
  }

  function destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
    }
    root.remove();
  }

  render();
  mountIfContainer(root, options.container);

  return {
    element: root,
    update,
    destroy,
  };
}

export const SettingsDrawer = createSettingsDrawer;
export default createSettingsDrawer;
