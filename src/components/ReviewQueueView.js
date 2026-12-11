import { mascotStates } from '../theme/theme.js';
import {
  createEl,
  defaultT,
  mountIfContainer,
  resolveAsset,
} from './domUtils.js';

const TYPE_ICONS = Object.freeze({
  reflex: '⚡',
  cct: '🔍',
  opening: '📖',
  revenge: '🔁',
  endgame: '♟️',
});

const VALID_STEP_TYPES = new Set(['reflex', 'cct', 'opening', 'revenge', 'endgame']);

/**
 * Create the Mistake Review Queue ("Revenge Queue") view component (Spec 06).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {Array<{ id: string, type?: string, titleKey?: string, cleanStreak?: number, isDue?: boolean }>} [options.items=[]]
 * @param {string} [options.assetBasePath='../mobile/']
 * @param {Record<string, string>} [options.assets]
 * @param {(items: Array<object>) => void} [options.onStartRevenge]
 * @param {(item: object) => void} [options.onRetryItem]
 * @param {() => void} [options.onGoTrain]
 */
export function createReviewQueueView(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    items: Array.isArray(options.items) ? [...options.items] : [],
    assetBasePath: options.assetBasePath ?? '../mobile/',
    assets: options.assets ?? {},
    onStartRevenge: typeof options.onStartRevenge === 'function' ? options.onStartRevenge : () => {},
    onRetryItem: typeof options.onRetryItem === 'function' ? options.onRetryItem : () => {},
    onGoTrain: typeof options.onGoTrain === 'function' ? options.onGoTrain : () => {},
  };

  const root = createEl('section', {
    className: 'cn-review',
  });

  function assetUrl(filename) {
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  function buildEmptyState() {
    const t = state.t;
    const happy = mascotStates.happy;

    return createEl('article', { className: 'cn-review__empty-card' }, [
      createEl(
        'div',
        {
          className: `cn-review__empty-avatar-ring ${happy.animation}`,
          style: {
            '--cn-happy-ring': happy.ringColor,
            '--cn-happy-glow': happy.glowColor,
          },
        },
        [
          createEl('img', {
            className: 'cn-review__empty-avatar',
            src: assetUrl('coach_nutty.png'),
            alt: t('mascot.names.coach_squirrel'),
            attrs: { width: '76', height: '76', decoding: 'async' },
          }),
          createEl('span', {
            className: 'cn-review__empty-sparkle',
            attrs: { 'aria-hidden': 'true' },
            text: '✨',
          }),
        ]
      ),
      createEl('h1', { className: 'cn-review__empty-title', text: t('review.empty_title') }),
      createEl('p', { className: 'cn-review__empty-body', text: t('review.empty_body') }),
      createEl('button', {
        type: 'button',
        className: 'cn-review__empty-cta',
        text: t('review.empty_cta'),
        on: { click: () => state.onGoTrain() },
      }),
    ]);
  }

  function buildPopulatedState() {
    const t = state.t;
    const count = state.items.length;

    const header = createEl('header', { className: 'cn-review__header' }, [
      createEl('h1', { className: 'cn-review__title', text: t('review.title') }),
      createEl('p', { className: 'cn-review__subtitle', text: t('review.subtitle') }),
    ]);

    const revengeCta = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-review__revenge-cta',
        on: { click: () => state.onStartRevenge([...state.items]) },
      },
      [
        createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🔥' }),
        createEl('span', { text: t('review.revenge_cta', { count }) }),
      ]
    );

    const itemNodes = state.items.map((item) => {
      const stepType = VALID_STEP_TYPES.has(item.type) ? item.type : 'revenge';
      const done = Math.min(2, Math.max(0, Math.trunc(Number(item.cleanStreak ?? 0) || 0)));
      const isDue = item.isDue !== false;
      const titleText = item.titleKey ? t(item.titleKey) : t('session.step_types.revenge');

      const badges = [
        createEl('span', { className: 'cn-review__type-pill' }, [
          createEl('span', { attrs: { 'aria-hidden': 'true' }, text: TYPE_ICONS[stepType] ?? '🔁' }),
          createEl('span', { text: t(`session.step_types.${stepType}`) }),
        ]),
      ];

      if (isDue) {
        badges.push(
          createEl('span', {
            className: 'cn-review__due-pill',
            text: t('review.due_badge'),
          })
        );
      }

      const pips = createEl('span', { className: 'cn-review__pips', attrs: { 'aria-hidden': 'true' } }, [
        createEl('span', { className: `cn-review__pip${done >= 1 ? ' is-filled' : ''}` }),
        createEl('span', { className: `cn-review__pip${done >= 2 ? ' is-filled' : ''}` }),
      ]);

      return createEl(
        'article',
        {
          className: 'cn-review__card',
          dataset: { itemId: item.id },
        },
        [
          createEl('div', { className: 'cn-review__card-badges' }, badges),
          createEl('h2', { className: 'cn-review__card-title', text: titleText }),
          createEl('div', { className: 'cn-review__card-footer' }, [
            createEl('div', { className: 'cn-review__mastery' }, [
              pips,
              createEl('span', {
                className: 'cn-review__mastery-text',
                text: t('review.mastered_progress', { done, total: 2 }),
              }),
            ]),
            createEl('button', {
              type: 'button',
              className: 'cn-review__retry-btn',
              dataset: { retryId: item.id },
              text: t('review.item_retry_cta'),
              on: { click: () => state.onRetryItem(item) },
            }),
          ]),
        ]
      );
    });

    return [
      header,
      revengeCta,
      createEl('div', { className: 'cn-review__list' }, itemNodes),
    ];
  }

  function render() {
    root.replaceChildren();
    const shellChildren =
      state.items.length === 0 ? [buildEmptyState()] : buildPopulatedState();
    root.appendChild(createEl('div', { className: 'cn-review__shell' }, shellChildren));
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (Array.isArray(nextProps.items)) state.items = [...nextProps.items];
    if (typeof nextProps.assetBasePath === 'string') {
      state.assetBasePath = nextProps.assetBasePath;
    }
    if (nextProps.assets && typeof nextProps.assets === 'object') {
      state.assets = nextProps.assets;
    }
    if (typeof nextProps.onStartRevenge === 'function') {
      state.onStartRevenge = nextProps.onStartRevenge;
    }
    if (typeof nextProps.onRetryItem === 'function') {
      state.onRetryItem = nextProps.onRetryItem;
    }
    if (typeof nextProps.onGoTrain === 'function') {
      state.onGoTrain = nextProps.onGoTrain;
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

export const ReviewQueueView = createReviewQueueView;
export default createReviewQueueView;
