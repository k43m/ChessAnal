import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createChessNutsApp } from '../src/app.js';
import { getStarterDrillPools, getDrillById } from '../src/data/mvpDrills.js';
import { createDailySession } from '../src/drills/dailySession.js';
import { createCctDrill } from '../src/drills/cctEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadDictionaries() {
  return {
    en: JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'en.json'), 'utf8')),
    fr: JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'fr.json'), 'utf8')),
  };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

test('createChessNutsApp boots cleanly in headless Node environment and wires all engines', async () => {
  const storage = createMemoryStorage();
  const dictionaries = loadDictionaries();

  const app = createChessNutsApp({
    document: null,
    window: null,
    // Node >= 21 exposes a global navigator using the host OS locale; pin it out.
    navigator: null,
    storage,
    dictionaries,
  });

  await app.start();

  assert.equal(app.i18n.getLocale(), 'en');
  assert.equal(app.i18n.t('app.name'), 'ChessNuts');
  assert.equal(app.profileStore.getState().onboardingCompleted, false);
  assert.equal(app.progressionEngine.getState().stage.id, 'acorn');
  assert.equal(app.mistakeQueue.getUnmasteredCount(), 0);

  // Switching locale updates i18n cleanly
  app.i18n.setLocale('fr');
  assert.equal(app.i18n.getLocale(), 'fr');
  assert.equal(app.i18n.t('nav.oak'), 'Mon Chêne');

  app.destroy();
});

test('createDailySession integrates seamlessly with getStarterDrillPools()', () => {
  const pools = getStarterDrillPools();
  const session = createDailySession({
    dailyGoalId: 'regular',
    eloBand: 800,
    mistakeQueue: [],
    openingPool: pools.opening,
    drillPools: pools,
  });

  const state = session.getState();
  assert.equal(state.totalCount, 6);
  for (const item of state.items) {
    assert.ok(item.payload, `Session step ${item.id} should be populated from starter drill pools`);
    assert.ok(item.payload.fen, `Session step ${item.id} must carry a valid FEN`);
  }
});

