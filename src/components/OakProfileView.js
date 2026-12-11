import { boardThemes, growthStages } from '../theme/theme.js';
import {
  STAGE_ASSET_FILES,
  createEl,
  defaultT,
  mountIfContainer,
  normalizeStageId,
  resolveAsset,
} from './domUtils.js';

const STAGE_ORDER = Object.freeze(['acorn', 'sprout', 'sapling', 'mightyOak']);

const DEFAULT_SHOP_ITEMS = Object.freeze([
  Object.freeze({
    id: 'frame_classic',
    category: 'avatar_frame',
    cost: 0,
    ownedByDefault: true,
    nameKey: 'shop.items.frame_classic.name',
    descKey: 'shop.items.frame_classic.desc',
  }),
  Object.freeze({
    id: 'frame_gold_glasses',
    category: 'avatar_frame',
    cost: 40,
    ownedByDefault: false,
    nameKey: 'shop.items.frame_gold_glasses.name',
    descKey: 'shop.items.frame_gold_glasses.desc',
  }),
  Object.freeze({
    id: 'board_oak_wood',
    category: 'board_theme',
    boardThemeId: 'oakWood',
    cost: 75,
    ownedByDefault: false,
    nameKey: 'shop.items.board_oak_wood.name',
    descKey: 'shop.items.board_oak_wood.desc',
  }),
  Object.freeze({
    id: 'board_teal_club',
    category: 'board_theme',
    boardThemeId: 'tealClub',
    cost: 110,
    ownedByDefault: false,
    nameKey: 'shop.items.board_teal_club.name',
    descKey: 'shop.items.board_teal_club.desc',
  }),
  Object.freeze({
    id: 'frame_oak_crown',
    category: 'avatar_frame',
    cost: 140,
    ownedByDefault: false,
    nameKey: 'shop.items.frame_oak_crown.name',
    descKey: 'shop.items.frame_oak_crown.desc',
  }),
  Object.freeze({
    id: 'acorn_shield',
    category: 'consumable',
    cost: 50,
    maxStack: 2,
    ownedByDefault: false,
    nameKey: 'shop.items.acorn_shield.name',
    descKey: 'shop.items.acorn_shield.desc',
  }),
]);

const ACHIEVEMENT_META = Object.freeze([
  Object.freeze({ id: 'first_crack', icon: '🌰' }),
  Object.freeze({ id: 'no_hang_streak', icon: '🛡️' }),
  Object.freeze({ id: 'cct_scout', icon: '🔍' }),
  Object.freeze({ id: 'reflex_ninja', icon: '⚡' }),
  Object.freeze({ id: 'opening_survivor', icon: '📖' }),
  Object.freeze({ id: 'mistake_crusher', icon: '🔁' }),
  Object.freeze({ id: 'acorn_collector', icon: '💰' }),
  Object.freeze({ id: 'mighty_oak', icon: '🌳' }),
]);

const SHOP_ITEM_ICONS = Object.freeze({
  frame_classic: '🪵',
  frame_gold_glasses: '👓',
  frame_oak_crown: '👑',
  acorn_shield: '🛡️',
});

function normalizeShopItems(input) {
  if (Array.isArray(input) && input.length > 0) return input;
  if (input && typeof input === 'object') {
    const values = Object.values(input);
    if (values.length > 0) return values;
  }
  return DEFAULT_SHOP_ITEMS;
}

function resolveStageIdFromState(progState) {
  if (!progState || typeof progState !== 'object') return 'acorn';
  if (progState.stage && typeof progState.stage === 'object' && progState.stage.id) {
    return normalizeStageId(progState.stage.id);
  }
  if (progState.stageId !== undefined) {
    return normalizeStageId(progState.stageId);
  }
  const xp = Math.max(0, Number(progState.xp ?? 0) || 0);
  if (xp >= 2200) return 'mightyOak';
  if (xp >= 1000) return 'sapling';
  if (xp >= 350) return 'sprout';
  return 'acorn';
}

