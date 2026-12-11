import { growthStages } from '../theme/theme.js';
import {
  STAGE_ASSET_FILES,
  createEl,
  defaultT,
  defaultTArray,
  mountIfContainer,
  normalizeStageId,
  resolveAsset,
} from './domUtils.js';

const COSMETIC_FRAMES = Object.freeze({
  frame_classic: Object.freeze({ badge: null, className: 'is-frame-classic' }),
  frame_gold_glasses: Object.freeze({ badge: '👓', className: 'is-frame-gold-glasses' }),
  frame_oak_crown: Object.freeze({ badge: '👑', className: 'is-frame-oak-crown' }),
});

const DEFAULT_QUESTS = Object.freeze([
  Object.freeze({
    id: 'pins_puzzles',
    icon: '🎯',
    titleKey: 'quests.pins_puzzles.title',
    current: 0,
    target: 3,
    reward: 25,
    claimed: false,
  }),
  Object.freeze({
    id: 'blunder_reflex',
    icon: '⚡',
    titleKey: 'quests.blunder_reflex.title',
    current: 0,
    target: 5,
    reward: 30,
    claimed: false,
  }),
  Object.freeze({
    id: 'opening_survival',
    icon: '📖',
    titleKey: 'quests.opening_survival.title',
    current: 0,
    target: 1,
    reward: 25,
    claimed: false,
  }),
]);

/**
 * Create the Living Home Hero ("Today" screen) component (Spec 01 & Spec 07).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {(key: string) => string[]} [options.tArray]
 * @param {string | number} [options.stageId='acorn']
 * @param {string} [options.eloRange]
 * @param {number} [options.xp=0]
 * @param {number} [options.xpStageMin=0]
 * @param {number} [options.xpNextStage=350]
 * @param {number} [options.streak=0]
 * @param {number} [options.nutsBalance=0]
 * @param {string} [options.equippedFrame='frame_classic']
 * @param {string | null} [options.cosmeticBadge=null]
 * @param {number} [options.dailyTargetMinutes=3]
 * @param {boolean} [options.dailyCompleted=false]
 * @param {string | null} [options.coachGreeting=null]
 * @param {number} [options.greetingIndex]
 * @param {Array<{ id: string, icon?: string, titleKey: string, current: number, target: number, reward: number, claimed?: boolean }>} [options.quests]
 * @param {string} [options.assetBasePath='./']
 * @param {Record<string, string>} [options.assets]
 * @param {() => void} [options.onOpenSettings]
 * @param {(info: { isBonus: boolean, minutes: number }) => void} [options.onStartSession]
 * @param {(questId: string) => void} [options.onClaimQuest]
 * @param {(modeId: 'opening' | 'blunder_reflex') => void} [options.onQuickLaunch]
 */