test('end-to-end headless player loop: onboarding -> blunder -> mistake queue -> 2x clean review mastery -> stage-up & shop unlock', async () => {
  let day = new Date(2026, 11, 1, 12, 0, 0);
  const storage = createMemoryStorage();
  const dictionaries = loadDictionaries();

  const app = createChessNutsApp({
    document: null,
    window: null,
    storage,
    dictionaries,
    now: () => day,
  });
  await app.start();

  // 1. Complete onboarding
  app.profileStore.completeOnboarding({ skillBand: 'under_800', dailyGoalId: 'casual' });
  assert.equal(app.profileStore.getState().onboardingCompleted, true);
  assert.equal(app.profileStore.getState().eloEstimate, 800);

  // 2. Play first C.C.T. drill and make a blunder -> logs automatically to mistakeQueue
  const backRankDrill = getDrillById('cct_back_rank_mate');
  const cct = createCctDrill({
    fen: backRankDrill.fen,
    bestMoves: backRankDrill.bestMoves,
    safeAlts: backRankDrill.safeAlts,
    eloBand: app.profileStore.getState().eloEstimate,
    onMistake: (mistake) => {
      app.mistakeQueue.recordMistake({
        ...backRankDrill,
        wrongMove: mistake.playedMove,
      });
    },
  });

  const blunderRes = cct.evaluateDrillMove({ from: 'e1', to: 'e2' });
  assert.equal(blunderRes.classification, 'blunder');
  assert.equal(app.mistakeQueue.getUnmasteredCount(), 1);

  // Retry cleanly and finish drill
  const retryRes = cct.evaluateDrillMove({ from: 'e1', to: 'e8' });
  assert.equal(retryRes.solved, true);
  app.progressionEngine.recordDrillReward({ firstTry: false, mode: 'cct' });

  // 3. Review queued mistake cleanly twice across days -> graduates to Mastered + earns mastery reward
  const review1 = app.mistakeQueue.recordReviewOutcome(backRankDrill.id, { cleanFirstTry: true });
  assert.equal(review1.mastered, false);
  assert.equal(review1.cleanStreak, 1);

  day = new Date(2026, 11, 2, 12, 0, 0);
  assert.equal(app.mistakeQueue.getDueItems().length, 1);

  const review2 = app.mistakeQueue.recordReviewOutcome(backRankDrill.id, { cleanFirstTry: true });
  assert.equal(review2.mastered, true);
  assert.equal(app.mistakeQueue.getUnmasteredCount(), 0);
  app.progressionEngine.recordMistakeMastered();

  // 4. Advance progression past 350 XP into Sprout and earn enough Nuts to buy & equip board_oak_wood (75 Nuts)
  const levelUp = app.progressionEngine.recordSessionComplete({
    flawless: true,
    bonusXp: 300,
    bonusNuts: 60,
  });
  assert.equal(levelUp.leveledUp, true);
  assert.equal(levelUp.stageAfter.id, 'sprout');

  const buyRes = app.progressionEngine.buyItem('board_oak_wood');
  assert.equal(buyRes.ok, true);

  const equipRes = app.progressionEngine.equipItem('board_oak_wood');
  assert.equal(equipRes.ok, true);
  assert.equal(equipRes.equippedBoardTheme, 'oakWood');

  app.profileStore.setBoardTheme(equipRes.equippedBoardTheme);
  assert.equal(app.profileStore.getState().settings.boardTheme, 'oakWood');

  // 5. Launch daily workout session controller cleanly
  app.startDailyWorkout();
  assert.ok(app.getActiveSession());
  assert.equal(app.getActiveSession().runner.getState().totalCount, 4);

  // 6. Opening Survival track & Daily Workout respect openingTier toggle
  app.profileStore.setOpeningTier('under_1000');
  app.startTrackSession('opening_survival');
  const u1000Session = app.getActiveSession().runner.getState();
  assert.equal(u1000Session.totalCount, 6);
  assert.ok(u1000Session.items.every((item) => item.payload.tier === 'under_1000'));
  assert.ok(u1000Session.items.every((item) => item.payload.preFen && item.payload.opponentMove));

  app.profileStore.setOpeningTier('1000_to_1400');
  app.startTrackSession('opening_survival');
  const clubSession = app.getActiveSession().runner.getState();
  assert.equal(clubSession.totalCount, 4);
  assert.ok(clubSession.items.every((item) => item.payload.tier === '1000_to_1400'));

  // 7. Launch multi-move opening line session via startOpeningLine()
  const openingSession = app.startOpeningLine('italian_starter', 'italian_punish_damiano');
  assert.ok(openingSession);
  assert.equal(openingSession.runner.getState().totalPlayerSteps, 5);
  assert.deepEqual(openingSession.runner.getState().lastMove, { from: 'f7', to: 'f6' });

  app.destroy();
});

// ---------------------------------------------------------------------------
// CN-015 — PWA packaging (manifest + service worker)
// ---------------------------------------------------------------------------

function extractPrecacheUrls(swSource) {
  const match = swSource.match(/const\s+PRECACHE_URLS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, 'PRECACHE_URLS array must be declared in src/sw.js');
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function listFilesRecursive(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFilesRecursive(full) : [full];
  });
}

test('PWA manifest parses, uses brand colors, has no legacy strings, and icons exist', () => {
  const manifestPath = path.join(ROOT, 'src', 'manifest.webmanifest');
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const manifest = JSON.parse(raw);

  assert.equal(manifest.short_name, 'ChessNuts');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './index.html');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.background_color, '#120E0B');
  assert.equal(manifest.theme_color, '#120E0B');
  for (const legacy of ['ChessAnal', 'HK43M', 'Gland Pion']) {
    assert.ok(!raw.includes(legacy), `manifest must not contain legacy string "${legacy}"`);
  }

  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
  for (const icon of manifest.icons) {
    const iconPath = path.resolve(path.dirname(manifestPath), icon.src);
    assert.ok(fs.existsSync(iconPath), `manifest icon missing on disk: ${icon.src}`);
  }
});

