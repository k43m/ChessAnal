import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

const SIDE_GLYPHS = Object.freeze({ white: '♔', black: '♚' });

const NODE_TYPE_META = Object.freeze({
  learn: Object.freeze({ icon: '📖', labelKey: 'openings.course.node_learn' }),
  drill: Object.freeze({ icon: '🏋️', labelKey: 'openings.course.node_drill' }),
  quiz: Object.freeze({ icon: '🎓', labelKey: 'openings.course.node_quiz' }),
});

function noop() {}

function fnOr(value, fallback = noop) {
  return typeof value === 'function' ? value : fallback;
}

function toCompletedSet(completedNodeIds) {
  if (completedNodeIds instanceof Set) return new Set(completedNodeIds);
  if (Array.isArray(completedNodeIds)) return new Set(completedNodeIds);
  return new Set();
}

function getStudyKey(study, index) {
  return study && study.id !== undefined && study.id !== null ? String(study.id) : `study_${index}`;
}

function getChapters(course) {
  return course && Array.isArray(course.chapters) ? course.chapters : [];
}

/**
 * Evaluate sequential unlock state, completion state, and the single active
 * "YOU ARE HERE" node across a chapter's studies.
 */
function evaluateChapterNodes(chapter, completedSet, unlockAll) {
  const studies = chapter && Array.isArray(chapter.studies) ? chapter.studies : [];
  let prevCompleted = true;
  let currentAssigned = false;
  let currentStudyKey = null;

  const evaluatedStudies = studies.map((study, studyIndex) => {
    const studyKey = getStudyKey(study, studyIndex);
    const rawNodes = Array.isArray(study.nodes) ? study.nodes : [];
    const nodes = rawNodes.map((node, nodeIndex) => {
      const nodeId = node && node.id ? String(node.id) : `${studyKey}_node_${nodeIndex}`;
      const isCompleted = completedSet.has(nodeId);
      const isUnlocked = Boolean(unlockAll) || prevCompleted || isCompleted;
      let isCurrent = false;

      if (isUnlocked && !isCompleted && !currentAssigned) {
        isCurrent = true;
        currentAssigned = true;
        currentStudyKey = studyKey;
      }

      prevCompleted = isCompleted;

      return {
        node,
        nodeId,
        type: NODE_TYPE_META[node?.type] ? node.type : 'learn',
        isCompleted,
        isUnlocked,
        isCurrent,
        hasChest: Boolean(node?.hasChest),
      };
    });

    const isStudyCompleted = nodes.length > 0 && nodes.every((item) => item.isCompleted);
    return {
      study,
      studyKey,
      studyIndex,
      nodes,
      isStudyCompleted,
    };
  });

  return {
    evaluatedStudies,
    currentStudyKey,
  };
}

/**
 * Compute overall node completion counts across the entire course.
 */
function computeCourseProgress(course, completedSet) {
  const chapters = getChapters(course);
  let total = 0;
  let done = 0;

  for (const chapter of chapters) {
    const studies = Array.isArray(chapter?.studies) ? chapter.studies : [];
    for (const study of studies) {
      const nodes = Array.isArray(study?.nodes) ? study.nodes : [];
      for (const node of nodes) {
        total += 1;
        if (node && completedSet.has(String(node.id))) {
          done += 1;
        }
      }
    }
  }

  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}

/**
 * Create the Chessly-lite OpeningCourseView component (V1.3 Sprint 6, CN-024).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {object} [options.opening]
 * @param {object} [options.course]
 * @param {string[] | Set<string>} [options.completedNodeIds=[]]
 * @param {boolean} [options.unlockAll=false]
 * @param {() => void} [options.onBack]
 * @param {(payload: { openingId: string, lineId: string, mode: string, nodeId: string, hasChest: boolean }) => void} [options.onSelectNode]
 */
