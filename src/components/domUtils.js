/**
 * ChessNuts Shared Component Utilities (Vanilla ESM, zero dependencies)
 *
 * Provides safe DOM element construction, asset path resolution,
 * growth-stage normalization, and pass-through i18n defaults.
 */

export const STAGE_ASSET_FILES = Object.freeze({
  acorn: 'stage_1_acorn.png',
  sprout: 'stage_2_sprout.png',
  sapling: 'stage_3_sapling.png',
  mightyOak: 'stage_4_oak.png',
});

/**
 * Safe pass-through translation helper used when no i18n `t` function is supplied.
 * Interpolates `{param}` tokens so callers never crash on missing i18n wiring.
 *
 * @param {string} key
 * @param {Record<string, string | number>} [params]
 * @returns {string}
 */
export function defaultT(key, params = {}) {
  if (typeof key !== 'string') return '';
  if (!params || typeof params !== 'object') return key;
  return key.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
  );
}

/**
 * Safe pass-through array translation helper.
 *
 * @param {string} _key
 * @returns {string[]}
 */
export function defaultTArray(_key) {
  return [];
}

/**
 * Normalize a stage identifier (number, snake_case, or camelCase) into a
 * canonical `growthStages` key from `src/theme/theme.js`.
 *
 * @param {string | number | undefined} stageId
 * @returns {'acorn' | 'sprout' | 'sapling' | 'mightyOak'}
 */
export function normalizeStageId(stageId) {
  if (stageId === 2 || stageId === 'sprout') return 'sprout';
  if (stageId === 3 || stageId === 'sapling') return 'sapling';
  if (stageId === 4 || stageId === 'mightyOak' || stageId === 'mighty_oak' || stageId === 'oak') {
    return 'mightyOak';
  }
  return 'acorn';
}

/**
 * Resolve an image asset URL from an optional override map and base path.
 *
 * @param {string} filename
 * @param {string} [assetBasePath='./']
 * @param {Record<string, string>} [overrides]
 * @returns {string}
 */
export function resolveAsset(filename, assetBasePath = './', overrides = {}) {
  if (overrides && typeof overrides[filename] === 'string' && overrides[filename].length > 0) {
    return overrides[filename];
  }
  const base = typeof assetBasePath === 'string' ? assetBasePath.trim() : './';
  if (!base || base === '.') return `./${filename}`;
  return `${base.replace(/\/+$/, '')}/${filename}`;
}

/**
 * Lightweight DOM element factory using `textContent` (never raw HTML injection).
 *
 * @param {string} tag
 * @param {object} [props]
 * @param {Array<Node | string | null | undefined | false>} [children]
 * @returns {HTMLElement}
 */
export function createEl(tag, props = {}, children = []) {
  const node = document.createElement(tag);

  if (props && typeof props === 'object') {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;

      if (key === 'className') {
        node.className = String(value);
      } else if (key === 'text') {
        node.textContent = String(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          if (dataVal !== undefined && dataVal !== null) {
            node.dataset[dataKey] = String(dataVal);
          }
        }
      } else if (key === 'style' && typeof value === 'object') {
        for (const [styleKey, styleVal] of Object.entries(value)) {
          if (styleVal !== undefined && styleVal !== null) {
            if (styleKey.startsWith('--')) {
              node.style.setProperty(styleKey, String(styleVal));
            } else {
              node.style[styleKey] = String(styleVal);
            }
          }
        }
      } else if (key === 'attrs' && typeof value === 'object') {
        for (const [attrName, attrVal] of Object.entries(value)) {
          if (attrVal !== undefined && attrVal !== null && attrVal !== false) {
            node.setAttribute(attrName, attrVal === true ? '' : String(attrVal));
          }
        }
      } else if (key === 'on' && typeof value === 'object') {
        for (const [eventName, handler] of Object.entries(value)) {
          if (typeof handler === 'function') {
            node.addEventListener(eventName, handler);
          }
        }
      } else if (key === 'disabled' && typeof value === 'boolean') {
        node.disabled = value;
      } else if (key in node) {
        node[key] = value;
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }

  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }

  return node;
}

/**
 * Mounts an element into an optional container if supplied.
 *
 * @param {HTMLElement} element
 * @param {HTMLElement | null | undefined} container
 */
export function mountIfContainer(element, container) {
  if (container && typeof container.appendChild === 'function') {
    container.appendChild(element);
  }
}
