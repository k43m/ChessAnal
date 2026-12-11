import { growthStages, mascotStates } from '../theme/theme.js';
import {
  STAGE_ASSET_FILES,
  createEl,
  defaultT,
  mountIfContainer,
  normalizeStageId,
  resolveAsset,
} from './domUtils.js';

const CONFETTI_PIECES = Object.freeze([
  Object.freeze({ glyph: '🍂', left: '10%', delay: '0ms', drift: '-18px' }),
  Object.freeze({ glyph: '🌰', left: '22%', delay: '80ms', drift: '14px' }),
  Object.freeze({ glyph: '🍃', left: '36%', delay: '40ms', drift: '-12px' }),
  Object.freeze({ glyph: '✨', left: '50%', delay: '120ms', drift: '10px' }),
  Object.freeze({ glyph: '🌰', left: '64%', delay: '60ms', drift: '-15px' }),
  Object.freeze({ glyph: '🍃', left: '78%', delay: '100ms', drift: '16px' }),
  Object.freeze({ glyph: '🍂', left: '89%', delay: '30ms', drift: '-10px' }),
]);

/**
 * Create the celebratory SessionCompleteModal component (Spec 07).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {boolean} [options.open=false]
 * @param {boolean} [options.isFlawless=false]
 * @param {number} [options.accuracyPct=100]
 * @param {number} [options.nutsEarned=0]
 * @param {number} [options.streak=1]
 * @param {number} [options.xpBefore=0]
 * @param {number} [options.xpAfter=50]
 * @param {number} [options.xpStageMin=0]
 * @param {number} [options.xpNextStage=350]
 * @param {string | number} [options.stageBefore='acorn']
 * @param {string | number} [options.stageAfter='acorn']
 * @param {{ id: string, titleKey: string, reward: number, claimed?: boolean } | null} [options.claimableQuest=null]
 * @param {string} [options.assetBasePath='./']
 * @param {Record<string, string>} [options.assets]
 * @param {() => void} [options.onHome]
 * @param {() => void} [options.onBonus]
 * @param {(questId: string) => void} [options.onClaimQuest]
 * @param {() => void} [options.onClose]
 */
