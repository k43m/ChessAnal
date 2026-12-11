import { mascotStates } from '../theme/theme.js';
import {
  createEl,
  defaultT,
  mountIfContainer,
  resolveAsset,
} from './domUtils.js';

const EMOTION_BADGES = Object.freeze({
  idle: null,
  happy: '✨',
  shocked: '😱',
  thinking: '🔍',
});

const ALL_ANIMATION_CLASSES = Object.freeze(
  Object.values(mascotStates).map((token) => token.animation)
);

function normalizeMascotState(nextState) {
  return Object.prototype.hasOwnProperty.call(mascotStates, nextState) ? nextState : 'idle';
}

/**
 * Create the live Coach Squirrel dialogue bar docked above the chessboard (Spec 02).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {'idle' | 'thinking' | 'happy' | 'shocked'} [options.state='idle']
 * @param {string} [options.message='']
 * @param {boolean} [options.ttsEnabled=false]
 * @param {string} [options.assetBasePath='./']
 * @param {Record<string, string>} [options.assets]
 * @param {(message: string) => void} [options.onSpeak]
 */
export function createMascotCoachBar(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    mood: normalizeMascotState(options.state ?? 'idle'),
    message: typeof options.message === 'string' ? options.message : '',
    ttsEnabled: Boolean(options.ttsEnabled),
    assetBasePath: options.assetBasePath ?? './',
    assets: options.assets ?? {},
    onSpeak: typeof options.onSpeak === 'function' ? options.onSpeak : () => {},
  };

  function assetUrl(filename) {
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  const avatarImg = createEl('img', {
    className: 'cn-coach-bar__avatar-img',
    src: assetUrl('coach_nutty.png'),
    alt: state.t('mascot.names.coach_squirrel'),
    attrs: { width: '56', height: '56', decoding: 'async' },
  });

  const emotionBadge = createEl('span', {
    className: 'cn-coach-bar__emotion-badge',
    attrs: { 'aria-hidden': 'true' },
  });

  const avatarRing = createEl('div', { className: 'cn-coach-bar__avatar-ring' }, [
    avatarImg,
    emotionBadge,
  ]);

  const avatarSlot = createEl('div', { className: 'cn-coach-bar__avatar-slot' }, [avatarRing]);

  const coachNameEl = createEl('span', { className: 'cn-coach-bar__name' });
  const statePillEl = createEl('span', { className: 'cn-coach-bar__state-pill' });

  const speakBtn = createEl(
    'button',
    {
      type: 'button',
      className: 'cn-coach-bar__speak-btn',
      on: {
        click: () => {
          if (state.message) {
            state.onSpeak(state.message);
          }
        },
      },
    },
    [createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🔊' })]
  );

  const bubbleHeader = createEl('div', { className: 'cn-coach-bar__bubble-head' }, [
    createEl('div', { className: 'cn-coach-bar__identity' }, [coachNameEl, statePillEl]),
    speakBtn,
  ]);

  const messageEl = createEl('p', {
    className: 'cn-coach-bar__message',
    attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' },
  });

  const bubble = createEl('div', { className: 'cn-coach-bar__bubble' }, [bubbleHeader, messageEl]);

  const root = createEl(
    'section',
    {
      className: 'cn-coach-bar',
      dataset: { state: state.mood },
    },
    [avatarSlot, bubble]
  );

  function applyStateVisuals({ retriggerAnimation = false } = {}) {
    const t = state.t;
    const token = mascotStates[state.mood] ?? mascotStates.idle;

    root.dataset.state = token.id;
    root.style.setProperty('--cn-coach-ring', token.ringColor);
    root.style.setProperty('--cn-coach-glow', token.glowColor);
    root.style.setProperty('--cn-coach-badge-bg', token.badgeBg);
    root.style.setProperty('--cn-coach-badge-text', token.badgeText);

    avatarImg.src = assetUrl('coach_nutty.png');
    avatarImg.alt = t('mascot.names.coach_squirrel');

    avatarRing.classList.remove(...ALL_ANIMATION_CLASSES);
    if (retriggerAnimation && typeof avatarRing.offsetWidth === 'number') {
      // Force reflow so one-shot happy/shocked reactions replay cleanly on consecutive events
      void avatarRing.offsetWidth;
    }
    avatarRing.classList.add(token.animation);

    const badgeGlyph = EMOTION_BADGES[token.id];
    if (badgeGlyph) {
      emotionBadge.textContent = badgeGlyph;
      emotionBadge.hidden = false;
    } else {
      emotionBadge.textContent = '';
      emotionBadge.hidden = true;
    }

    coachNameEl.textContent = t('mascot.names.coach_squirrel');
    statePillEl.textContent = t(token.labelKey);

    messageEl.textContent = state.message || t('onboarding.first_move_tip.coach_prompt');

    speakBtn.hidden = !state.ttsEnabled;
    speakBtn.setAttribute('aria-label', t('settings.audio.voice_label'));
    speakBtn.disabled = !state.message;
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (typeof nextProps.assetBasePath === 'string') state.assetBasePath = nextProps.assetBasePath;
    if (nextProps.assets && typeof nextProps.assets === 'object') state.assets = nextProps.assets;
    if (typeof nextProps.onSpeak === 'function') state.onSpeak = nextProps.onSpeak;

    const hadStateUpdate = nextProps.state !== undefined;
    if (hadStateUpdate) {
      state.mood = normalizeMascotState(nextProps.state);
    }
    if (nextProps.message !== undefined) {
      state.message = typeof nextProps.message === 'string' ? nextProps.message : '';
    }
    if (nextProps.ttsEnabled !== undefined) {
      state.ttsEnabled = Boolean(nextProps.ttsEnabled);
    }

    applyStateVisuals({ retriggerAnimation: hadStateUpdate });
  }

  function destroy() {
    root.remove();
  }

  applyStateVisuals({ retriggerAnimation: false });
  mountIfContainer(root, options.container);

  return {
    element: root,
    update,
    destroy,
  };
}

export const MascotCoachBar = createMascotCoachBar;
export default createMascotCoachBar;