function normalizeAchievements(explicitAchievements, progState) {
  const source = Array.isArray(explicitAchievements)
    ? explicitAchievements
    : Array.isArray(progState && progState.achievements)
      ? progState.achievements
      : null;

  const unlockedSet = new Set(
    Array.isArray(progState && progState.unlockedAchievements)
      ? progState.unlockedAchievements
      : []
  );

  if (source && source.length > 0) {
    return source.map((entry) => {
      if (typeof entry === 'string') {
        const meta = ACHIEVEMENT_META.find((m) => m.id === entry);
        return {
          id: entry,
          icon: meta ? meta.icon : '🏆',
          nameKey: `achievements.items.${entry}.name`,
          descKey: `achievements.items.${entry}.desc`,
          unlocked: true,
        };
      }
      const meta = ACHIEVEMENT_META.find((m) => m.id === entry.id);
      return {
        id: entry.id,
        icon: entry.icon ?? (meta ? meta.icon : '🏆'),
        nameKey: entry.nameKey ?? `achievements.items.${entry.id}.name`,
        descKey: entry.descKey ?? `achievements.items.${entry.id}.desc`,
        unlocked: Boolean(entry.unlocked || unlockedSet.has(entry.id)),
      };
    });
  }

  return ACHIEVEMENT_META.map((meta) => ({
    id: meta.id,
    icon: meta.icon,
    nameKey: `achievements.items.${meta.id}.name`,
    descKey: `achievements.items.${meta.id}.desc`,
    unlocked: unlockedSet.has(meta.id),
  }));
}

/**
 * Create the My Oak progression, Blunder Jar, Visual Cosmetics Shop & Badges hub (Spec 05 & 07).
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.container]
 * @param {(key: string, params?: Record<string, string | number>) => string} [options.t]
 * @param {object} [options.state]
 * @param {Array<object> | Record<string, object>} [options.shopItems]
 * @param {Array<object | string>} [options.achievements]
 * @param {string} [options.assetBasePath='../mobile/']
 * @param {Record<string, string>} [options.assets]
 * @param {string | null} [options.toastMessage=null]
 * @param {(itemId: string) => void} [options.onBuyItem]
 * @param {(itemId: string) => void} [options.onEquipItem]
 */