test('service worker passes syntax check and every pre-cached URL exists on disk', async () => {
  const vm = await import('node:vm');
  const swPath = path.join(ROOT, 'src', 'sw.js');
  const swSource = fs.readFileSync(swPath, 'utf8');

  // Classic-script parse (service workers register as classic scripts by default).
  assert.doesNotThrow(() => new vm.Script(swSource, { filename: 'sw.js' }));
  assert.match(swSource, /const\s+CACHE_NAME\s*=\s*'chessnuts-pwa-v\d+'/);

  const urls = extractPrecacheUrls(swSource);
  assert.ok(urls.length > 0);
  assert.equal(new Set(urls).size, urls.length, 'pre-cache list must not contain duplicates');
  for (const url of urls) {
    assert.ok(!/^[a-z]+:\/\//i.test(url), `pre-cache URL must be relative: ${url}`);
    const filePath = path.resolve(path.dirname(swPath), url);
    assert.ok(fs.existsSync(filePath), `pre-cached file missing on disk: ${url}`);
  }

  // Every JS/CSS module under src/ (except the worker itself) must be pre-cached.
  const srcDir = path.join(ROOT, 'src');
  const resolved = new Set(urls.map((url) => path.resolve(srcDir, url)));
  const modules = listFilesRecursive(srcDir).filter(
    (file) => /\.(js|css)$/.test(file) && path.resolve(file) !== path.resolve(swPath)
  );
  for (const file of modules) {
    assert.ok(resolved.has(path.resolve(file)), `module not pre-cached: ${path.relative(srcDir, file)}`);
  }
});

test('registerServiceWorker only registers over http(s) and swallows errors', async () => {
  const { registerServiceWorker } = await import('../src/app.js');
  const calls = [];
  const okNav = { serviceWorker: { register: (url) => (calls.push(url), Promise.resolve({})) } };

  assert.equal(registerServiceWorker({ navigator: {}, location: { protocol: 'https:' } }), null);
  assert.equal(registerServiceWorker({ navigator: okNav, location: { protocol: 'file:' } }), null);
  await registerServiceWorker({ navigator: okNav, location: { protocol: 'https:' } });
  assert.deepEqual(calls, ['./sw.js']);

  const failingNav = { serviceWorker: { register: () => Promise.reject(new Error('blocked')) } };
  assert.equal(await registerServiceWorker({ navigator: failingNav, location: { protocol: 'http:' } }), null);
  const throwingNav = { serviceWorker: { register: () => { throw new Error('sync'); } } };
  assert.equal(registerServiceWorker({ navigator: throwingNav, location: { protocol: 'http:' } }), null);
});

test('src/index.html links the PWA manifest', () => {
  const html = fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8');
  assert.match(
    html,
    /<link[^>]+rel=["']manifest["'][^>]+href=["']\.\/manifest\.webmanifest["']|<link[^>]+href=["']\.\/manifest\.webmanifest["'][^>]+rel=["']manifest["']/,
    'src/index.html must contain <link rel="manifest" href="./manifest.webmanifest">'
  );
});

test('desktop horizontal stability: AppShell reserves scrollbar-gutter and drill view mounts centered stack + controls', () => {
  const appShellCss = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AppShell.css'), 'utf8');
  assert.match(appShellCss, /scrollbar-gutter:\s*stable/, 'AppShell.css must reserve scrollbar-gutter on html to prevent horizontal board jumps');
  assert.match(appShellCss, /overflow-x:\s*clip/, 'AppShell.css must use overflow-x: clip instead of overflow-x: hidden so scrollbar-gutter remains active');

  const appJs = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
  assert.equal(appJs.includes('cn-drill-screen cn-drill-view'), true);
  assert.equal(appJs.includes('cn-drill-screen__stack'), true);
  assert.equal(appJs.includes('cn-drill-actions cn-drill-controls'), true);

  const coachBarCss = fs.readFileSync(path.join(ROOT, 'src', 'components', 'MascotCoachBar.css'), 'utf8');
  assert.match(coachBarCss, /\.cn-coach-bar__bubble\s*\{[\s\S]*?height:\s*118px;/, 'MascotCoachBar bubble must lock a fixed height so the chessboard never shifts vertically on errors');
});