export function createSessionCompleteModal(options = {}) {
  const titleId = `cn-victory-title-${Math.random().toString(36).slice(2, 8)}`;

  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    open: Boolean(options.open),
    isFlawless: Boolean(options.isFlawless),
    accuracyPct: Math.min(100, Math.max(0, Math.round(Number(options.accuracyPct ?? 100) || 0))),
    nutsEarned: Math.max(0, Math.trunc(Number(options.nutsEarned ?? 0) || 0)),
    streak: Math.max(0, Math.trunc(Number(options.streak ?? 0) || 0)),
    xpBefore: Math.max(0, Math.trunc(Number(options.xpBefore ?? 0) || 0)),
    xpAfter: Math.max(0, Math.trunc(Number(options.xpAfter ?? 0) || 0)),
    xpStageMin: Math.max(0, Math.trunc(Number(options.xpStageMin ?? 0) || 0)),
    xpNextStage: Math.max(1, Math.trunc(Number(options.xpNextStage ?? 350) || 350)),
    stageBefore: normalizeStageId(options.stageBefore ?? 'acorn'),
    stageAfter: normalizeStageId(options.stageAfter ?? options.stageBefore ?? 'acorn'),
    claimableQuest: options.claimableQuest ? { ...options.claimableQuest } : null,
    assetBasePath: options.assetBasePath ?? './',
    assets: options.assets ?? {},
    onHome: typeof options.onHome === 'function' ? options.onHome : () => {},
    onBonus: typeof options.onBonus === 'function' ? options.onBonus : () => {},
    onNextLesson: typeof options.onNextLesson === 'function' ? options.onNextLesson : null,
    onClaimQuest: typeof options.onClaimQuest === 'function' ? options.onClaimQuest : () => {},
    onClose: typeof options.onClose === 'function' ? options.onClose : null,
  };

  let xpAnimFrame = null;

  const root = createEl('div', {
    className: 'cn-victory-modal',
    attrs: { hidden: !state.open },
  });

  function assetUrl(filename) {
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  function handleDismiss() {
    if (state.onClose) {
      state.onClose();
    } else {
      state.onHome();
    }
  }

  function onKeyDown(event) {
    if (!state.open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      handleDismiss();
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  function calcXpPct(xpValue) {
    const span = Math.max(1, state.xpNextStage - state.xpStageMin);
    const gained = Math.max(0, xpValue - state.xpStageMin);
    return Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  }

  function cancelXpAnimation() {
    if (xpAnimFrame !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(xpAnimFrame);
      xpAnimFrame = null;
    }
  }

  function render() {
    cancelXpAnimation();
    root.hidden = !state.open;
    root.classList.toggle('is-open', state.open);
    root.replaceChildren();

    if (!state.open) return;

    const t = state.t;
    const stageBeforeToken = growthStages[state.stageBefore] ?? growthStages.acorn;
    const stageAfterToken = growthStages[state.stageAfter] ?? growthStages.acorn;
    const didStageUp = stageAfterToken.order > stageBeforeToken.order;
    const happyToken = mascotStates.happy;

    const pctBefore = calcXpPct(state.xpBefore);
    const pctAfter = calcXpPct(state.xpAfter);
    const xpDelta = Math.max(0, state.xpAfter - state.xpBefore);
    const xpRemaining = Math.max(0, state.xpNextStage - state.xpAfter);

    const backdrop = createEl('div', {
      className: 'cn-victory-modal__backdrop',
      on: { click: handleDismiss },
    });

    const confettiLayer = createEl(
      'div',
      { className: 'cn-victory-modal__confetti', attrs: { 'aria-hidden': 'true' } },
      CONFETTI_PIECES.map((piece) =>
        createEl('span', {
          className: 'cn-victory-modal__confetti-item',
          style: {
            left: piece.left,
            animationDelay: piece.delay,
            '--cn-confetti-drift': piece.drift,
          },
          text: piece.glyph,
        })
      )
    );

    const header = createEl('div', { className: 'cn-victory-modal__header' }, [
      confettiLayer,
      createEl(
        'div',
        {
          className: `cn-victory-modal__avatar-ring ${happyToken.animation}`,
          style: {
            '--cn-happy-ring': happyToken.ringColor,
            '--cn-happy-glow': happyToken.glowColor,
          },
        },
        [
          createEl('img', {
            className: 'cn-victory-modal__avatar-img',
            src: assetUrl('coach_nutty.png'),
            alt: t('mascot.names.coach_squirrel'),
            attrs: { width: '72', height: '72', decoding: 'async' },
          }),
          createEl('span', {
            className: 'cn-victory-modal__sparkle',
            attrs: { 'aria-hidden': 'true' },
            text: '✨',
          }),
        ]
      ),
      createEl('h2', {
        id: titleId,
        className: 'cn-victory-modal__title',
        text: state.isFlawless ? t('victory.title_flawless') : t('victory.title_great'),
      }),
    ]);

    const statPills = createEl('div', { className: 'cn-victory-modal__stats' }, [
      createEl('div', { className: 'cn-victory-modal__stat is-accuracy' }, [
        createEl('span', { className: 'cn-victory-modal__stat-val', text: `${state.accuracyPct}%` }),
        createEl('span', { className: 'cn-victory-modal__stat-lbl', text: t('victory.stat_accuracy') }),
      ]),
      createEl('div', { className: 'cn-victory-modal__stat is-nuts' }, [
        createEl('span', {
          className: 'cn-victory-modal__stat-val',
          text: `+${state.nutsEarned} 🌰`,
        }),
        createEl('span', { className: 'cn-victory-modal__stat-lbl', text: t('victory.stat_nuts') }),
      ]),
      createEl('div', { className: 'cn-victory-modal__stat is-streak' }, [
        createEl('span', {
          className: 'cn-victory-modal__stat-val',
          text: `🔥 ${t('progression.streak.days_count', { count: state.streak })}`,
        }),
        createEl('span', { className: 'cn-victory-modal__stat-lbl', text: t('victory.stat_streak') }),
      ]),
    ]);

    const xpFill = createEl('div', {
      className: 'cn-victory-modal__xp-fill',
      style: { width: `${pctBefore}%` },
    });

    const xpSection = createEl('div', { className: 'cn-victory-modal__xp' }, [
      createEl('div', { className: 'cn-victory-modal__xp-head' }, [
        createEl('span', {
          className: 'cn-victory-modal__xp-stage',
          text: t(stageAfterToken.titleKey),
        }),
        createEl('span', {
          className: 'cn-victory-modal__xp-delta',
          text: `+${xpDelta} XP`,
        }),
      ]),
      createEl(
        'div',
        {
          className: 'cn-victory-modal__xp-track',
          attrs: {
            role: 'progressbar',
            'aria-valuemin': '0',
            'aria-valuemax': '100',
            'aria-valuenow': String(pctAfter),
            'aria-label': t('progression.xp_to_next', { xp: xpRemaining }),
          },
        },
        [xpFill]
      ),
      createEl('div', { className: 'cn-victory-modal__xp-meta' }, [
        createEl('span', { text: t('progression.xp_to_next', { xp: xpRemaining }) }),
        createEl('span', {
          className: 'cn-victory-modal__xp-ratio',
          text: `${state.xpAfter}/${state.xpNextStage}`,
        }),
      ]),
    ]);

    const cardChildren = [header, statPills, xpSection];

    if (didStageUp) {
      const stageAsset = STAGE_ASSET_FILES[state.stageAfter] ?? STAGE_ASSET_FILES.acorn;
      const newStageTitle = t(stageAfterToken.titleKey);
      cardChildren.push(
        createEl(
          'div',
          {
            className: 'cn-victory-modal__stage-up',
            style: {
              '--cn-stage-glow': stageAfterToken.glow,
              '--cn-stage-border': stageAfterToken.border,
            },
          },
          [
            createEl('img', {
              className: 'cn-victory-modal__stage-img',
              src: assetUrl(stageAsset),
              alt: newStageTitle,
              attrs: { width: '56', height: '56', decoding: 'async' },
            }),
            createEl('p', {
              className: 'cn-victory-modal__stage-text',
              text: t('victory.stage_up_banner', { stage: newStageTitle }),
            }),
          ]
        )
      );
    }

    if (state.claimableQuest && !state.claimableQuest.claimed) {
      const quest = state.claimableQuest;
      cardChildren.push(
        createEl('div', { className: 'cn-victory-modal__quest' }, [
          createEl('span', {
            className: 'cn-victory-modal__quest-title',
            text: t(quest.titleKey),
          }),
          createEl('button', {
            type: 'button',
            className: 'cn-victory-modal__quest-claim',
            text: t('quests.claim_cta', { reward: quest.reward }),
            on: {
              click: () => {
                state.claimableQuest = { ...quest, claimed: true };
                state.onClaimQuest(quest.id);
                render();
              },
            },
          }),
        ])
      );
    }

    const actions = createEl('div', { className: 'cn-victory-modal__actions' }, [
      createEl('button', {
        type: 'button',
        className: 'cn-victory-modal__cta-primary',
        text: t('victory.cta_home'),
        on: { click: () => state.onHome() },
      }),
      createEl('button', {
        type: 'button',
        className: 'cn-victory-modal__cta-secondary',
        text: t('victory.cta_next_lesson'),
        on: {
          click: () => {
            if (state.onNextLesson) state.onNextLesson();
            else state.onBonus();
          },
        },
      }),
    ]);

    cardChildren.push(actions);

    const dialog = createEl(
      'div',
      {
        className: 'cn-victory-modal__card',
        attrs: {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': titleId,
        },
      },
      cardChildren
    );

    root.appendChild(backdrop);
    root.appendChild(dialog);

    // Trigger smooth XP progress animation from xpBefore -> xpAfter
    if (typeof requestAnimationFrame === 'function') {
      xpAnimFrame = requestAnimationFrame(() => {
        xpAnimFrame = null;
        xpFill.style.width = `${pctAfter}%`;
      });
    } else {
      xpFill.style.width = `${pctAfter}%`;
    }
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.open !== undefined) state.open = Boolean(nextProps.open);
    if (nextProps.isFlawless !== undefined) state.isFlawless = Boolean(nextProps.isFlawless);
    if (nextProps.accuracyPct !== undefined) {
      state.accuracyPct = Math.min(100, Math.max(0, Math.round(Number(nextProps.accuracyPct) || 0)));
    }
    if (nextProps.nutsEarned !== undefined) {
      state.nutsEarned = Math.max(0, Math.trunc(Number(nextProps.nutsEarned) || 0));
    }
    if (nextProps.streak !== undefined) {
      state.streak = Math.max(0, Math.trunc(Number(nextProps.streak) || 0));
    }
    if (nextProps.xpBefore !== undefined) {
      state.xpBefore = Math.max(0, Math.trunc(Number(nextProps.xpBefore) || 0));
    }
    if (nextProps.xpAfter !== undefined) {
      state.xpAfter = Math.max(0, Math.trunc(Number(nextProps.xpAfter) || 0));
    }
    if (nextProps.xpStageMin !== undefined) {
      state.xpStageMin = Math.max(0, Math.trunc(Number(nextProps.xpStageMin) || 0));
    }
    if (nextProps.xpNextStage !== undefined) {
      state.xpNextStage = Math.max(1, Math.trunc(Number(nextProps.xpNextStage) || 1));
    }
    if (nextProps.stageBefore !== undefined) state.stageBefore = normalizeStageId(nextProps.stageBefore);
    if (nextProps.stageAfter !== undefined) state.stageAfter = normalizeStageId(nextProps.stageAfter);
    if (nextProps.claimableQuest !== undefined) {
      state.claimableQuest = nextProps.claimableQuest ? { ...nextProps.claimableQuest } : null;
    }
    if (typeof nextProps.assetBasePath === 'string') state.assetBasePath = nextProps.assetBasePath;
    if (nextProps.assets && typeof nextProps.assets === 'object') state.assets = nextProps.assets;
    if (typeof nextProps.onHome === 'function') state.onHome = nextProps.onHome;
    if (typeof nextProps.onBonus === 'function') state.onBonus = nextProps.onBonus;
    if (nextProps.onNextLesson !== undefined) {
      state.onNextLesson = typeof nextProps.onNextLesson === 'function' ? nextProps.onNextLesson : null;
    }
    if (typeof nextProps.onClaimQuest === 'function') state.onClaimQuest = nextProps.onClaimQuest;
    if (nextProps.onClose !== undefined) {
      state.onClose = typeof nextProps.onClose === 'function' ? nextProps.onClose : null;
    }
    render();
  }

  function destroy() {
    cancelXpAnimation();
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

export const SessionCompleteModal = createSessionCompleteModal;
export default createSessionCompleteModal;
