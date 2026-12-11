import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

const STEP_TYPE_KEYS = Object.freeze({
  reflex: 'session.step_types.reflex',
  cct: 'session.step_types.cct',
  opening: 'session.step_types.opening',
  revenge: 'session.step_types.revenge',
  endgame: 'session.step_types.endgame',
});

const STEP_TYPE_ICONS = Object.freeze({
  reflex: '⚡',
  cct: '🔍',
  opening: '📖',
  revenge: '🔁',
  endgame: '♟️',
});

/**
 * Create the Duolingo-style SessionProgressBar HUD with integrated Blunder Reflex timer
 * and quit confirmation guard (Spec 03).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {number} [options.currentStep=0]
 * @param {number} [options.totalSteps=4]
 * @param {number} [options.progressPct] Optional explicit 0..100 override
 * @param {'reflex' | 'cct' | 'opening' | 'revenge' | 'endgame' | null} [options.stepType='cct']
 * @param {number} [options.combo=0]
 * @param {boolean} [options.needsQuitConfirm=false]
 * @param {{ active?: boolean, remainingMs?: number, totalMs?: number } | null} [options.reflexTimer=null]
 * @param {() => void} [options.onQuit]
 * @param {() => void} [options.onCancelQuit]
 */
export function createSessionProgressBar(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    currentStep: Math.max(0, Math.trunc(Number(options.currentStep ?? 0) || 0)),
    totalSteps: Math.max(1, Math.trunc(Number(options.totalSteps ?? 4) || 4)),
    progressPct:
      typeof options.progressPct === 'number' && Number.isFinite(options.progressPct)
        ? Math.min(100, Math.max(0, options.progressPct))
        : null,
    stepType: options.stepType ?? 'cct',
    combo: Math.max(0, Math.trunc(Number(options.combo ?? 0) || 0)),
    needsQuitConfirm: Boolean(options.needsQuitConfirm),
    reflexTimer: options.reflexTimer ? { ...options.reflexTimer } : null,
    onQuit: typeof options.onQuit === 'function' ? options.onQuit : () => {},
    onCancelQuit: typeof options.onCancelQuit === 'function' ? options.onCancelQuit : () => {},
    confirmOpen: false,
    prevCombo: 0,
  };

  const root = createEl('header', {
    className: 'cn-session-hud',
  });

  function computeProgressPct() {
    if (state.progressPct !== null) return Math.round(state.progressPct);
    return Math.min(100, Math.max(0, Math.round((state.currentStep / state.totalSteps) * 100)));
  }

  function handleQuitTrigger() {
    if (state.needsQuitConfirm) {
      state.confirmOpen = true;
      render();
      return;
    }
    state.onQuit();
  }

  function buildReflexBar() {
    if (!state.reflexTimer || !state.reflexTimer.active) return null;
    const totalMs = Math.max(100, Number(state.reflexTimer.totalMs ?? 5000) || 5000);
    const remainingMs = Math.min(totalMs, Math.max(0, Number(state.reflexTimer.remainingMs ?? totalMs) || 0));
    const ratio = remainingMs / totalMs;
    const pct = Math.round(ratio * 100);
    const secondsLabel = `${(remainingMs / 1000).toFixed(1)}s`;

    let urgency = 'safe';
    if (ratio < 0.35) urgency = 'urgent';
    else if (ratio < 0.65) urgency = 'warning';

    return createEl(
      'div',
      {
        className: `cn-session-hud__reflex is-${urgency}`,
        dataset: { urgency },
      },
      [
        createEl(
          'div',
          {
            className: 'cn-session-hud__reflex-track',
            attrs: {
              role: 'progressbar',
              'aria-valuemin': '0',
              'aria-valuemax': '100',
              'aria-valuenow': String(pct),
              'aria-label': state.t('reflex.title'),
            },
          },
          [
            createEl('div', {
              className: 'cn-session-hud__reflex-fill',
              style: { width: `${pct}%` },
            }),
          ]
        ),
        createEl('span', {
          className: 'cn-session-hud__reflex-time',
          text: secondsLabel,
        }),
      ]
    );
  }

  function buildQuitConfirm() {
    if (!state.confirmOpen) return null;
    const t = state.t;

    return createEl(
      'div',
      {
        className: 'cn-session-hud__confirm',
        attrs: {
          role: 'alertdialog',
          'aria-label': t('session.quit_confirm_title'),
        },
      },
      [
        createEl('div', { className: 'cn-session-hud__confirm-copy' }, [
          createEl('strong', {
            className: 'cn-session-hud__confirm-title',
            text: t('session.quit_confirm_title'),
          }),
          createEl('p', {
            className: 'cn-session-hud__confirm-body',
            text: t('session.quit_confirm_body'),
          }),
        ]),
        createEl('div', { className: 'cn-session-hud__confirm-actions' }, [
          createEl('button', {
            type: 'button',
            className: 'cn-session-hud__confirm-stay',
            text: t('board.continue'),
            on: {
              click: () => {
                state.confirmOpen = false;
                state.onCancelQuit();
                render();
              },
            },
          }),
          createEl('button', {
            type: 'button',
            className: 'cn-session-hud__confirm-leave',
            text: t('board.quit'),
            on: {
              click: () => {
                state.confirmOpen = false;
                render();
                state.onQuit();
              },
            },
          }),
        ]),
      ]
    );
  }

  function render() {
    const t = state.t;
    const pct = computeProgressPct();
    const stepKey = STEP_TYPE_KEYS[state.stepType];
    const stepIcon = STEP_TYPE_ICONS[state.stepType] ?? '⚡';
    const comboPulsing = state.combo >= 2 && state.combo > state.prevCombo;
    state.prevCombo = state.combo;

    root.replaceChildren();

    const quitBtn = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-session-hud__quit-btn',
        attrs: { 'aria-label': t('board.quit') },
        on: { click: handleQuitTrigger },
      },
      [createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '✕' })]
    );

    const progressBar = createEl(
      'div',
      {
        className: 'cn-session-hud__bar-track',
        attrs: {
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': String(pct),
          'aria-label': t('session.header_title'),
        },
      },
      [
        createEl('div', {
          className: 'cn-session-hud__bar-fill',
          style: { width: `${pct}%` },
        }),
      ]
    );

    const stepFraction = createEl('span', {
      className: 'cn-session-hud__step-count',
      text: `${Math.min(state.currentStep, state.totalSteps)}/${state.totalSteps}`,
    });

    const topRow = createEl('div', { className: 'cn-session-hud__top-row' }, [
      quitBtn,
      progressBar,
      stepFraction,
    ]);

    const metaChildren = [];
    if (stepKey) {
      metaChildren.push(
        createEl('span', { className: 'cn-session-hud__step-pill' }, [
          createEl('span', { attrs: { 'aria-hidden': 'true' }, text: stepIcon }),
          createEl('span', { text: t(stepKey) }),
        ])
      );
    }

    if (state.combo > 0) {
      metaChildren.push(
        createEl(
          'span',
          {
            className: `cn-session-hud__combo-pill${comboPulsing ? ' is-pulsing' : ''}`,
          },
          [
            createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🔥' }),
            createEl('span', { text: t('session.combo_badge', { count: state.combo }) }),
          ]
        )
      );
    }

    root.appendChild(topRow);
    if (metaChildren.length) {
      root.appendChild(createEl('div', { className: 'cn-session-hud__meta-row' }, metaChildren));
    }

    const reflexBar = buildReflexBar();
    if (reflexBar) root.appendChild(reflexBar);

    const confirmDialog = buildQuitConfirm();
    if (confirmDialog) root.appendChild(confirmDialog);
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.currentStep !== undefined) {
      state.currentStep = Math.max(0, Math.trunc(Number(nextProps.currentStep) || 0));
    }
    if (nextProps.totalSteps !== undefined) {
      state.totalSteps = Math.max(1, Math.trunc(Number(nextProps.totalSteps) || 1));
    }
    if (nextProps.progressPct !== undefined) {
      state.progressPct =
        typeof nextProps.progressPct === 'number' && Number.isFinite(nextProps.progressPct)
          ? Math.min(100, Math.max(0, nextProps.progressPct))
          : null;
    }
    if (nextProps.stepType !== undefined) state.stepType = nextProps.stepType;
    if (nextProps.combo !== undefined) {
      state.combo = Math.max(0, Math.trunc(Number(nextProps.combo) || 0));
    }
    if (nextProps.needsQuitConfirm !== undefined) {
      state.needsQuitConfirm = Boolean(nextProps.needsQuitConfirm);
    }
    if (nextProps.reflexTimer !== undefined) {
      state.reflexTimer = nextProps.reflexTimer ? { ...nextProps.reflexTimer } : null;
    }
    if (typeof nextProps.onQuit === 'function') state.onQuit = nextProps.onQuit;
    if (typeof nextProps.onCancelQuit === 'function') state.onCancelQuit = nextProps.onCancelQuit;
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

export const SessionProgressBar = createSessionProgressBar;
export default createSessionProgressBar;
