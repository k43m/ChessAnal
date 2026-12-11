import {
  createEl,
  defaultT,
  mountIfContainer,
  resolveAsset,
} from './domUtils.js';

export const ONBOARDING_TOTAL_STEPS = 4;

export const SKILL_BAND_OPTIONS = Object.freeze([
  Object.freeze({ id: 'brand_new', icon: '🌰', defaultElo: 600, stageAsset: 'stage_1_acorn.png' }),
  Object.freeze({ id: 'under_800', icon: '🌱', defaultElo: 800, stageAsset: 'stage_2_sprout.png' }),
  Object.freeze({ id: '800_to_1100', icon: '🌿', defaultElo: 1000, stageAsset: 'stage_3_sapling.png' }),
  Object.freeze({ id: '1100_to_1400', icon: '🌳', defaultElo: 1250, stageAsset: 'stage_4_oak.png' }),
]);

export const DAILY_GOAL_OPTIONS = Object.freeze([
  Object.freeze({ id: 'casual', icon: '☕', minutes: 3, exercises: 3 }),
  Object.freeze({ id: 'regular', icon: '🌰', minutes: 5, exercises: 5, recommended: true }),
  Object.freeze({ id: 'serious', icon: '⚡', minutes: 10, exercises: 8 }),
]);

const PROMISE_PILLARS = Object.freeze([
  Object.freeze({ id: 'no_blunders', accent: 'coral', icon: '🛡️' }),
  Object.freeze({ id: 'bite_sized', accent: 'forest', icon: '⚡' }),
  Object.freeze({ id: 'grow_mighty', accent: 'gold', icon: '🌳' }),
]);

/**
 * Create the 4-step ChessNuts first-run Onboarding Flow component (Spec 01).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {'en' | 'fr'} [options.locale='en']
 * @param {number} [options.initialStep=1]
 * @param {string | null} [options.initialSkillBand=null]
 * @param {'casual' | 'regular' | 'serious'} [options.initialDailyGoalId='regular']
 * @param {string} [options.assetBasePath='./']
 * @param {Record<string, string>} [options.assets]
 * @param {(result: { skillBand: string, dailyGoalId: string }) => void} [options.onComplete]
 * @param {() => void} [options.onSkip]
 * @param {(locale: 'en' | 'fr') => void} [options.onLocaleChange]
 */