export function createOakProfileView(options = {}) {
  const viewState = {
    t: typeof options.t === 'function' ? options.t : defaultT,
    progState: options.state && typeof options.state === 'object' ? { ...options.state } : {},
    shopItems: normalizeShopItems(options.shopItems),
    achievements: options.achievements ?? null,
    assetBasePath: options.assetBasePath ?? '../mobile/',
    assets: options.assets ?? {},
    toastMessage: typeof options.toastMessage === 'string' ? options.toastMessage : null,
    onBuyItem: typeof options.onBuyItem === 'function' ? options.onBuyItem : () => {},
    onEquipItem: typeof options.onEquipItem === 'function' ? options.onEquipItem : () => {},
  };

  const root = createEl('section', {
    className: 'cn-oak',
  });

  function assetUrl(filename) {
    return resolveAsset(filename, viewState.assetBasePath, viewState.assets);
  }

  function buildHeader() {
    const t = viewState.t;
    const ps = viewState.progState;
    const nutsBalance = Math.max(0, Math.trunc(Number(ps.nutsBalance ?? 0) || 0));
    const shields = Math.max(0, Math.trunc(Number(ps.streakFreezeCount ?? 0) || 0));

    return createEl('header', { className: 'cn-oak__header' }, [
      createEl('h1', { className: 'cn-oak__title', text: t('oak.title') }),
      createEl('div', { className: 'cn-oak__balances' }, [
        createEl(
          'span',
          {
            className: 'cn-oak__pill is-nuts',
            attrs: { 'aria-label': t('victory.stat_nuts') },
          },
          [
            createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🌰' }),
            createEl('span', { text: String(nutsBalance) }),
          ]
        ),
        createEl('span', { className: 'cn-oak__pill is-shield' }, [
          createEl('span', { attrs: { 'aria-hidden': 'true' }, text: '🛡️' }),
          createEl('span', { text: t('oak.shields_count', { count: shields }) }),
        ]),
      ]),
    ]);
  }

  function buildStagesGallery() {
    const t = viewState.t;
    const currentStageId = resolveStageIdFromState(viewState.progState);
    const currentOrder = (growthStages[currentStageId] ?? growthStages.acorn).order;

    const cards = STAGE_ORDER.map((stageId) => {
      const token = growthStages[stageId];
      const isCurrent = stageId === currentStageId;
      const isLocked = token.order > currentOrder;
      const isUnlocked = !isLocked;
      const stageTitle = t(token.titleKey);
      const eloRange = t(`progression.stage.${stageId}.elo_range`);

      const cls = ['cn-oak__stage-card'];
      if (isCurrent) cls.push('is-current');
      if (isLocked) cls.push('is-locked');
      else cls.push('is-unlocked');

      let badgeNode = null;
      if (isCurrent) {
        badgeNode = createEl('span', {
          className: 'cn-oak__stage-badge is-current',
          text: t('oak.current_stage_badge'),
        });
      } else if (isLocked) {
        badgeNode = createEl('span', {
          className: 'cn-oak__stage-badge is-locked',
          text: `🔒 ${t('oak.locked_stage_badge')}`,
        });
      } else if (isUnlocked) {
        badgeNode = createEl('span', {
          className: 'cn-oak__stage-badge is-done',
          text: `✓ ${t('achievements.unlocked_badge')}`,
        });
      }

      return createEl(
        'article',
        {
          className: cls.join(' '),
          dataset: { stage: stageId },
          style: {
            '--cn-stage-glow': token.glow,
            '--cn-stage-border': token.border,
            '--cn-stage-accent': token.accent,
          },
        },
        [
          createEl('div', { className: 'cn-oak__stage-art-wrap' }, [
            createEl('img', {
              className: 'cn-oak__stage-img',
              src: assetUrl(STAGE_ASSET_FILES[stageId]),
              alt: stageTitle,
              attrs: { width: '68', height: '68', decoding: 'async' },
            }),
          ]),
          badgeNode,
          createEl('h3', { className: 'cn-oak__stage-name', text: stageTitle }),
          createEl('span', { className: 'cn-oak__stage-elo', text: eloRange }),
        ]
      );
    });

    return createEl('section', { className: 'cn-oak__section' }, [
      createEl('h2', {
        className: 'cn-oak__section-title',
        text: t('oak.stages_section_title'),
      }),
      createEl('div', { className: 'cn-oak__stages-grid' }, cards),
    ]);
  }

  function buildBlunderJarCard() {
    const t = viewState.t;
    const ps = viewState.progState;
    const savedCount = Math.max(
      0,
      Math.trunc(Number(ps.blunderJarWeekly ?? ps.piecesSavedThisWeek ?? 0) || 0)
    );

    return createEl('section', { className: 'cn-oak__jar-card' }, [
      createEl('div', { className: 'cn-oak__jar-top' }, [
        createEl('div', { className: 'cn-oak__jar-vessel', attrs: { 'aria-hidden': 'true' } }, [
          createEl('span', { className: 'cn-oak__jar-icon', text: '🏺' }),
          createEl('span', { className: 'cn-oak__jar-count', text: String(savedCount) }),
        ]),
        createEl('div', { className: 'cn-oak__jar-copy' }, [
          createEl('h2', { className: 'cn-oak__jar-title', text: t('blunder_jar.title') }),
          createEl('p', {
            className: 'cn-oak__jar-sub',
            text: t('blunder_jar.subtitle', { count: savedCount }),
          }),
        ]),
      ]),
      createEl('div', { className: 'cn-oak__jar-coach' }, [
        createEl('img', {
          className: 'cn-oak__jar-avatar',
          src: assetUrl('coach_nutty.png'),
          alt: t('mascot.names.coach_squirrel'),
          attrs: { width: '40', height: '40', decoding: 'async' },
        }),
        createEl('p', { className: 'cn-oak__jar-quote', text: t('blunder_jar.coach_quote') }),
      ]),
    ]);
  }

  function buildShopPreview(item) {
    if (item.category === 'board_theme' && item.boardThemeId && boardThemes[item.boardThemeId]) {
      const themeObj = boardThemes[item.boardThemeId];
      return createEl(
        'div',
        { className: 'cn-oak__shop-swatch', attrs: { 'aria-hidden': 'true' } },
        [
          createEl('span', { style: { background: themeObj.lightSquare } }),
          createEl('span', { style: { background: themeObj.darkSquare } }),
          createEl('span', { style: { background: themeObj.darkSquare } }),
          createEl('span', { style: { background: themeObj.lightSquare } }),
        ]
      );
    }

    return createEl(
      'div',
      {
        className: `cn-oak__shop-icon is-${item.id}`,
        attrs: { 'aria-hidden': 'true' },
      },
      [SHOP_ITEM_ICONS[item.id] ?? '🌰']
    );
  }

  function buildShopSection() {
    const t = viewState.t;
    const ps = viewState.progState;
    const nutsBalance = Math.max(0, Math.trunc(Number(ps.nutsBalance ?? 0) || 0));
    const ownedList = Array.isArray(ps.ownedItems) ? ps.ownedItems : ['frame_classic'];
    const equippedFrame = ps.equippedFrame ?? 'frame_classic';
    const equippedBoardTheme = ps.equippedBoardTheme ?? 'woodland';
    const shields = Math.max(0, Math.trunc(Number(ps.streakFreezeCount ?? 0) || 0));

    const itemNodes = viewState.shopItems.map((item) => {
      const isConsumable = item.category === 'consumable';
      const isOwned = !isConsumable && (ownedList.includes(item.id) || Boolean(item.ownedByDefault));
      const isEquipped =
        (item.category === 'avatar_frame' && equippedFrame === item.id) ||
        (item.category === 'board_theme' && equippedBoardTheme === item.boardThemeId);
      const maxStack = item.maxStack ?? 2;
      const isMaxedConsumable = isConsumable && shields >= maxStack;
      const cost = Math.max(0, Math.trunc(Number(item.cost ?? 0) || 0));
      const canAfford = nutsBalance >= cost;

      const nameKey = item.nameKey ?? `shop.items.${item.id}.name`;
      const descKey = item.descKey ?? `shop.items.${item.id}.desc`;

      const footerChildren = [];

      if (isEquipped) {
        footerChildren.push(
          createEl('span', {
            className: 'cn-oak__shop-status is-equipped',
            text: `✓ ${t('shop.equipped_badge')}`,
          })
        );
      } else if (isOwned) {
        footerChildren.push(
          createEl('button', {
            type: 'button',
            className: 'cn-oak__shop-btn is-equip',
            dataset: { equipItem: item.id },
            text: t('shop.equip_cta'),
            on: { click: () => viewState.onEquipItem(item.id) },
          })
        );
      } else if (isMaxedConsumable) {
        footerChildren.push(
          createEl('span', {
            className: 'cn-oak__shop-status is-maxed',
            text: `✓ ${t('oak.shields_count', { count: shields })}`,
          })
        );
      } else {
        footerChildren.push(
          createEl('button', {
            type: 'button',
            className: `cn-oak__shop-btn is-buy${canAfford ? '' : ' is-insufficient'}`,
            dataset: { buyItem: item.id },
            disabled: !canAfford,
            text: t('shop.buy_cta', { cost }),
            on: {
              click: () => {
                if (!canAfford) return;
                viewState.onBuyItem(item.id);
              },
            },
          })
        );
        if (!canAfford) {
          footerChildren.push(
            createEl('span', {
              className: 'cn-oak__shop-hint',
              text: t('shop.insufficient_nuts'),
            })
          );
        }
      }

      return createEl(
        'article',
        {
          className: `cn-oak__shop-card${isEquipped ? ' is-equipped' : ''}`,
          dataset: { shopItem: item.id },
        },
        [
          createEl('div', { className: 'cn-oak__shop-row' }, [
            buildShopPreview(item),
            createEl('div', { className: 'cn-oak__shop-copy' }, [
              createEl('h3', { className: 'cn-oak__shop-name', text: t(nameKey) }),
              createEl('p', { className: 'cn-oak__shop-desc', text: t(descKey) }),
            ]),
          ]),
          createEl('div', { className: 'cn-oak__shop-footer' }, footerChildren),
        ]
      );
    });

    return createEl('section', { className: 'cn-oak__section' }, [
      createEl('div', { className: 'cn-oak__section-head' }, [
        createEl('h2', { className: 'cn-oak__section-title', text: t('shop.title') }),
        createEl('p', {
          className: 'cn-oak__section-sub',
          text: t('oak.shop_section_subtitle'),
        }),
      ]),
      createEl('div', { className: 'cn-oak__shop-list' }, itemNodes),
    ]);
  }

  function buildAchievementsSection() {
    const t = viewState.t;
    const list = normalizeAchievements(viewState.achievements, viewState.progState);

    const badgeNodes = list.map((ach) =>
      createEl(
        'article',
        {
          className: `cn-oak__badge-card${ach.unlocked ? ' is-unlocked' : ' is-locked'}`,
          dataset: { achievement: ach.id },
        },
        [
          createEl('div', { className: 'cn-oak__badge-top' }, [
            createEl('span', {
              className: 'cn-oak__badge-icon',
              attrs: { 'aria-hidden': 'true' },
              text: ach.icon,
            }),
            ach.unlocked
              ? createEl('span', {
                  className: 'cn-oak__badge-status',
                  text: t('achievements.unlocked_badge'),
                })
              : null,
          ]),
          createEl('h3', { className: 'cn-oak__badge-name', text: t(ach.nameKey) }),
          createEl('p', { className: 'cn-oak__badge-desc', text: t(ach.descKey) }),
        ]
      )
    );

    return createEl('section', { className: 'cn-oak__section' }, [
      createEl('h2', {
        className: 'cn-oak__section-title',
        text: t('achievements.section_title'),
      }),
      createEl('div', { className: 'cn-oak__badges-grid' }, badgeNodes),
    ]);
  }

  function render() {
    root.replaceChildren();

    const shellChildren = [buildHeader()];

    if (viewState.toastMessage) {
      shellChildren.push(
        createEl('div', {
          className: 'cn-oak__toast',
          attrs: { role: 'status', 'aria-live': 'polite' },
          text: viewState.toastMessage,
        })
      );
    }

    shellChildren.push(
      buildStagesGallery(),
      buildBlunderJarCard(),
      buildShopSection(),
      buildAchievementsSection()
    );

    root.appendChild(createEl('div', { className: 'cn-oak__shell' }, shellChildren));
  }

  function update(nextProps = {}) {
    if (typeof nextProps.t === 'function') viewState.t = nextProps.t;
    if (nextProps.state && typeof nextProps.state === 'object') {
      viewState.progState = { ...nextProps.state };
    }
    if (nextProps.shopItems !== undefined) {
      viewState.shopItems = normalizeShopItems(nextProps.shopItems);
    }
    if (nextProps.achievements !== undefined) {
      viewState.achievements = nextProps.achievements;
    }
    if (typeof nextProps.assetBasePath === 'string') {
      viewState.assetBasePath = nextProps.assetBasePath;
    }
    if (nextProps.assets && typeof nextProps.assets === 'object') {
      viewState.assets = nextProps.assets;
    }
    if (nextProps.toastMessage !== undefined) {
      viewState.toastMessage =
        typeof nextProps.toastMessage === 'string' && nextProps.toastMessage.length > 0
          ? nextProps.toastMessage
          : null;
    }
    if (typeof nextProps.onBuyItem === 'function') viewState.onBuyItem = nextProps.onBuyItem;
    if (typeof nextProps.onEquipItem === 'function') viewState.onEquipItem = nextProps.onEquipItem;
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

export const OakProfileView = createOakProfileView;
export default createOakProfileView;
