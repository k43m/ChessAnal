import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

export const TRAIN_TRACKS = Object.freeze([
  Object.freeze({
    id: 'blunder_radar',
    icon: '🎯',
    accent: 'forest',
    titleKey: 'train_hub.blunder_radar.title',
    descKey: 'train_hub.blunder_radar.desc',
  }),
  Object.freeze({
    id: 'opening_survival',
    icon: '📖',
    accent: 'gold',
    titleKey: 'train_hub.opening_survival.title',
    descKey: 'train_hub.opening_survival.desc',
  }),
  Object.freeze({
    id: 'skills_lab',
    icon: '♟️',
    accent: 'teal',
    titleKey: 'train_hub.skills_lab.title',
    descKey: 'train_hub.skills_lab.desc',
  }),
]);

export const OPENING_TIERS = Object.freeze(['under_1000', '1000_to_1400']);

function normalizeTier(value) {
  return OPENING_TIERS.includes(value) ? value : 'under_1000';
}

/**
 * Create the 3-card TrainHub view component (Spec 03 & Spec 05).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {Record<string, number>} [options.counts={}]
 * @param {(trackId: 'blunder_radar' | 'opening_survival' | 'skills_lab') => void} [options.onSelectTrack]
 * @param {'under_1000' | '1000_to_1400'} [options.openingTier='under_1000']
 * @param {(tierId: 'under_1000' | '1000_to_1400') => void} [options.onOpeningTierChange]
 */
export function createTrainHub(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    counts: options.counts && typeof options.counts === 'object' ? { ...options.counts } : {},
    onSelectTrack: typeof options.onSelectTrack === 'function' ? options.onSelectTrack : () => {},
    openingTier: normalizeTier(options.openingTier),
    onOpeningTierChange:
      typeof options.onOpeningTierChange === 'function' ? options.onOpeningTierChange : () => {},
  };

  function selectTier(tierId, focusAfter) {
    if (state.openingTier !== tierId) {
      state.openingTier = tierId;
      state.onOpeningTierChange(tierId);
      render();
    }
    if (focusAfter) {
      const next = root.querySelector(`.cn-train-hub__tier-pill[data-tier="${tierId}"]`);
      if (next) next.focus();
    }
  }

  function buildTierSwitcher(t) {
    const pills = OPENING_TIERS.map((tierId, index) => {
      const active = state.openingTier === tierId;
      return createEl('button', {
        type: 'button',
        className: `cn-train-hub__tier-pill${active ? ' is-active' : ''}`,
        dataset: { tier: tierId },
        attrs: {
          role: 'radio',
          'aria-checked': String(active),
          tabindex: active ? '0' : '-1',
        },
        text: t(`train_hub.opening_tier.${tierId}`),
        on: {
          click: (event) => {
            event.stopPropagation();
            selectTier(tierId, false);
          },
          keydown: (event) => {
            const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
            if (!keys.includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
            const nextIndex = (index + step + OPENING_TIERS.length) % OPENING_TIERS.length;
            selectTier(OPENING_TIERS[nextIndex], true);
          },
        },
      });
    });

    return createEl(
      'div',
      {
        className: 'cn-train-hub__tier-switch',
        attrs: { role: 'radiogroup', 'aria-label': t('train_hub.opening_tier.label') },
      },
      pills
    );
  }

  const root = createEl('section', {
    className: 'cn-train-hub',
  });

  function render() {
    const t = state.t;
    root.replaceChildren();

    const header = createEl('header', { className: 'cn-train-hub__header' }, [
      createEl('h1', { className: 'cn-train-hub__title', text: t('train_hub.title') }),
      createEl('p', { className: 'cn-train-hub__subtitle', text: t('train_hub.subtitle') }),
    ]);

    const cards = TRAIN_TRACKS.map((track) => {
      const rawCount = state.counts[track.id];
      const hasCount = typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount > 0;

      const topRowChildren = [
        createEl('span', {
          className: 'cn-train-hub__icon',
          attrs: { 'aria-hidden': 'true' },
          text: track.icon,
        }),
        createEl('div', { className: 'cn-train-hub__card-head' }, [
          createEl('h2', {
            className: 'cn-train-hub__card-title',
            text: t(track.titleKey),
          }),
        ]),
      ];

      if (hasCount) {
        topRowChildren.push(
          createEl('span', {
            className: 'cn-train-hub__count-badge',
            text: String(Math.trunc(rawCount)),
          })
        );
      }

      const startBtn = createEl('button', {
        type: 'button',
        className: `cn-train-hub__cta is-accent-${track.accent}`,
        dataset: { trackId: track.id },
        text: t('train_hub.start_cta'),
        on: { click: () => state.onSelectTrack(track.id) },
      });

      return createEl(
        'article',
        {
          className: `cn-train-hub__card is-accent-${track.accent}`,
          dataset: { track: track.id },
        },
        [
          createEl('div', { className: 'cn-train-hub__card-top' }, topRowChildren),
          createEl('p', {
            className: 'cn-train-hub__card-desc',
            text: t(track.descKey),
          }),
          ...(track.id === 'opening_survival' ? [buildTierSwitcher(t)] : []),
          startBtn,
        ]
      );
    });

    const shell = createEl('div', { className: 'cn-train-hub__shell' }, [
      header,
      createEl('div', { className: 'cn-train-hub__grid' }, cards),
    ]);

    root.appendChild(shell);
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.counts && typeof nextProps.counts === 'object') {
      state.counts = { ...nextProps.counts };
    }
    if (typeof nextProps.onSelectTrack === 'function') {
      state.onSelectTrack = nextProps.onSelectTrack;
    }
    if (nextProps.openingTier !== undefined) {
      state.openingTier = normalizeTier(nextProps.openingTier);
    }
    if (typeof nextProps.onOpeningTierChange === 'function') {
      state.onOpeningTierChange = nextProps.onOpeningTierChange;
    }
    render();
  }

  function destroy() {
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

export const TrainHub = createTrainHub;
export default createTrainHub;