export function createHomeHeroCard(options = {}) {
  const initialGreetingSeed =
    typeof options.greetingIndex === 'number' && Number.isFinite(options.greetingIndex)
      ? Math.abs(Math.trunc(options.greetingIndex))
      : Math.floor(Math.random() * 100);

  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    tArray: typeof options.tArray === 'function' ? options.tArray : defaultTArray,
    stageId: normalizeStageId(options.stageId ?? 'acorn'),
    eloRange: options.eloRange ?? null,
    xp: Math.max(0, Number(options.xp ?? 0) || 0),
    xpStageMin: Math.max(0, Number(options.xpStageMin ?? 0) || 0),
    xpNextStage: Math.max(1, Number(options.xpNextStage ?? 350) || 350),
    streak: Math.max(0, Number(options.streak ?? 0) || 0),
    nutsBalance: Math.max(0, Number(options.nutsBalance ?? 0) || 0),
    equippedFrame: options.equippedFrame ?? 'frame_classic',
    cosmeticBadge: options.cosmeticBadge ?? null,
    dailyTargetMinutes: Math.max(1, Number(options.dailyTargetMinutes ?? 3) || 3),
    dailyCompleted: Boolean(options.dailyCompleted),
    coachGreeting: typeof options.coachGreeting === 'string' ? options.coachGreeting : null,
    greetingSeed: initialGreetingSeed,
    quests: Array.isArray(options.quests) ? options.quests : DEFAULT_QUESTS,
    assetBasePath: options.assetBasePath ?? './',
    assets: options.assets ?? {},
    onOpenSettings: typeof options.onOpenSettings === 'function' ? options.onOpenSettings : () => {},
    onStartSession: typeof options.onStartSession === 'function' ? options.onStartSession : () => {},
    onClaimQuest: typeof options.onClaimQuest === 'function' ? options.onClaimQuest : () => {},
    onQuickLaunch: typeof options.onQuickLaunch === 'function' ? options.onQuickLaunch : () => {},
  };

  const root = createEl('section', {
    className: 'cn-home',
    dataset: { stage: state.stageId },
  });

  function assetUrl(filename) {
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  function resolveCoachTip() {
    if (state.coachGreeting && state.coachGreeting.trim().length > 0) {
      return state.coachGreeting;
    }
    const greetings = state.tArray('home.coach_daily_greetings');
    if (Array.isArray(greetings) && greetings.length > 0) {
      return String(greetings[state.greetingSeed % greetings.length]);
    }
    return state.t('onboarding.welcome.coach_greeting');
  }

  function computeXpMetrics() {
    const span = Math.max(1, state.xpNextStage - state.xpStageMin);
    const gained = Math.max(0, state.xp - state.xpStageMin);
    const pct = Math.min(100, Math.round((gained / span) * 100));
    const remaining = Math.max(0, state.xpNextStage - state.xp);
    return { pct, remaining };
  }

  function buildTopBar() {
    const t = state.t;

    const brand = createEl('div', { className: 'cn-home__brand' }, [
      createEl('img', {
        className: 'cn-home__brand-emblem',
        src: assetUrl('logo.png'),
        alt: t('app.name'),
        attrs: { width: '32', height: '32', decoding: 'async' },
      }),
      createEl('span', { className: 'cn-home__brand-title', text: t('app.name') }),
    ]);

    const streakPill = createEl(
      'div',
      {
        className: `cn-home__stat-pill is-streak${state.streak > 0 ? ' is-lit' : ''}`,
        attrs: {
          'aria-label': t('progression.streak.days_count', { count: state.streak }),
        },
      },
      [
        createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🔥' }),
        createEl('span', { className: 'cn-home__stat-value', text: String(state.streak) }),
      ]
    );

    const nutsPill = createEl(
      'div',
      {
        className: 'cn-home__stat-pill is-nuts',
        attrs: { 'aria-label': t('victory.stat_nuts') },
      },
      [
        createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🌰' }),
        createEl('span', { className: 'cn-home__stat-value', text: String(state.nutsBalance) }),
      ]
    );

    const settingsBtn = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-home__settings-btn',
        attrs: { 'aria-label': t('settings.title') },
        on: { click: () => state.onOpenSettings() },
      },
      [createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '⚙️' })]
    );

    return createEl('header', { className: 'cn-home__topbar' }, [
      brand,
      createEl('div', { className: 'cn-home__counters' }, [streakPill, nutsPill, settingsBtn]),
    ]);
  }

  function buildHeroMascotCard() {
    const t = state.t;
    const stageToken = growthStages[state.stageId] ?? growthStages.acorn;
    const stageFile = STAGE_ASSET_FILES[state.stageId] ?? STAGE_ASSET_FILES.acorn;
    const frameConfig = COSMETIC_FRAMES[state.equippedFrame] ?? COSMETIC_FRAMES.frame_classic;
    const badgeGlyph = state.cosmeticBadge ?? frameConfig.badge;
    const { pct, remaining } = computeXpMetrics();
    const eloRangeText =
      typeof state.eloRange === 'string' && state.eloRange.length > 0
        ? state.eloRange
        : t(`progression.stage.${state.stageId}.elo_range`);

    const avatarChildren = [
      createEl('img', {
        className: 'cn-home__stage-img',
        src: assetUrl(stageFile),
        alt: t(stageToken.titleKey),
        attrs: { width: '88', height: '88', decoding: 'async' },
      }),
    ];

    if (badgeGlyph) {
      avatarChildren.push(
        createEl('span', {
          className: 'cn-home__cosmetic-badge',
          attrs: { 'aria-hidden': 'true' },
          text: badgeGlyph,
        })
      );
    }

    const avatarWrap = createEl(
      'div',
      {
        className: `cn-home__stage-frame ${frameConfig.className}`,
        style: {
          '--cn-stage-glow': stageToken.glow,
          '--cn-stage-accent': stageToken.accent,
          '--cn-stage-border': stageToken.border,
        },
      },
      avatarChildren
    );

    const xpFill = createEl('div', {
      className: 'cn-home__xp-fill',
      style: { width: `${pct}%` },
    });

    const xpBar = createEl(
      'div',
      {
        className: 'cn-home__xp-track',
        attrs: {
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': String(pct),
          'aria-label': t('progression.xp_to_next', { xp: remaining }),
        },
      },
      [xpFill]
    );

    const stageInfo = createEl('div', { className: 'cn-home__stage-info' }, [
      createEl('div', { className: 'cn-home__stage-head' }, [
        createEl('h1', { className: 'cn-home__stage-title', text: t(stageToken.titleKey) }),
        createEl('span', { className: 'cn-home__elo-pill', text: eloRangeText }),
      ]),
      createEl('div', { className: 'cn-home__xp-block' }, [
        xpBar,
        createEl('div', { className: 'cn-home__xp-meta' }, [
          createEl('span', {
            className: 'cn-home__xp-next',
            text: t('progression.xp_to_next', { xp: remaining }),
          }),
          createEl('span', {
            className: 'cn-home__xp-ratio',
            text: `${state.xp}/${state.xpNextStage}`,
          }),
        ]),
      ]),
    ]);

    const heroMain = createEl('div', { className: 'cn-home__hero-main' }, [avatarWrap, stageInfo]);

    const coachTip = createEl('div', { className: 'cn-home__coach-tip' }, [
      createEl('img', {
        className: 'cn-home__coach-mini',
        src: assetUrl('coach_nutty.png'),
        alt: t('mascot.names.coach_squirrel'),
        attrs: { width: '36', height: '36', decoding: 'async' },
      }),
      createEl('div', { className: 'cn-home__coach-bubble' }, [
        createEl('p', { className: 'cn-home__coach-text', text: resolveCoachTip() }),
      ]),
    ]);

    return createEl(
      'article',
      {
        className: 'cn-home__hero-card',
        style: { '--cn-stage-glow': stageToken.glow, '--cn-stage-accent': stageToken.accent },
      },
      [heroMain, coachTip]
    );
  }

  function buildDailyWorkoutCta() {
    const t = state.t;
    const isCompleted = state.dailyCompleted;

    const ctaChildren = [];
    if (isCompleted) {
      ctaChildren.push(
        createEl('span', { className: 'cn-daily-cta__completed-badge' }, [
          createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '✓' }),
          createEl('span', { text: t('home.daily_session.completed_badge') }),
        ])
      );
    }

    const ctaLabel = isCompleted
      ? t('home.daily_session.cta_bonus')
      : t('home.daily_session.cta_start', { minutes: state.dailyTargetMinutes });

    const button = createEl(
      'button',
      {
        type: 'button',
        className: `cn-daily-cta__btn${isCompleted ? ' is-bonus' : ''}`,
        on: {
          click: () =>
            state.onStartSession({
              isBonus: isCompleted,
              minutes: state.dailyTargetMinutes,
            }),
        },
      },
      [
        createEl('span', {
          className: 'cn-daily-cta__icon',
          attrs: { 'aria-hidden': 'true' },
          text: isCompleted ? '🌟' : '⚡',
        }),
        createEl('span', { className: 'cn-daily-cta__label', text: ctaLabel }),
      ]
    );

    ctaChildren.push(button);

    return createEl('div', { className: 'cn-daily-cta' }, ctaChildren);
  }

  function buildQuestsStrip() {
    const t = state.t;
    const quests = state.quests.slice(0, 3);

    const questCards = quests.map((quest) => {
      const target = Math.max(1, Number(quest.target ?? 1) || 1);
      const current = Math.min(target, Math.max(0, Number(quest.current ?? 0) || 0));
      const pct = Math.round((current / target) * 100);
      const isComplete = current >= target;
      const isClaimed = Boolean(quest.claimed);

      let actionNode;
      if (isClaimed) {
        actionNode = createEl('span', {
          className: 'cn-home__quest-pill is-claimed',
          text: `✓ ${t('quests.claimed_badge')}`,
        });
      } else if (isComplete) {
        actionNode = createEl('button', {
          type: 'button',
          className: 'cn-home__quest-claim-btn',
          text: t('quests.claim_cta', { reward: quest.reward }),
          on: { click: () => state.onClaimQuest(quest.id) },
        });
      } else {
        actionNode = createEl('span', {
          className: 'cn-home__quest-pill',
          text: `+${quest.reward} 🌰`,
        });
      }

      return createEl(
        'article',
        {
          className: `cn-home__quest-card${isComplete && !isClaimed ? ' is-claimable' : ''}${
            isClaimed ? ' is-claimed' : ''
          }`,
          dataset: { questId: quest.id },
        },
        [
          createEl('div', { className: 'cn-home__quest-top' }, [
            createEl('span', {
              className: 'cn-home__quest-icon',
              attrs: { 'aria-hidden': 'true' },
              text: quest.icon ?? '🌰',
            }),
            createEl('span', {
              className: 'cn-home__quest-title',
              text: t(quest.titleKey),
            }),
            actionNode,
          ]),
          createEl('div', { className: 'cn-home__quest-progress-row' }, [
            createEl(
              'div',
              {
                className: 'cn-home__quest-bar',
                attrs: {
                  role: 'progressbar',
                  'aria-valuemin': '0',
                  'aria-valuemax': String(target),
                  'aria-valuenow': String(current),
                  'aria-label': t(quest.titleKey),
                },
              },
              [createEl('div', { className: 'cn-home__quest-bar-fill', style: { width: `${pct}%` } })]
            ),
            createEl('span', {
              className: 'cn-home__quest-count',
              text: `${current}/${target}`,
            }),
          ]),
        ]
      );
    });

    return createEl('section', { className: 'cn-home__quests' }, [
      createEl('h2', {
        className: 'cn-home__section-title',
        text: t('home.quests.section_title'),
      }),
      createEl('div', { className: 'cn-home__quest-list' }, questCards),
    ]);
  }

  function buildQuickLaunchShelf() {
    const t = state.t;

    const openingCard = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-home__quick-card is-opening',
        dataset: { quickLaunch: 'opening' },
        on: { click: () => state.onQuickLaunch('opening') },
      },
      [
        createEl('span', {
          className: 'cn-home__quick-icon',
          attrs: { 'aria-hidden': 'true' },
          text: '📖',
        }),
        createEl('span', {
          className: 'cn-home__quick-label',
          text: t('home.quick_launch.resume_opening'),
        }),
      ]
    );

    const reflexCard = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-home__quick-card is-reflex',
        dataset: { quickLaunch: 'blunder_reflex' },
        on: { click: () => state.onQuickLaunch('blunder_reflex') },
      },
      [
        createEl('span', {
          className: 'cn-home__quick-icon',
          attrs: { 'aria-hidden': 'true' },
          text: '⚡',
        }),
        createEl('span', {
          className: 'cn-home__quick-label',
          text: t('home.quick_launch.blunder_reflex'),
        }),
      ]
    );

    return createEl('div', { className: 'cn-home__quick-shelf' }, [openingCard, reflexCard]);
  }

  function render() {
    root.dataset.stage = state.stageId;
    root.replaceChildren();

    const shell = createEl('div', { className: 'cn-home__shell' }, [
      buildTopBar(),
      buildHeroMascotCard(),
      buildDailyWorkoutCta(),
      buildQuestsStrip(),
      buildQuickLaunchShelf(),
    ]);

    root.appendChild(shell);
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (typeof nextProps.tArray === 'function') state.tArray = nextProps.tArray;
    if (nextProps.stageId !== undefined) state.stageId = normalizeStageId(nextProps.stageId);
    if (nextProps.eloRange !== undefined) state.eloRange = nextProps.eloRange;
    if (nextProps.xp !== undefined) state.xp = Math.max(0, Number(nextProps.xp) || 0);
    if (nextProps.xpStageMin !== undefined) {
      state.xpStageMin = Math.max(0, Number(nextProps.xpStageMin) || 0);
    }
    if (nextProps.xpNextStage !== undefined) {
      state.xpNextStage = Math.max(1, Number(nextProps.xpNextStage) || 1);
    }
    if (nextProps.streak !== undefined) state.streak = Math.max(0, Number(nextProps.streak) || 0);
    if (nextProps.nutsBalance !== undefined) {
      state.nutsBalance = Math.max(0, Number(nextProps.nutsBalance) || 0);
    }
    if (nextProps.equippedFrame !== undefined) state.equippedFrame = nextProps.equippedFrame;
    if (nextProps.cosmeticBadge !== undefined) state.cosmeticBadge = nextProps.cosmeticBadge;
    if (nextProps.dailyTargetMinutes !== undefined) {
      state.dailyTargetMinutes = Math.max(1, Number(nextProps.dailyTargetMinutes) || 3);
    }
    if (nextProps.dailyCompleted !== undefined) state.dailyCompleted = Boolean(nextProps.dailyCompleted);
    if (nextProps.coachGreeting !== undefined) state.coachGreeting = nextProps.coachGreeting;
    if (typeof nextProps.greetingIndex === 'number' && Number.isFinite(nextProps.greetingIndex)) {
      state.greetingSeed = Math.abs(Math.trunc(nextProps.greetingIndex));
    }
    if (Array.isArray(nextProps.quests)) state.quests = nextProps.quests;
    if (typeof nextProps.assetBasePath === 'string') state.assetBasePath = nextProps.assetBasePath;
    if (nextProps.assets && typeof nextProps.assets === 'object') state.assets = nextProps.assets;
    if (typeof nextProps.onOpenSettings === 'function') state.onOpenSettings = nextProps.onOpenSettings;
    if (typeof nextProps.onStartSession === 'function') state.onStartSession = nextProps.onStartSession;
    if (typeof nextProps.onClaimQuest === 'function') state.onClaimQuest = nextProps.onClaimQuest;
    if (typeof nextProps.onQuickLaunch === 'function') state.onQuickLaunch = nextProps.onQuickLaunch;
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

export const HomeHeroCard = createHomeHeroCard;
export default createHomeHeroCard;
