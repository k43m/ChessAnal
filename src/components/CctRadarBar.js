import { cctTokens } from '../theme/theme.js';
import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

export const CCT_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'checks',
    tokenKey: 'check',
    badge: 'C',
    hintKey: 'cct.guided_hint_check',
  }),
  Object.freeze({
    id: 'captures',
    tokenKey: 'capture',
    badge: 'C',
    hintKey: 'cct.guided_hint_capture',
  }),
  Object.freeze({
    id: 'threats',
    tokenKey: 'threat',
    badge: 'T',
    hintKey: 'cct.guided_hint_threat',
  }),
]);

/**
 * Create the interactive 3-chip C.C.T. (Checks, Captures, Threats) Radar Bar (Spec 03).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {{ checks?: boolean, captures?: boolean, threats?: boolean }} [options.scanned]
 * @param {{ checks?: number | null, captures?: number | null, threats?: number | null }} [options.counts]
 * @param {'checks' | 'captures' | 'threats' | null} [options.activeCategory=null]
 * @param {boolean} [options.showGuidedHint=false]
 * @param {boolean} [options.disabled=false]
 * @param {(category: 'checks' | 'captures' | 'threats') => void} [options.onToggleChip]
 */
export function createCctRadarBar(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    scanned: {
      checks: Boolean(options.scanned && options.scanned.checks),
      captures: Boolean(options.scanned && options.scanned.captures),
      threats: Boolean(options.scanned && options.scanned.threats),
    },
    counts: {
      checks: options.counts && options.counts.checks !== undefined ? options.counts.checks : null,
      captures: options.counts && options.counts.captures !== undefined ? options.counts.captures : null,
      threats: options.counts && options.counts.threats !== undefined ? options.counts.threats : null,
    },
    activeCategory: options.activeCategory ?? null,
    showGuidedHint: Boolean(options.showGuidedHint),
    disabled: Boolean(options.disabled),
    onToggleChip: typeof options.onToggleChip === 'function' ? options.onToggleChip : () => {},
  };

  const root = createEl('section', {
    className: 'cn-cct',
    attrs: { 'aria-label': state.t('cct.prompt') },
  });

  function isAllScanned() {
    return Boolean(state.scanned.checks && state.scanned.captures && state.scanned.threats);
  }

  function render() {
    const t = state.t;
    const allScanned = isAllScanned();
    root.setAttribute('aria-label', t('cct.prompt'));
    root.dataset.allScanned = String(allScanned);
    root.replaceChildren();

    const headerChildren = [
      createEl('span', { className: 'cn-cct__prompt', text: t('cct.prompt') }),
    ];

    if (allScanned) {
      headerChildren.push(
        createEl('span', {
          className: 'cn-cct__bonus-pill',
          text: t('cct.scan_bonus'),
        })
      );
    }

    const header = createEl('div', { className: 'cn-cct__header' }, headerChildren);

    const chipNodes = CCT_CATEGORIES.map((cat) => {
      const token = cctTokens[cat.tokenKey];
      const scanned = Boolean(state.scanned[cat.id]);
      const active = state.activeCategory === cat.id;
      const countVal = state.counts[cat.id];
      const hasCount = typeof countVal === 'number' && Number.isFinite(countVal);

      const chipClasses = ['cn-cct__chip', `is-${cat.tokenKey}`];
      if (scanned) chipClasses.push('is-scanned');
      if (active) chipClasses.push('is-active');

      const chipChildren = [
        createEl('span', {
          className: 'cn-cct__chip-key',
          attrs: { 'aria-hidden': 'true' },
          text: scanned ? '✓' : cat.badge,
        }),
        createEl('span', {
          className: 'cn-cct__chip-label',
          text: t(token.labelKey),
        }),
      ];

      if (hasCount) {
        chipChildren.push(
          createEl('span', {
            className: 'cn-cct__chip-count',
            text: String(Math.max(0, Math.trunc(countVal))),
          })
        );
      }

      return createEl(
        'button',
        {
          type: 'button',
          className: chipClasses.join(' '),
          dataset: { category: cat.id },
          style: {
            '--cn-chip-accent': token.accent,
            '--cn-chip-text': token.text,
            '--cn-chip-surface': token.surface,
            '--cn-chip-border': token.border,
          },
          attrs: {
            'aria-pressed': String(active || scanned),
          },
          disabled: state.disabled,
          on: {
            click: () => {
              if (state.disabled) return;
              state.onToggleChip(cat.id);
            },
          },
        },
        chipChildren
      );
    });

    const chipRow = createEl('div', { className: 'cn-cct__chips', attrs: { role: 'group' } }, chipNodes);
    root.appendChild(header);
    root.appendChild(chipRow);

    if (state.showGuidedHint && state.activeCategory) {
      const activeMeta = CCT_CATEGORIES.find((c) => c.id === state.activeCategory);
      if (activeMeta) {
        const token = cctTokens[activeMeta.tokenKey];
        root.appendChild(
          createEl('p', {
            className: `cn-cct__guided-hint is-${activeMeta.tokenKey}`,
            style: {
              '--cn-chip-accent': token.accent,
              '--cn-chip-surface': token.surface,
              '--cn-chip-border': token.border,
            },
            attrs: { 'aria-live': 'polite' },
            text: t(activeMeta.hintKey),
          })
        );
      }
    }
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.scanned && typeof nextProps.scanned === 'object') {
      state.scanned = {
        checks:
          nextProps.scanned.checks !== undefined
            ? Boolean(nextProps.scanned.checks)
            : state.scanned.checks,
        captures:
          nextProps.scanned.captures !== undefined
            ? Boolean(nextProps.scanned.captures)
            : state.scanned.captures,
        threats:
          nextProps.scanned.threats !== undefined
            ? Boolean(nextProps.scanned.threats)
            : state.scanned.threats,
      };
    }
    if (nextProps.counts && typeof nextProps.counts === 'object') {
      state.counts = {
        checks:
          nextProps.counts.checks !== undefined ? nextProps.counts.checks : state.counts.checks,
        captures:
          nextProps.counts.captures !== undefined ? nextProps.counts.captures : state.counts.captures,
        threats:
          nextProps.counts.threats !== undefined ? nextProps.counts.threats : state.counts.threats,
      };
    }
    if (nextProps.activeCategory !== undefined) {
      state.activeCategory = nextProps.activeCategory;
    }
    if (nextProps.showGuidedHint !== undefined) {
      state.showGuidedHint = Boolean(nextProps.showGuidedHint);
    }
    if (nextProps.disabled !== undefined) {
      state.disabled = Boolean(nextProps.disabled);
    }
    if (typeof nextProps.onToggleChip === 'function') {
      state.onToggleChip = nextProps.onToggleChip;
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

export const CctRadarBar = createCctRadarBar;
export default createCctRadarBar;
