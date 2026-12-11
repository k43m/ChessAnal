import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

async function importEsmFromFile(relPath) {
  const code = readText(relPath);
  const url = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(url);
}

test('mobile/theme mirrors src/theme byte-for-byte', () => {
  for (const file of ['tokens.css', 'palette.js', 'theme.js', 'index.js']) {
    assert.equal(
      readText(path.join('mobile', 'theme', file)),
      readText(path.join('src', 'theme', file)),
      `mobile/theme/${file} must match src/theme/${file}`
    );
  }
});

test('P0: legacy lime/slate tokens and duplicate blocks removed from mobile/style.css', () => {
  const css = readText('mobile/style.css');
  for (const forbidden of ['#101a19', '#cae66a', '#74917e', '#eeeed2', '#769656', '#c9d34a', '#f4ed54', '#18a558', '#d9383a', '#22c55e', '#ef4444']) {
    assert.equal(css.toLowerCase().includes(forbidden), false, `Found forbidden legacy color ${forbidden} in mobile/style.css`);
  }
  assert.equal((css.match(/\.cn-hero-row\b/g) || []).length, 1, 'Duplicate .cn-hero-row block must be removed');
  assert.equal((css.match(/\.cn-lesson-list\b/g) || []).length, 1, 'Duplicate .cn-lesson-list block must be removed');
  assert.equal(css.includes(':root'), false, 'mobile/style.css should rely on theme/tokens.css instead of redefining :root');
  assert.equal(css.includes(':focus-visible'), true, 'mobile/style.css must define :focus-visible outline');
  assert.equal(css.includes('prefers-reduced-motion'), true, 'mobile/style.css must honor prefers-reduced-motion');
});

test('P0: canvas background and theme-color unified on #120E0B and Streamlit chart colors updated', () => {
  const manifest = JSON.parse(readText('mobile/manifest.webmanifest'));
  assert.equal(manifest.background_color, '#120E0B');
  assert.equal(manifest.theme_color, '#120E0B');

  const html = readText('mobile/index.html');
  assert.equal(html.includes('content="#120E0B"'), true);
  assert.equal(html.includes('href="theme/tokens.css"'), true);

  const stConfig = readText('.streamlit/config.toml');
  assert.equal(stConfig.includes('backgroundColor = "#120E0B"'), true);
  assert.equal(stConfig.includes('#6CA8E8'), false, 'Off-brand blue must be removed from .streamlit/config.toml');
  assert.equal(stConfig.includes('#B388EB'), false, 'Off-brand purple must be removed from .streamlit/config.toml');
  assert.equal(stConfig.includes('#3E9469'), true, 'Forest Green chart token must be present');
  assert.equal(stConfig.includes('#2CA3A6'), true, 'Rich Teal chart token must be present');
});

test('P0/P1: chessboard component, academy_ui, and course UI use ChessNuts tokens & mascot/CCT states', () => {
  const boardHtml = readText('chessboard_component/index.html');
  assert.equal(boardHtml.includes('#eeeed2'), false);
  assert.equal(boardHtml.includes('#769656'), false);
  assert.equal(boardHtml.includes('--cn-board-light: #efead8'), true);
  assert.equal(boardHtml.includes('--cn-board-dark: #557e64'), true);
  assert.equal(boardHtml.includes('lang="en"'), true);

  const academyPy = readText('academy_ui.py');
  assert.equal(academyPy.includes('chessnuts_blunder_check_5s'), true);
  assert.equal(academyPy.includes('chessanal_blunder_check_5s'), false);
  assert.equal(academyPy.includes('tokens.css'), true);
  assert.equal(academyPy.includes('--cn-cct-check'), true);
  assert.equal(academyPy.includes('--cn-cct-capture'), true);
  assert.equal(academyPy.includes('--cn-cct-threat'), true);

  const coursePy = readText('chessly_course_ui.py');
  assert.equal(coursePy.includes('chessnuts_course_navigator'), true);
  assert.equal(coursePy.includes('chessanal_chessly_course'), false);
  assert.equal(coursePy.includes('tokens.css'), true);
});

test('P1/P2: mobile JS wires theme helper, mascot states, distinct C.C.T. classes, and ChessNuts sync', () => {
  const appJs = readText('mobile/app.js');
  assert.equal(appJs.includes('applyThemeToDocument'), true);
  assert.equal(appJs.includes('boardHighlights.hintArrow'), true);
  assert.equal(appJs.includes('boardHighlights.blunderArrow'), true);
  assert.equal(appJs.includes('ChessNuts Sync'), true);
  assert.equal(appJs.includes('ChessAnal Sync'), false);
  assert.equal(appJs.includes('chessnuts-opening-history'), true);

  const academyJs = readText('mobile/academy_ui.js');
  assert.equal(academyJs.includes('ac-cct-check'), true);
  assert.equal(academyJs.includes('ac-cct-capture'), true);
  assert.equal(academyJs.includes('ac-cct-threat'), true);
  assert.equal(academyJs.includes('data-mascot-state='), true);

  const gistPy = readText('gist_sync.py');
  assert.equal(gistPy.includes('ChessNuts-Sync/1.0'), true);
  assert.equal(gistPy.includes('ChessNuts Sync'), true);
  assert.equal(gistPy.includes('chessnuts-progress-'), true);

  const appPy = readText('app.py');
  assert.equal(appPy.includes('description=ChessNuts-Sync'), true);
  assert.equal(appPy.includes('description=ChessAnal-Sync'), false);
  assert.equal(appPy.includes('"chessnuts_chessboard"'), true);
  assert.equal(appPy.includes('"chessanal_chessboard"'), false);
});

test('src/i18n resolver loads locales/en.json and locales/fr.json with interpolation and fallback', async () => {
  const { createI18n } = await importEsmFromFile('src/i18n/index.js');
  const en = JSON.parse(readText('locales/en.json'));
  const fr = JSON.parse(readText('locales/fr.json'));

  const i18n = createI18n({ dictionaries: { en, fr }, locale: 'en' });
  assert.equal(i18n.t('app.name'), 'ChessNuts');
  assert.equal(i18n.t('onboarding.common.step_progress', { current: 2, total: 5 }), 'Step 2 of 5');
  const enReaction = i18n.pickReaction('blunder', 0);
  assert.notEqual(enReaction.index, 0);
  assert.equal(enReaction.text, en.mascot.reactions.blunder[enReaction.index]);

  i18n.setLocale('fr');
  assert.equal(i18n.getLocale(), 'fr');
  assert.equal(i18n.t('onboarding.common.step_progress', { current: 2, total: 5 }), 'Étape 2 sur 5');
  const frReaction = i18n.pickReaction('brilliant', 1);
  assert.notEqual(frReaction.index, 1);
  assert.equal(frReaction.text, fr.mascot.reactions.brilliant[frReaction.index]);

  // Missing key falls back to key string
  assert.equal(i18n.t('nonexistent.key'), 'nonexistent.key');
});
