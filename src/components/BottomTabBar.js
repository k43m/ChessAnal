import {
  createEl,
  defaultT,
  mountIfContainer,
} from './domUtils.js';

export const BOTTOM_TABS = Object.freeze([
  Object.freeze({ id: 'today', icon: '🏠', labelKey: 'nav.today' }),
  Object.freeze({ id: 'train', icon: '⚡', labelKey: 'nav.train' }),
  Object.freeze({ id: 'openings', icon: '📖', labelKey: 'nav.openings' }),
  Object.freeze({ id: 'oak', icon: '🌳', labelKey: 'nav.oak' }),
  Object.freeze({ id: 'review', icon: '🔁', labelKey: 'nav.review' }),
]);

const VALID_TAB_IDS = new Set(BOTTOM_TABS.map((tab) => tab.id));

/**
 * Create the 5-tab mobile-first BottomTabBar component (Spec 01 & Spec 08).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {'today' | 'train' | 'openings' | 'oak' | 'review'} [options.activeTab='today']
 * @param {number} [options.reviewCount=0]
 * @param {(tabId: 'today' | 'train' | 'openings' | 'oak' | 'review') => void} [options.onTabChange]
 */
export function createBottomTabBar(options = {}) {
  const state = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    activeTab: VALID_TAB_IDS.has(options.activeTab) ? options.activeTab : 'today',
    reviewCount: Math.max(0, Math.trunc(Number(options.reviewCount ?? 0) || 0)),
    onTabChange: typeof options.onTabChange === 'function' ? options.onTabChange : () => {},
  };

  const tabButtons = new Map();

  const root = createEl('nav', {
    className: 'cn-tabbar',
    attrs: { 'aria-label': state.t('app.name') },
  });

  const tablist = createEl('div', {
    className: 'cn-tabbar__list',
    attrs: { role: 'tablist', 'aria-label': state.t('app.name') },
  });

  root.appendChild(tablist);

  function selectTab(tabId, { emit = true, focus = false } = {}) {
    if (!VALID_TAB_IDS.has(tabId)) return;
    const changed = state.activeTab !== tabId;
    state.activeTab = tabId;
    render();
    if (focus) {
      const btn = tabButtons.get(tabId);
      if (btn) btn.focus();
    }
    if (emit && changed) {
      state.onTabChange(tabId);
    }
  }

  function handleKeyDown(event, currentIndex) {
    const count = BOTTOM_TABS.length;
    let nextIndex = -1;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % count;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + count) % count;
    }
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;

    if (nextIndex !== -1) {
      event.preventDefault();
      selectTab(BOTTOM_TABS[nextIndex].id, { emit: true, focus: true });
    }
  }

  function formatBadge(count) {
    if (count > 99) return '99+';
    return String(count);
  }

  function render() {
    const t = state.t;
    root.setAttribute('aria-label', t('app.name'));
    tablist.setAttribute('aria-label', t('app.name'));
    tablist.replaceChildren();
    tabButtons.clear();

    BOTTOM_TABS.forEach((tab, index) => {
      const isSelected = state.activeTab === tab.id;
      const showBadge = tab.id === 'review' && state.reviewCount > 0;
      const labelText = t(tab.labelKey);

      const iconChildren = [
        createEl('span', {
          className: 'cn-tabbar__glyph',
          attrs: { 'aria-hidden': 'true' },
          text: tab.icon,
        }),
      ];

      if (showBadge) {
        iconChildren.push(
          createEl('span', {
            className: 'cn-tabbar__badge',
            text: formatBadge(state.reviewCount),
          })
        );
      }

      const btn = createEl(
        'button',
        {
          type: 'button',
          className: `cn-tabbar__tab${isSelected ? ' is-active' : ''}`,
          dataset: { tabId: tab.id },
          attrs: {
            role: 'tab',
            'aria-selected': String(isSelected),
            tabindex: isSelected ? '0' : '-1',
          },
          on: {
            click: () => selectTab(tab.id, { emit: true, focus: false }),
            keydown: (event) => handleKeyDown(event, index),
          },
        },
        [
          createEl('span', { className: 'cn-tabbar__indicator', attrs: { 'aria-hidden': 'true' } }),
          createEl('span', { className: 'cn-tabbar__icon-wrap' }, iconChildren),
          createEl('span', { className: 'cn-tabbar__label', text: labelText }),
        ]
      );

      tabButtons.set(tab.id, btn);
      tablist.appendChild(btn);
    });
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') state.t = nextProps.t;
    if (nextProps.activeTab !== undefined && VALID_TAB_IDS.has(nextProps.activeTab)) {
      state.activeTab = nextProps.activeTab;
    }
    if (nextProps.reviewCount !== undefined) {
      state.reviewCount = Math.max(0, Math.trunc(Number(nextProps.reviewCount) || 0));
    }
    if (typeof nextProps.onTabChange === 'function') {
      state.onTabChange = nextProps.onTabChange;
    }
    render();
  }

  function destroy() {
    tabButtons.clear();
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

export const BottomTabBar = createBottomTabBar;
export default createBottomTabBar;