export function createOnboardingFlow(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    locale: options.locale === 'fr' ? 'fr' : 'en',
    step: clampStep(options.initialStep ?? 1),
    skillBand: options.initialSkillBand ?? null,
    dailyGoalId: options.initialDailyGoalId ?? 'regular',
    assetBasePath: options.assetBasePath ?? './',
    assets: options.assets ?? {},
    onComplete: typeof options.onComplete === 'function' ? options.onComplete : () => {},
    onSkip: typeof options.onSkip === 'function' ? options.onSkip : () => {},
    onLocaleChange: typeof options.onLocaleChange === 'function' ? options.onLocaleChange : () => {},
    lastAnimatedSelection: null,
  };

  const root = createEl('section', {
    className: 'cn-onboarding',
    dataset: { step: String(state.step) },
    attrs: { 'aria-live': 'off' },
  });

  function clampStep(step) {
    const num = Number(step);
    if (!Number.isFinite(num)) return 1;
    return Math.min(ONBOARDING_TOTAL_STEPS, Math.max(1, Math.trunc(num)));
  }

  function assetUrl(filename) {
    return resolveAsset(filename, state.assetBasePath, state.assets);
  }

  function goToStep(nextStep) {
    state.step = clampStep(nextStep);
    state.lastAnimatedSelection = null;
    render();
  }

  function handleLocaleToggle(nextLocale) {
    if (nextLocale !== 'en' && nextLocale !== 'fr') return;
    if (nextLocale === state.locale) return;
    state.locale = nextLocale;
    state.onLocaleChange(nextLocale);
    render();
  }

  function buildTopBar() {
    const t = state.t;

    const leftSlot =
      state.step > 1
        ? createEl('button', {
            type: 'button',
            className: 'cn-onboarding__back-btn',
            attrs: { 'aria-label': t('onboarding.common.back') },
            on: { click: () => goToStep(state.step - 1) },
          }, [
            createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '←' }),
            createEl('span', { className: 'cn-onboarding__back-label', text: t('onboarding.common.back') }),
          ])
        : createEl('div', { className: 'cn-onboarding__brand-mini' }, [
            createEl('img', {
              className: 'cn-onboarding__brand-logo',
              src: assetUrl('logo.png'),
              alt: t('app.name'),
              attrs: { width: '28', height: '28', decoding: 'async' },
            }),
            createEl('span', { className: 'cn-onboarding__brand-name', text: t('app.name') }),
          ]);

    const langPill = createEl(
      'div',
      {
        className: 'cn-onboarding__lang-pill',
        attrs: { role: 'group', 'aria-label': t('settings.language.label') },
      },
      ['en', 'fr'].map((code) =>
        createEl('button', {
          type: 'button',
          className: `cn-onboarding__lang-btn${state.locale === code ? ' is-active' : ''}`,
          text: code.toUpperCase(),
          attrs: { 'aria-pressed': String(state.locale === code) },
          on: { click: () => handleLocaleToggle(code) },
        })
      )
    );

    const skipBtn = createEl('button', {
      type: 'button',
      className: 'cn-onboarding__skip-btn',
      text: t('onboarding.common.skip'),
      on: { click: () => state.onSkip() },
    });

    const rightControls = createEl('div', { className: 'cn-onboarding__top-actions' }, [
      langPill,
      skipBtn,
    ]);

    const headerRow = createEl('div', { className: 'cn-onboarding__topbar-row' }, [
      leftSlot,
      rightControls,
    ]);

    const progressLabel = createEl('div', {
      className: 'cn-onboarding__step-text',
      text: t('onboarding.common.step_progress', {
        current: state.step,
        total: ONBOARDING_TOTAL_STEPS,
      }),
    });

    const segments = [];
    for (let i = 1; i <= ONBOARDING_TOTAL_STEPS; i += 1) {
      let segmentClass = 'cn-onboarding__progress-seg';
      if (i < state.step) segmentClass += ' is-done';
      else if (i === state.step) segmentClass += ' is-current';
      segments.push(createEl('span', { className: segmentClass }));
    }

    const progressTrack = createEl(
      'div',
      {
        className: 'cn-onboarding__progress-track',
        attrs: {
          role: 'progressbar',
          'aria-valuemin': '1',
          'aria-valuemax': String(ONBOARDING_TOTAL_STEPS),
          'aria-valuenow': String(state.step),
          'aria-label': t('onboarding.common.step_progress', {
            current: state.step,
            total: ONBOARDING_TOTAL_STEPS,
          }),
        },
      },
      segments
    );

    return createEl('header', { className: 'cn-onboarding__topbar' }, [
      headerRow,
      createEl('div', { className: 'cn-onboarding__progress-wrap' }, [
        progressLabel,
        progressTrack,
      ]),
    ]);
  }

  function buildStepOneWelcome() {
    const t = state.t;

    const medallion = createEl('div', { className: 'cn-onboarding__medallion' }, [
      createEl('img', {
        className: 'cn-onboarding__medallion-img',
        src: assetUrl('logo.png'),
        alt: t('app.name'),
        attrs: { width: '96', height: '96', decoding: 'async' },
      }),
    ]);

    const heroHeader = createEl('div', { className: 'cn-onboarding__hero-header' }, [
      medallion,
      createEl('p', { className: 'cn-onboarding__eyebrow', text: t('onboarding.welcome.eyebrow') }),
      createEl('h1', { className: 'cn-onboarding__title', text: t('onboarding.welcome.title') }),
      createEl('p', { className: 'cn-onboarding__subtitle', text: t('onboarding.welcome.subtitle') }),
    ]);

    const coachGreeting = createEl('div', { className: 'cn-onboarding__coach-bubble' }, [
      createEl('div', { className: 'cn-onboarding__coach-avatar-ring' }, [
        createEl('img', {
          className: 'cn-onboarding__coach-avatar',
          src: assetUrl('coach_nutty.png'),
          alt: t('mascot.names.coach_squirrel'),
          attrs: { width: '52', height: '52', decoding: 'async' },
        }),
      ]),
      createEl('div', { className: 'cn-onboarding__speech' }, [
        createEl('p', {
          className: 'cn-onboarding__speech-text',
          text: t('onboarding.welcome.coach_greeting'),
        }),
      ]),
    ]);

    const squadHeader = createEl('div', { className: 'cn-onboarding__squad-head' }, [
      createEl('h2', {
        className: 'cn-onboarding__squad-title',
        text: t('onboarding.meet_the_team.title'),
      }),
      createEl('p', {
        className: 'cn-onboarding__squad-sub',
        text: t('onboarding.meet_the_team.subtitle'),
      }),
    ]);

    const coachCard = createEl('article', { className: 'cn-onboarding__mascot-card is-coach' }, [
      createEl('div', { className: 'cn-onboarding__mascot-top' }, [
        createEl('img', {
          className: 'cn-onboarding__mascot-img',
          src: assetUrl('coach_nutty.png'),
          alt: t('onboarding.meet_the_team.coach_name'),
          attrs: { width: '48', height: '48', decoding: 'async' },
        }),
        createEl('div', { className: 'cn-onboarding__mascot-meta' }, [
          createEl('strong', {
            className: 'cn-onboarding__mascot-name',
            text: t('onboarding.meet_the_team.coach_name'),
          }),
          createEl('span', {
            className: 'cn-onboarding__mascot-role',
            text: t('onboarding.meet_the_team.coach_role'),
          }),
        ]),
      ]),
      createEl('p', {
        className: 'cn-onboarding__mascot-bio',
        text: t('onboarding.meet_the_team.coach_bio'),
      }),
    ]);

    const rookieCard = createEl('article', { className: 'cn-onboarding__mascot-card is-rookie' }, [
      createEl('div', { className: 'cn-onboarding__mascot-top' }, [
        createEl('img', {
          className: 'cn-onboarding__mascot-img',
          src: assetUrl('stage_1_acorn.png'),
          alt: t('onboarding.meet_the_team.rookie_name'),
          attrs: { width: '48', height: '48', decoding: 'async' },
        }),
        createEl('div', { className: 'cn-onboarding__mascot-meta' }, [
          createEl('strong', {
            className: 'cn-onboarding__mascot-name',
            text: t('onboarding.meet_the_team.rookie_name'),
          }),
          createEl('span', {
            className: 'cn-onboarding__mascot-role',
            text: t('onboarding.meet_the_team.rookie_role'),
          }),
        ]),
      ]),
      createEl('p', {
        className: 'cn-onboarding__mascot-bio',
        text: t('onboarding.meet_the_team.rookie_bio'),
      }),
    ]);

    const squadSection = createEl('div', { className: 'cn-onboarding__squad' }, [
      squadHeader,
      createEl('div', { className: 'cn-onboarding__squad-grid' }, [coachCard, rookieCard]),
    ]);

    const cta = createEl('button', {
      type: 'button',
      className: 'cn-onboarding__cta',
      text: t('onboarding.welcome.cta_start'),
      on: { click: () => goToStep(2) },
    });

    return createEl('div', { className: 'cn-onboarding__body' }, [
      heroHeader,
      coachGreeting,
      squadSection,
      createEl('div', { className: 'cn-onboarding__footer' }, [cta]),
    ]);
  }

  function buildStepTwoSkillCheck() {
    const t = state.t;

    const head = createEl('div', { className: 'cn-onboarding__step-head' }, [
      createEl('h1', { className: 'cn-onboarding__title', text: t('onboarding.skill_check.title') }),
      createEl('p', { className: 'cn-onboarding__subtitle', text: t('onboarding.skill_check.subtitle') }),
    ]);

    const optionNodes = SKILL_BAND_OPTIONS.map((opt) => {
      const selected = state.skillBand === opt.id;
      const justSelected = selected && state.lastAnimatedSelection === `skill:${opt.id}`;
      let cls = 'cn-onboarding__option-card';
      if (selected) cls += ' is-selected';
      if (justSelected) cls += ' is-bouncing';

      return createEl(
        'button',
        {
          type: 'button',
          className: cls,
          dataset: { skillBand: opt.id },
          attrs: { role: 'radio', 'aria-checked': String(selected) },
          on: {
            click: () => {
              state.skillBand = opt.id;
              state.lastAnimatedSelection = `skill:${opt.id}`;
              render();
            },
          },
        },
        [
          createEl('span', { className: 'cn-onboarding__option-thumb' }, [
            createEl('img', {
              className: 'cn-onboarding__option-stage-img',
              src: assetUrl(opt.stageAsset),
              alt: '',
              attrs: { width: '40', height: '40', 'aria-hidden': 'true', decoding: 'async' },
            }),
          ]),
          createEl('span', { className: 'cn-onboarding__option-copy' }, [
            createEl('span', {
              className: 'cn-onboarding__option-label',
              text: t(`onboarding.skill_check.options.${opt.id}.label`),
            }),
            createEl('span', {
              className: 'cn-onboarding__option-desc',
              text: t(`onboarding.skill_check.options.${opt.id}.description`),
            }),
          ]),
          createEl('span', {
            className: 'cn-onboarding__option-check',
            attrs: { 'aria-hidden': 'true' },
            text: selected ? '✓' : '',
          }),
        ]
      );
    });

    const radioGroup = createEl(
      'div',
      {
        className: 'cn-onboarding__option-list',
        attrs: { role: 'radiogroup', 'aria-label': t('onboarding.skill_check.title') },
      },
      optionNodes
    );

    const cta = createEl('button', {
      type: 'button',
      className: 'cn-onboarding__cta',
      text: t('onboarding.skill_check.cta_next'),
      disabled: !state.skillBand,
      on: {
        click: () => {
          if (!state.skillBand) return;
          goToStep(3);
        },
      },
    });

    return createEl('div', { className: 'cn-onboarding__body' }, [
      head,
      radioGroup,
      createEl('div', { className: 'cn-onboarding__footer' }, [cta]),
    ]);
  }

  function buildStepThreeGoalSetup() {
    const t = state.t;

    const head = createEl('div', { className: 'cn-onboarding__step-head' }, [
      createEl('h1', { className: 'cn-onboarding__title', text: t('onboarding.goal_setup.title') }),
      createEl('p', { className: 'cn-onboarding__subtitle', text: t('onboarding.goal_setup.subtitle') }),
    ]);

    const coachPrompt = createEl('div', { className: 'cn-onboarding__coach-bubble is-compact' }, [
      createEl('div', { className: 'cn-onboarding__coach-avatar-ring' }, [
        createEl('img', {
          className: 'cn-onboarding__coach-avatar',
          src: assetUrl('coach_nutty.png'),
          alt: t('mascot.names.coach_squirrel'),
          attrs: { width: '48', height: '48', decoding: 'async' },
        }),
      ]),
      createEl('div', { className: 'cn-onboarding__speech' }, [
        createEl('p', {
          className: 'cn-onboarding__speech-text',
          text: t('onboarding.goal_setup.coach_prompt'),
        }),
      ]),
    ]);

    const optionNodes = DAILY_GOAL_OPTIONS.map((opt) => {
      const selected = state.dailyGoalId === opt.id;
      const justSelected = selected && state.lastAnimatedSelection === `goal:${opt.id}`;
      let cls = 'cn-onboarding__option-card is-goal';
      if (selected) cls += ' is-selected';
      if (justSelected) cls += ' is-bouncing';

      return createEl(
        'button',
        {
          type: 'button',
          className: cls,
          dataset: { dailyGoalId: opt.id },
          attrs: { role: 'radio', 'aria-checked': String(selected) },
          on: {
            click: () => {
              state.dailyGoalId = opt.id;
              state.lastAnimatedSelection = `goal:${opt.id}`;
              render();
            },
          },
        },
        [
          createEl('span', {
            className: 'cn-onboarding__goal-icon',
            attrs: { 'aria-hidden': 'true' },
            text: opt.icon,
          }),
          createEl('span', { className: 'cn-onboarding__option-copy' }, [
            createEl('span', { className: 'cn-onboarding__goal-headline' }, [
              createEl('span', {
                className: 'cn-onboarding__option-label',
                text: t(`onboarding.goal_setup.daily_options.${opt.id}.label`),
              }),
              createEl('span', {
                className: 'cn-onboarding__goal-duration',
                text: t(`onboarding.goal_setup.daily_options.${opt.id}.duration`),
              }),
            ]),
            createEl('span', {
              className: 'cn-onboarding__option-desc',
              text: t(`onboarding.goal_setup.daily_options.${opt.id}.description`),
            }),
          ]),
          createEl('span', {
            className: 'cn-onboarding__option-check',
            attrs: { 'aria-hidden': 'true' },
            text: selected ? '✓' : '',
          }),
        ]
      );
    });

    const radioGroup = createEl(
      'div',
      {
        className: 'cn-onboarding__option-list',
        attrs: { role: 'radiogroup', 'aria-label': t('onboarding.goal_setup.title') },
      },
      optionNodes
    );

    const cta = createEl('button', {
      type: 'button',
      className: 'cn-onboarding__cta',
      text: t('onboarding.goal_setup.cta_next'),
      on: { click: () => goToStep(4) },
    });

    return createEl('div', { className: 'cn-onboarding__body' }, [
      head,
      coachPrompt,
      radioGroup,
      createEl('div', { className: 'cn-onboarding__footer' }, [cta]),
    ]);
  }

  function buildStepFourCorePromise() {
    const t = state.t;

    const head = createEl('div', { className: 'cn-onboarding__step-head' }, [
      createEl('h1', { className: 'cn-onboarding__title', text: t('onboarding.core_promise.title') }),
      createEl('p', { className: 'cn-onboarding__subtitle', text: t('onboarding.core_promise.subtitle') }),
    ]);

    const pillarList = createEl(
      'div',
      { className: 'cn-onboarding__pillars' },
      PROMISE_PILLARS.map((pillar) =>
        createEl(
          'article',
          {
            className: `cn-onboarding__pillar-card is-accent-${pillar.accent}`,
            dataset: { pillar: pillar.id },
          },
          [
            createEl('div', {
              className: 'cn-onboarding__pillar-icon',
              attrs: { 'aria-hidden': 'true' },
              text: pillar.icon,
            }),
            createEl('div', { className: 'cn-onboarding__pillar-copy' }, [
              createEl('h2', {
                className: 'cn-onboarding__pillar-title',
                text: t(`onboarding.core_promise.pillars.${pillar.id}.title`),
              }),
              createEl('p', {
                className: 'cn-onboarding__pillar-desc',
                text: t(`onboarding.core_promise.pillars.${pillar.id}.description`),
              }),
            ]),
          ]
        )
      )
    );

    const cta = createEl('button', {
      type: 'button',
      className: 'cn-onboarding__cta is-launch',
      text: t('onboarding.core_promise.cta_start_first_drill'),
      on: {
        click: () => {
          state.onComplete({
            skillBand: state.skillBand ?? 'under_800',
            dailyGoalId: state.dailyGoalId ?? 'regular',
          });
        },
      },
    });

    return createEl('div', { className: 'cn-onboarding__body' }, [
      head,
      pillarList,
      createEl('div', { className: 'cn-onboarding__footer' }, [cta]),
    ]);
  }

  function render() {
    root.dataset.step = String(state.step);
    root.replaceChildren();

    const shell = createEl('div', { className: 'cn-onboarding__shell' }, [buildTopBar()]);

    let stepBody;
    if (state.step === 1) stepBody = buildStepOneWelcome();
    else if (state.step === 2) stepBody = buildStepTwoSkillCheck();
    else if (state.step === 3) stepBody = buildStepThreeGoalSetup();
    else stepBody = buildStepFourCorePromise();

    shell.appendChild(stepBody);
    root.appendChild(shell);
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.locale === 'en' || nextProps.locale === 'fr') state.locale = nextProps.locale;
    if (nextProps.step !== undefined) state.step = clampStep(nextProps.step);
    if (nextProps.skillBand !== undefined) state.skillBand = nextProps.skillBand;
    if (nextProps.dailyGoalId !== undefined) state.dailyGoalId = nextProps.dailyGoalId;
    if (typeof nextProps.assetBasePath === 'string') state.assetBasePath = nextProps.assetBasePath;
    if (nextProps.assets && typeof nextProps.assets === 'object') state.assets = nextProps.assets;
    if (typeof nextProps.onComplete === 'function') state.onComplete = nextProps.onComplete;
    if (typeof nextProps.onSkip === 'function') state.onSkip = nextProps.onSkip;
    if (typeof nextProps.onLocaleChange === 'function') state.onLocaleChange = nextProps.onLocaleChange;
    render();
  }

  function getState() {
    return Object.freeze({
      step: state.step,
      locale: state.locale,
      skillBand: state.skillBand,
      dailyGoalId: state.dailyGoalId,
    });
  }

  function destroy() {
    root.remove();
  }

  render();
  mountIfContainer(root, options.container);

  return {
    element: root,
    update,
    goToStep,
    getState,
    destroy,
  };
}

export const OnboardingFlow = createOnboardingFlow;
export default createOnboardingFlow;