export function createOpeningCourseView(options = {}) {
  const state = {
    t: fnOr(options.t, defaultT),
    opening: options.opening ?? null,
    course: options.course ?? null,
    completedSet: toCompletedSet(options.completedNodeIds),
    unlockAll: Boolean(options.unlockAll),
    onBack: fnOr(options.onBack),
    onSelectNode: fnOr(options.onSelectNode),
    activeChapterIndex: 0,
    expandedStudies: new Set(),
    hasManualToggle: false,
  };

  const root = createEl('section', { className: 'cn-course' });

  function clampChapterIndex() {
    const chapters = getChapters(state.course);
    if (chapters.length === 0) {
      state.activeChapterIndex = 0;
      return;
    }
    if (state.activeChapterIndex < 0) state.activeChapterIndex = 0;
    if (state.activeChapterIndex >= chapters.length) state.activeChapterIndex = chapters.length - 1;
  }

  function syncDefaultExpandedStudy(evaluatedStudies, currentStudyKey) {
    if (state.hasManualToggle) return;
    state.expandedStudies.clear();
    if (currentStudyKey) {
      state.expandedStudies.add(currentStudyKey);
    } else if (evaluatedStudies.length > 0) {
      state.expandedStudies.add(evaluatedStudies[0].studyKey);
    }
  }

  function toggleStudy(studyKey) {
    state.hasManualToggle = true;
    if (state.expandedStudies.has(studyKey)) {
      state.expandedStudies.delete(studyKey);
    } else {
      state.expandedStudies.add(studyKey);
    }
    render();
  }

  function changeChapter(delta) {
    const chapters = getChapters(state.course);
    if (chapters.length <= 1) return;
    const nextIndex = Math.max(0, Math.min(chapters.length - 1, state.activeChapterIndex + delta));
    if (nextIndex === state.activeChapterIndex) return;
    state.activeChapterIndex = nextIndex;
    state.hasManualToggle = false;
    render();
  }

  function buildTopBar(t) {
    const opening = state.opening ?? {};
    const side = opening.side === 'black' ? 'black' : 'white';
    const progress = computeCourseProgress(state.course, state.completedSet);
    const fullyComplete = progress.total > 0 && progress.done >= progress.total;

    const backBtn = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-course__back-btn',
        on: { click: () => state.onBack() },
      },
      [
        createEl('span', {
          className: 'cn-course__back-arrow',
          attrs: { 'aria-hidden': 'true' },
          text: '←',
        }),
        createEl('span', { text: t('openings.course.back') }),
      ]
    );

    const metaPills = [
      createEl('span', { className: `cn-course__side-pill is-${side}` }, [
        createEl('span', {
          className: 'cn-course__side-glyph',
          attrs: { 'aria-hidden': 'true' },
          text: SIDE_GLYPHS[side],
        }),
        createEl('span', { text: t(`openings.side.${side}`) }),
      ]),
    ];

    const ecoParts = [opening.eco, opening.eloRange].filter(
      (part) => typeof part === 'string' && part.length > 0
    );
    if (ecoParts.length > 0) {
      metaPills.push(
        createEl('span', { className: 'cn-course__eco-badge', text: ecoParts.join(' · ') })
      );
    }

    const progressValueText = `${progress.done}/${progress.total}`;
    const progressBar = createEl('div', { className: 'cn-course__progress-row' }, [
      createEl(
        'div',
        {
          className: 'cn-course__progress-track',
          attrs: {
            role: 'progressbar',
            'aria-valuemin': '0',
            'aria-valuemax': String(progress.total),
            'aria-valuenow': String(progress.done),
            'aria-valuetext': progressValueText,
          },
        },
        [
          createEl('span', {
            className: `cn-course__progress-fill${fullyComplete ? ' is-complete' : ''}`,
            style: { width: `${progress.percent}%` },
          }),
        ]
      ),
      createEl('span', { className: 'cn-course__progress-count', text: progressValueText }),
    ]);

    return createEl('header', { className: 'cn-course__topbar' }, [
      createEl('div', { className: 'cn-course__topbar-row' }, [
        backBtn,
        createEl('div', { className: 'cn-course__meta' }, metaPills),
      ]),
      createEl('h1', {
        className: 'cn-course__title',
        text: opening.titleKey ? t(opening.titleKey) : '',
      }),
      progressBar,
    ]);
  }

  function buildChapterHeader(chapter, chapterCount, t) {
    const chapterNum = chapter.number ?? state.activeChapterIndex + 1;
    const isSingle = chapterCount <= 1;
    const prevDisabled = isSingle || state.activeChapterIndex <= 0;
    const nextDisabled = isSingle || state.activeChapterIndex >= chapterCount - 1;

    const prevBtn = createEl('button', {
      type: 'button',
      className: 'cn-course__chapter-nav',
      disabled: prevDisabled,
      attrs: { 'aria-label': '<' },
      text: '<',
      on: { click: () => changeChapter(-1) },
    });

    const nextBtn = createEl('button', {
      type: 'button',
      className: 'cn-course__chapter-nav',
      disabled: nextDisabled,
      attrs: { 'aria-label': '>' },
      text: '>',
      on: { click: () => changeChapter(1) },
    });

    const center = createEl('div', { className: 'cn-course__chapter-info' }, [
      createEl('span', {
        className: 'cn-course__chapter-eyebrow',
        text: t('openings.course.chapter_label', { number: chapterNum }),
      }),
      createEl('h2', {
        className: 'cn-course__chapter-title',
        text: chapter.titleKey ? t(chapter.titleKey) : '',
      }),
    ]);

    return createEl('div', { className: 'cn-course__chapter-card' }, [prevBtn, center, nextBtn]);
  }

  function buildDiamondNode(item, nodeIndex, totalNodes, t) {
    const { node, nodeId, type, isCompleted, isUnlocked, isCurrent, hasChest } = item;
    const meta = NODE_TYPE_META[type];
    const stepTitle = t(meta.labelKey);
    const lockedHint = t('openings.course.node_locked');
    const iconText = isUnlocked ? meta.icon : '🔒';

    const stateClass = isCompleted
      ? 'is-completed'
      : isCurrent
        ? 'is-current'
        : isUnlocked
          ? 'is-unlocked'
          : 'is-locked';

    const railChildren = [
      createEl('span', { className: 'cn-course__diamond-shell' }, [
        createEl('span', {
          className: 'cn-course__diamond-icon',
          attrs: { 'aria-hidden': 'true' },
          text: iconText,
        }),
      ]),
    ];

    if (isCompleted) {
      railChildren.push(
        createEl('span', {
          className: 'cn-course__node-check',
          attrs: { 'aria-hidden': 'true' },
          text: '✓',
        })
      );
    }

    const railCell = createEl('span', { className: 'cn-course__rail-cell' }, railChildren);

    const badges = [];
    if (isCurrent) {
      badges.push(
        createEl('span', {
          className: 'cn-course__here-pill',
          text: t('openings.course.you_are_here'),
        })
      );
    }
    if (hasChest) {
      badges.push(
        createEl('span', {
          className: `cn-course__chest-pill${isCompleted ? ' is-claimed' : ''}${
            !isUnlocked ? ' is-locked' : ''
          }`,
          text: `🎁 ${t('openings.course.chest_bonus')}`,
        })
      );
    }

    const infoChildren = [];
    if (badges.length > 0) {
      infoChildren.push(createEl('span', { className: 'cn-course__step-badges' }, badges));
    }
    infoChildren.push(
      createEl('span', {
        className: `cn-course__node-caption ${stateClass}`,
        text: stepTitle,
      })
    );
    if (!isUnlocked) {
      infoChildren.push(
        createEl('span', {
          className: 'cn-course__step-sub',
          text: lockedHint,
        })
      );
    }

    const infoCell = createEl('span', { className: 'cn-course__step-info' }, infoChildren);
    const trailingCue = createEl('span', {
      className: `cn-course__step-cue ${stateClass}`,
      attrs: { 'aria-hidden': 'true' },
      text: isCompleted ? '✓' : isUnlocked ? '→' : '🔒',
    });

    const stepBtn = createEl(
      'button',
      {
        type: 'button',
        className: `cn-course__step-row cn-course__diamond-btn ${stateClass}`,
        dataset: {
          nodeId,
          mode: type,
          lineId: node?.lineId ?? '',
        },
        attrs: {
          'aria-label': isUnlocked ? stepTitle : `${stepTitle} — ${lockedHint}`,
          'aria-disabled': isUnlocked ? null : 'true',
          title: isUnlocked ? stepTitle : lockedHint,
        },
        on: {
          click: () => {
            if (!isUnlocked) return;
            state.onSelectNode({
              openingId: state.opening?.id ?? '',
              lineId: node?.lineId ?? '',
              mode: type,
              nodeId,
              hasChest,
            });
          },
        },
      },
      [railCell, infoCell, trailingCue]
    );

    const rowClasses = ['cn-course__path-step', stateClass];
    if (nodeIndex < totalNodes - 1) rowClasses.push('has-connector');

    return createEl('li', { className: rowClasses.join(' ') }, [stepBtn]);
  }

  function buildStudyAccordion(entry, t) {
    const { study, studyKey, studyIndex, nodes, isStudyCompleted } = entry;
    const isExpanded = state.expandedStudies.has(studyKey);
    const studyNum = study.number ?? studyIndex + 1;
    const panelId = `cn-course-study-panel-${studyKey}`;

    const headerLeft = [
      createEl('span', {
        className: 'cn-course__study-badge',
        text: t('openings.course.study_badge', { number: studyNum }),
      }),
      createEl('span', {
        className: 'cn-course__study-name',
        text: study.nameKey ? t(study.nameKey) : '',
      }),
    ];

    const headerRight = [];
    if (isStudyCompleted) {
      headerRight.push(
        createEl('span', {
          className: 'cn-course__study-check',
          attrs: { 'aria-hidden': 'true' },
          text: '✓',
        })
      );
    }
    headerRight.push(
      createEl('span', {
        className: `cn-course__study-chevron${isExpanded ? ' is-open' : ''}`,
        attrs: { 'aria-hidden': 'true' },
        text: '▾',
      })
    );

    const headerBtn = createEl(
      'button',
      {
        type: 'button',
        className: 'cn-course__study-trigger',
        attrs: {
          'aria-expanded': String(isExpanded),
          'aria-controls': panelId,
        },
        on: { click: () => toggleStudy(studyKey) },
      },
      [
        createEl('span', { className: 'cn-course__study-heading' }, headerLeft),
        createEl('span', { className: 'cn-course__study-trailing' }, headerRight),
      ]
    );

    const children = [headerBtn];

    if (isExpanded) {
      const nodeItems = nodes.map((item, idx) => buildDiamondNode(item, idx, nodes.length, t));
      const panel = createEl(
        'div',
        {
          id: panelId,
          className: 'cn-course__study-panel',
        },
        [createEl('ol', { className: 'cn-course__path' }, nodeItems)]
      );
      children.push(panel);
    }

    return createEl(
      'article',
      {
        className: `cn-course__study${isExpanded ? ' is-expanded' : ''}${
          isStudyCompleted ? ' is-complete' : ''
        }`,
        dataset: { studyId: studyKey },
      },
      children
    );
  }

  function render() {
    const t = state.t;
    clampChapterIndex();
    root.replaceChildren();

    const chapters = getChapters(state.course);
    const activeChapter = chapters[state.activeChapterIndex] ?? null;
    const shellChildren = [buildTopBar(t)];

    if (activeChapter) {
      shellChildren.push(buildChapterHeader(activeChapter, chapters.length, t));

      const { evaluatedStudies, currentStudyKey } = evaluateChapterNodes(
        activeChapter,
        state.completedSet,
        state.unlockAll
      );
      syncDefaultExpandedStudy(evaluatedStudies, currentStudyKey);

      const studyCards = evaluatedStudies.map((entry) => buildStudyAccordion(entry, t));
      shellChildren.push(createEl('div', { className: 'cn-course__studies' }, studyCards));
    }

    root.appendChild(createEl('div', { className: 'cn-course__shell' }, shellChildren));
  }

  function update(nextProps = {}) {
    const prevOpeningId = state.opening?.id;

    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.opening !== undefined) state.opening = nextProps.opening;
    if (nextProps.course !== undefined) state.course = nextProps.course;
    if (nextProps.completedNodeIds !== undefined) {
      state.completedSet = toCompletedSet(nextProps.completedNodeIds);
    }
    if (nextProps.unlockAll !== undefined) state.unlockAll = Boolean(nextProps.unlockAll);
    if (typeof nextProps.onBack === 'function') state.onBack = nextProps.onBack;
    if (typeof nextProps.onSelectNode === 'function') state.onSelectNode = nextProps.onSelectNode;

    if (state.opening?.id !== prevOpeningId) {
      state.activeChapterIndex = 0;
      state.hasManualToggle = false;
    }

    render();
  }

  function destroy() {
    state.expandedStudies.clear();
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

export const OpeningCourseView = createOpeningCourseView;
export default createOpeningCourseView;
