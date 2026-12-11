# ChessNuts — Project Status & MVP Roadmap

**Last Updated:** 2026-12-10  
**Current Phase:** V1.5 Complete (`CN-001`–`CN-032` DONE, 73/73 tests PASS, Chess.com Animations + 28 Today Drills + 2-Chapter Openings Live)  
**Target Audience:** Chess players rated under 1400 Elo  
**Product Vision:** Fun, stress-free, bite-sized chess learning (Duolingo meets Chessly), guiding **Acorn Pawn ("The Rookie")** from blundering pieces to becoming a **Mighty Oak (1400+ Elo)** alongside witty mentor **Coach Squirrel ("Master Nutty")**.

---

## 1. Team Ownership & Guardrails

To enable parallel execution without merge conflicts, every contributor operates strictly within their assigned paths:

| Role | Owned Paths | Primary Responsibility |
| :--- | :--- | :--- |
| **Product Manager (PM)** | `docs/` (`docs/STATUS.md`, `docs/specs/`) | Roadmap, feature specs, user stories, acceptance criteria, i18n key definitions |
| **Chess Consultant** | `docs/curriculum/`, `docs/specs/` (chess content) | <1400 Elo pedagogy, verified FEN/PGN drills, opening tiers, plain-English explanations |
| **Lead Developer (Dev)** | `src/` (logic), `tests/` | Chess engine integration, move validation, C.C.T. drills, blunder detection, puzzle state |
| **UI/UX Designer (UI/UX)** | `src/components/`, `src/theme/` | Warm wood / forest green / teal visual system, mobile-first components, mascot reactions |
| **Copywriter & ASO (Marketing)** | `locales/en.json`, `locales/fr.json`, `docs/marketing/` | Mascot dialogue, onboarding copy, badges, EN/FR parity, App Store Optimization |

> **Global Rules:** All code, specs, docs, and i18n keys are strictly in **English**. Never hardcode user-facing copy in components; `locales/en.json` is the source of truth mirrored in `locales/fr.json`.

---

## 2. MVP Roadmap

### Milestone 0 — Foundation & Architecture Setup
*Goal: Establish the clean modular foundation, design tokens, and i18n pipeline.*
- [x] Initialize team roles (`.agents/`) and project status (`docs/STATUS.md`) — *PM*
- [ ] Confirm target runtime/stack for `src/` (Web/PWA vs. React Native vs. Streamlit migration) — *PM / User*
- [x] Author architecture & i18n foundation spec (`docs/specs/00-foundation-i18n.md`) — *PM*
- [x] Scaffold core chess state, engine adapter, and i18n key resolver (`src/`, `tests/`) — *Dev* *(i18n resolver, profileStore, sfxEngine & unit tests done; boardController queued in Sprint 2)*
- [x] Define ChessNuts color palette, typography, and mascot reaction tokens (`src/theme/`) — *UI/UX*
- [x] Initialize base key structure in `locales/en.json` and `locales/fr.json` — *Marketing*

### Milestone 1 — Core Loop: Onboarding & Interactive Board
*Goal: Deliver a joyful first-run experience and responsive mobile-first chessboard.*
- [x] Spec onboarding flow & Coach Squirrel intro (`docs/specs/01-onboarding.md`) — *PM*
- [x] Spec interactive chessboard & reaction states (`docs/specs/02-interactive-board.md`) — *PM*
- [x] Implement legal move validation, board state machine, and hint arrows — *Dev*
- [x] Build mobile-first chessboard with large touch targets and Coach Squirrel states (`happy`, `shocked`, `thinking`) — *UI/UX*
- [x] Write witty onboarding dialogues, welcome prompts, and tutorial tooltips (EN + FR) — *Marketing*

### Milestone 2 — Anti-Blunder Core: C.C.T. Drills & Blunder Radar
*Goal: Build ChessNuts' signature under-1400 skill builders.*
- [x] Spec C.C.T. (Checks, Captures, Threats) bite-sized drill mechanic (`docs/specs/03-cct-drills.md`) — *PM*
- [ ] Spec Blunder Radar & instant feedback retry loop (`docs/specs/04-blunder-radar.md`) — *PM*
- [x] Implement C.C.T. candidate move tagging, blunder threshold evaluation, and drill scoring — *Dev*
- [x] Build C.C.T. drill HUD, blunder alert banner, and animated correction arrows — *UI/UX*
- [x] Write playful blunder roasts, encouragement lines, and C.C.T. prompt copy (EN + FR) — *Marketing*

### Milestone 3 — Bite-Sized Lessons & Under-1400 Opening Survival
*Goal: Provide structured daily lessons and practical opening survival drills.*
- [x] Spec Micro-Lesson Path & Puzzle Progression (`docs/specs/05-lessons-path.md`) — *PM*
- [x] Spec Under-1400 Opening Survival & Mistake Review Queue (`docs/specs/06-opening-survival.md`) — *PM*
- [x] Implement puzzle runner, <1400 weighted opponent responses, and spaced-repetition mistake queue — *Dev* *(starter 10-drill pack + Mistake Review Queue + unified `src/app.js`)*
- [x] Build Duolingo-style winding lesson map, session progress bar, and mistake review cards — *UI/UX* *(`TrainHub`, `SessionProgressBar`, `ReviewQueueView`, playable `src/index.html`)*
- [x] Write lesson titles, bite-sized tactical tips, and opening flavor text (EN + FR) — *Marketing*

### Milestone 4 — Gamification: Acorn-to-Oak Progression & Streaks
*Goal: Drive habit formation with stress-free motivation and charm.*
- [x] Spec Acorn-to-Oak Growth Stages, XP, Streaks & Badges (`docs/specs/07-progression-gamification.md`) — *PM*
- [x] Implement XP/Acorn economy, daily streak tracker, stage unlock logic (Acorn → Sprout → Sapling → Mighty Oak), and badge triggers — *Dev*
- [x] Build Growth Stage showcase, streak flame/acorn animations, and badge unlock modals — *UI/UX* *(`OakProfileView`, `SessionCompleteModal`)*
- [x] Craft pun-filled badge names, rank titles, and streak celebration messages (EN + FR) — *Marketing*

### Milestone 5 — Polish, Localization QA & Launch Prep
*Goal: Ship a rock-solid, bilingual MVP ready for under-1400 players.*
- [x] Full EN/FR localization audit (zero hardcoded strings, 100% key parity) — *Marketing / Dev* *(297 paths, 100% parity, 0 brand-safety violations)*
- [x] End-to-end gameplay, mobile viewport, and offline/PWA verification — *Dev / UI/UX* *(Live Chrome DevTools QA PASS on 360px & 1280px, 3 polish fixes applied, `src/manifest.webmanifest` + 73-asset offline `src/sw.js` verified by automated tests)*
- [x] Produce App Store / Play Store listing, tagline, keywords, and launch copy (`docs/marketing/`) — *Marketing*
- [x] MVP Release Sign-off — *PM* *(61/61 tests PASS, 0 failures — ready to publish)*

---

## 3. Active Sprint Backlog

| ID | Task | Owner | Status | Spec / Reference |
| :--- | :--- | :--- | :--- | :--- |
| `CN-001` | Initialize `docs/STATUS.md` with MVP Roadmap | PM | `DONE` | `docs/STATUS.md` |
| `CN-002` | Confirm target `src/` tech stack & repo migration plan | PM / User | `TODO` | Open Question #1 |
| `CN-003` | Draft `00-foundation-i18n.md` spec (i18n schema, theme binding & brand-safety) | PM | `DONE` | `docs/specs/00-foundation-i18n.md` |
| `CN-004` | Draft `01-onboarding.md`, `02-interactive-board.md`, `03-cct-drills.md`, `07-progression-gamification.md` | PM | `DONE` | `docs/specs/` |
| `CN-005` | Implement `src/i18n/`, `src/state/profileStore.js`, `src/audio/sfxEngine.js`, and unit tests | Dev | `DONE` | `docs/specs/00`, `01`, `02` |
| `CN-006` | Build `OnboardingFlow`, `HomeHeroCard`, `BottomTabBar`, and `MascotCoachBar` components | UI/UX | `DONE` | `docs/specs/01`, `02` |
| `CN-007` | Add remaining `settings.*`, `nav.*`, `home.*`, `cct.*`, `session.*`, `victory.*`, `shop.*` keys (EN + FR) | Marketing | `DONE` | `docs/specs/00`–`07` |
| `CN-008` | Sync `mobile/theme/tokens.css` mirror + implement `boardController.js`, `cctEngine.js`, `dailySession.js`, `progressionEngine.js` & tests | Dev | `DONE` | `docs/specs/02`, `03`, `07` |
| `CN-009` | Build `ChessBoard`, `CctRadarBar`, `SessionProgressBar`, `SessionCompleteModal`, `SettingsDrawer` components | UI/UX | `DONE` | `docs/specs/00`, `02`, `03`, `07` |
| `CN-010` | Draft App Store / Play Store ASO copy & launch assets in `docs/marketing/` | Marketing | `DONE` | `docs/marketing/` (Milestone 5) |
| `CN-011` | Draft Milestone 3 specs (`05-lessons-path.md`, `06-opening-survival.md`) & Mistake Queue contract | PM | `DONE` | `docs/specs/05`, `06` |
| `CN-012` | Implement `mistakeQueue.js`, starter `mvpDrills.js`, unified `src/app.js` shell controller & integration tests | Dev | `DONE` | `docs/specs/00`–`07` |
| `CN-013` | Build `TrainHub`, `OakProfileView` (Blunder Jar + `OakShop` + Badges), `ReviewQueueView` & playable `src/index.html` shell | UI/UX | `DONE` | `docs/specs/03`, `05`, `06`, `07` |
| `CN-014` | Add bilingual drill explanations/tips (`drills.*`, `oak.*`, `review.*`) & run full EN/FR localization QA pass | Marketing | `DONE` | `locales/` (Milestone 5) |
| `CN-015` | Live browser visual QA (360px mobile + desktop), 3 QA polish fixes & offline PWA packaging (`manifest.webmanifest`, `sw.js`, `index.html`) | All Teams | `DONE` | Milestone 5 |
| `CN-016` | V1.1 Chess Curriculum Upgrade: fix 3 v1.0 `mvpDrills.js` chess bugs, add `openingTier` (`under_1000` / `1000_to_1400`) to `profileStore`, integrate 10 verified V1.1 opening drills + anti-blunder `safeAlt` tests | Dev | `DONE` | `docs/curriculum/opening-strategy-audit.md` |
| `CN-017` | Add user-selectable 2-tier Opening Switcher (`<1000 Elo` vs `1000–1400 Elo`) in `TrainHub` & `SettingsDrawer` | UI/UX | `DONE` | `docs/curriculum/opening-strategy-audit.md` |
| `CN-018` | Add bilingual EN/FR copy for the 10 V1.1 opening drills + tier selector labels in `locales/{en,fr}.json` | Marketing | `DONE` | `docs/curriculum/opening-strategy-audit.md` |
| `CN-019` | Author verified 6-opening multi-move curriculum (`docs/curriculum/openings-library.md`) | Chess Consultant | `DONE` | `docs/curriculum/openings-library.md` |
| `CN-020` | Implement `openingLibrary.js`, `openingLineRunner.js`, 5th tab routing in `profileStore`/`app.js`, `sw.js` update & tests | Dev | `DONE` | `docs/specs/08-openings-library-tab.md` |
| `CN-021` | Upgrade `BottomTabBar` to 5 mobile-safe tabs + build `OpeningsLibraryView` component | UI/UX | `DONE` | `docs/specs/08-openings-library-tab.md` |
| `CN-022` | Add `nav.openings` and full EN/FR `openings.*` library copy in `locales/{en,fr}.json` | Marketing | `DONE` | `docs/specs/08-openings-library-tab.md` |
| `CN-023` | Add `learn`/`drill`/`quiz` modes + `getOpeningCourse` + node mastery store + `OpeningCourseView` wiring in `app.js`, `sw.js` & tests | Dev | `DONE` | `docs/curriculum/chessly-method-analysis.md` |
| `CN-024` | Build Chessly-style `OpeningCourseView` (Chapters, collapsible Studies, winding 3D diamond path, `YOU ARE HERE`, `🎁` Chest) | UI/UX | `DONE` | `docs/curriculum/chessly-method-analysis.md` |
| `CN-025` | Add `openings.course.*` EN/FR keys for Chapters, Studies, Learn/Drill/Quiz modes & Acorn Chest in `locales/{en,fr}.json` | Marketing | `DONE` | `docs/curriculum/chessly-method-analysis.md` |
| `CN-026` | Upgrade all 7 openings / 14 lines in `docs/curriculum/openings-library.md` to 5–7 player moves (Line 1 from Move 1), 100% verified via `boardController.js` | Chess Consultant | `DONE` | `docs/curriculum/lesson-depth-recommendations.md` |
| `CN-027` | Update `src/data/openingLibrary.js` and `tests/openingLibrary.test.js` with all 14 deepened V1.4 lines | Dev | `DONE` | `docs/curriculum/openings-library.md` |
| `CN-028` | Update `locales/en.json` and `locales/fr.json` with all expanded V1.4 step keys at 100% EN/FR parity | Marketing | `DONE` | `docs/curriculum/openings-library.md` |
| `CN-029` | Design & verify +10 Today drills (C.C.T./Reflex/Endgame) + 7 Chapter-2 opening lines (1 per opening) | Chess Consultant | `DONE` | `docs/curriculum/` |
| `CN-030` | Upgrade `ChessBoard.js`/`.css` to Chess.com-grade Web Animations API overlay glide + blunder preview & bounce-back (`✕`) | UI/UX | `DONE` | `src/components/ChessBoard.js` |
| `CN-031` | Integrate +10 Today drills, 2-Chapter `getOpeningCourse` (+7 Ch.2 lines), daily shuffle, and blunder bounce-back wiring in `app.js` + tests | Dev | `DONE` | `docs/curriculum/` |
| `CN-032` | Add bilingual EN/FR copy for +10 Today drills & 7 Chapter-2 lines + Chapter 2 titles in `locales/{en,fr}.json` | Marketing | `DONE` | `docs/curriculum/` |

---

## 4. Specifications Index (`docs/specs/`)

| Spec File | Status | Summary |
| :--- | :--- | :--- |
| [`docs/specs/00-foundation-i18n.md`](specs/00-foundation-i18n.md) | `READY` | i18n resolver & parity tests, Fredoka/Nunito + wood/forest/teal theme activation, brand-safety cleanup, Settings drawer |
| [`docs/specs/01-onboarding.md`](specs/01-onboarding.md) | `READY` | 4-step first-run onboarding flow, Living Home Hero ("Today" screen), and simplified 4-tab mobile bottom navigation |
| [`docs/specs/02-interactive-board.md`](specs/02-interactive-board.md) | `READY` | Unified drag+tap chessboard, live Coach Squirrel dialogue bar (`idle`/`thinking`/`happy`/`shocked`), Web Audio SFX & juice |
| [`docs/specs/03-cct-drills.md`](specs/03-cct-drills.md) | `READY` | One-tap 3-minute Daily Workout playlist, interactive C.C.T. scan chips, 5s Blunder Reflex polish, and 3-card Train Hub |
| [`docs/specs/05-lessons-path.md`](specs/05-lessons-path.md) | `READY` | Starter 10-drill bilingual pack (`mvpDrills.js`), 3-card Train Hub, My Oak hub, and playable `src/index.html` + `src/app.js` shell contract |
| [`docs/specs/06-opening-survival.md`](specs/06-opening-survival.md) | `READY` | Under-1400 Opening Survival & spaced-repetition Mistake Review Queue (`mistakeQueue.js`, Revenge Session, live badge count) |
| [`docs/specs/07-progression-gamification.md`](specs/07-progression-gamification.md) | `READY` | Acorn-to-Oak growth stages, Session Victory celebration modal, Daily Nut-Quests, Acorn Shield streak freeze, visual cosmetics shop |
| [`docs/specs/08-openings-library-tab.md`](specs/08-openings-library-tab.md) | `READY` | Dedicated 5th bottom tab (`Openings`), Elo-calibrated 6-opening library (`<1000` vs `1000–1400`), multi-move guided line runner & mastery tracking |

---

## 5. Open Decisions & Risks

1. **Target `src/` Tech Stack:** The repository currently contains an existing Streamlit prototype (`app.py`, `blunder_radar.py`, `opening_trainer.py`, etc.) and a standalone web PWA (`mobile/`). Before Dev and UI/UX scaffold `src/` and `tests/`, we should confirm the target framework for ChessNuts MVP (e.g., React/Vite TypeScript PWA, React Native/Expo, or Python/Streamlit) and whether existing assets/data (`mobile/stage_*.png`, `opening_library.json`) will be reused.
2. **Engine Execution on Mobile:** Confirm whether Stockfish runs client-side (e.g., `stockfish.wasm` in browser/PWA) or via a backend/local service for blunder detection and puzzles.

---

## 6. Activity Log

- **2026-12-09 (PM):** Read `.agents/00-context.md` and `.agents/manager.md`. Initialized `docs/STATUS.md` with team boundaries, 6-milestone MVP roadmap, active backlog, and open architecture questions.
- **2026-12-09 (Marketing):** Initialized base i18n schema in `locales/en.json` and mirrored it with 100% key parity in `locales/fr.json`, including full initial onboarding copy (`welcome`, `meet_the_team`, `skill_check`, `goal_setup`, `core_promise`, `first_move_tip`) and 10 Coach Squirrel ("Master Nutty" / "Maître Noisette") reaction lines each for blunders and brilliant moves.
- **2026-12-09 (PM):** Completed attractiveness & UX audit of the existing PWA and Streamlit prototypes, and authored 5 actionable feature specs in `docs/specs/` (`00-foundation-i18n.md`, `01-onboarding.md`, `02-interactive-board.md`, `03-cct-drills.md`, `07-progression-gamification.md`) with parallel team contracts and required i18n keys. Updated sprint backlog (`CN-005`–`CN-007`) and specs index.
- **2026-12-09 (PM):** Launched parallel sprint execution across Dev (`CN-005`), UI/UX (`CN-006`), and Marketing (`CN-007`).
- **2026-12-09 (Marketing — CN-007):** Completed all remaining i18n keys across Specs 00–07 in `locales/en.json` and `locales/fr.json` (`223` leaf strings, `4` reaction pools, `12` `{placeholder}` tokens, 100% EN/FR parity, all `14` `src/theme/theme.js` keys covered, 0 brand-safety violations).
- **2026-12-09 (Dev — CN-005):** Implemented `src/i18n/index.js`, `src/state/profileStore.js` (with lossless `chessanal-*` → `chessnuts_*` storage migration), `src/audio/sfxEngine.js`, and unit test suites (`tests/i18n.test.js`, `tests/profileStore.test.js`, `tests/sfxEngine.test.js` — 21/21 passing).
- **2026-12-09 (UI/UX — CN-006):** Built mobile-first ESM components `OnboardingFlow`, `HomeHeroCard`, `BottomTabBar`, and `MascotCoachBar` in `src/components/` with Fredoka/Nunito font imports and mascot tokens in `src/theme/tokens.css`.
- **2026-12-09 (PM):** Verified cross-team integration (`node --test tests/`: 26/27 passing; 1 expected failure on `mobile/theme/tokens.css` mirror parity after UI/UX updated `src/theme/tokens.css`, logged under `CN-008`). Marked `CN-005`–`CN-007` `DONE` and queued Sprint 2 (`CN-008`–`CN-010`).
- **2026-12-09 (PM):** Launched Sprint 2 parallel execution across Dev (`CN-008`), UI/UX (`CN-009`), and Marketing (`CN-010`).
- **2026-12-09 (Marketing — CN-010):** Delivered bilingual ASO & launch assets in `docs/marketing/` (`app-store-listing.md`, `screenshot-storyboard.md`, `launch-kit.md`) with 100% Apple App Store & Google Play character-limit verification and zero brand-safety violations.
- **2026-12-09 (Dev — CN-008):** Synced `mobile/theme/tokens.css` mirror and implemented zero-dependency `src/chess/boardController.js`, `src/drills/cctEngine.js`, `src/drills/dailySession.js`, `src/gamification/progressionEngine.js` + 21 new unit tests across 4 test suites.
- **2026-12-09 (UI/UX — CN-009):** Built `ChessBoard` (tap + drag-and-drop + promotion popover + SVG arrows + juice), `CctRadarBar`, `SessionProgressBar` (with 5s Reflex countdown), `SessionCompleteModal`, and `SettingsDrawer` in `src/components/`, and aligned `HomeHeroCard.js` `{reward}` interpolation.
- **2026-12-09 (PM):** Verified full test suite (`node --test tests/`: **48/48 PASS, 0 FAIL**). Marked `CN-008`–`CN-010` `DONE`, updated Milestone 1/2/4/5 progress, and queued Sprint 3 (`CN-011`–`CN-014`) for full playable app integration.
- **2026-12-09 (PM — CN-011):** Authored `docs/specs/05-lessons-path.md` and `docs/specs/06-opening-survival.md` defining the 10-drill bilingual starter pack, Mistake Review Queue spaced-repetition rules, and playable app shell integration contract. Launched Sprint 3 across Dev (`CN-012`), UI/UX (`CN-013`), and Marketing (`CN-014`).
- **2026-12-09 (Marketing — CN-014):** Added 69 new keys (`drills.*` for all 10 drills, `oak.*`, `train_hub.*`, `review.*`) in `locales/en.json` and `locales/fr.json` (`292` total leaf strings, `16` `{placeholder}` tokens, 100% EN/FR parity, 0 brand-safety violations).
- **2026-12-09 (UI/UX — CN-013):** Built `TrainHub`, `OakProfileView`, `ReviewQueueView`, `AppShell.css`, and the playable `src/index.html` entry shell.
- **2026-12-09 (Dev — CN-012):** Implemented `src/drills/mistakeQueue.js`, `src/data/mvpDrills.js` (10 legally verified drills), unified `src/app.js` controller, and 9 new unit & integration tests (`tests/mistakeQueue.test.js`, `tests/mvpDrills.test.js`, `tests/appIntegration.test.js`).
- **2026-12-09 (PM):** Verified full test suite (`node --test tests/`: **57/57 PASS, 0 FAIL**). Marked `CN-011`–`CN-014` `DONE` and queued `CN-015` (Live browser QA & PWA launch prep).
- **2026-12-09 (QA — Chrome DevTools):** Completed full live visual & interactive QA at `360×780` and `1280×800` on `http://127.0.0.1:4173/src/index.html` — **PASS WITH MINOR ISSUES** (0 console errors/warnings, 100% HTTP 200 across all assets & locales, 0px horizontal overflow, all interactive flows verified). Logged 3 minor polish items (`CctRadarBar` chip label fit at 360px, `blunder_jar.subtitle` singular/plural at count=1, `SettingsDrawer` close `aria-label`).
- **2026-12-10 (All Teams — CN-015):** Applied all 3 QA polish fixes (`CctRadarBar.css` `@media (max-width: 390px)`, `SettingsDrawer.js` `settings.close`, count-neutral `blunder_jar.subtitle` in `locales/{en,fr}.json` — 297 paths at 100% parity) and completed offline PWA packaging (`src/manifest.webmanifest`, 73-asset offline-first `src/sw.js`, `registerServiceWorker()` in `src/app.js`, PWA `<head>` tags in `src/index.html`, plus Node 21+ `navigator` portability fix in `createChessNutsApp`).
- **2026-12-10 (PM):** Verified full test suite (`node --test tests/`: **61/61 PASS, 0 FAIL** in 252ms). Marked `CN-015` `DONE` and signed off **ChessNuts MVP v1.0**.
- **2026-12-10 (Chess Consultant):** Audited v1.0 `MVP_DRILLS` from an 800-Elo perspective and authored `docs/curriculum/opening-strategy-audit.md` — caught 3 real chess/pedagogical bugs (`cct_royal_fork` `safeAlt` walking into `Qe1#`, `reflex_mate_threat` player-side mismatch, missed-mate `safeAlts`) and delivered a user-selectable 2-tier opening curriculum (`<1000 Elo` Anti-Chaos vs `1000–1400 Elo` Club Repertoire) with 10 programmatically verified V1.1 opening drills. Queued V1.1 Sprint 4 (`CN-016`–`CN-018`).
- **2026-12-10 (All Teams — V1.1 Sprint 4):** Shipped `CN-016` (fixed v1.0 `safeAlts` bugs, integrated 10 verified two-tier opening drills in `src/data/mvpDrills.js`, added `openingTier` to `profileStore.js` + `src/app.js`, added automated Anti-Mate-in-1 `safeAlts` test guard), `CN-017` (accessible 2-pill Opening Tier switcher in `TrainHub` & `SettingsDrawer`), and `CN-018` (+54 EN/FR keys in `locales/{en,fr}.json` — 351 paths at 100% parity). Verified `node --test tests/`: **63/63 PASS, 0 FAIL**.
- **2026-12-10 (All Teams — V1.2 Sprint 5):** Shipped dedicated 5th bottom tab (`📖 Openings` / `Ouvertures`) with an Elo-calibrated Opening Library and multi-move line trainer (`CN-019`–`CN-022`): `docs/specs/08-openings-library-tab.md`, `docs/curriculum/openings-library.md` (6 openings, 12 multi-move lines, 31 verified player steps), `src/data/openingLibrary.js`, `src/drills/openingLineRunner.js`, `src/components/OpeningsLibraryView.js`, 5-tab `BottomTabBar.js`, `src/sw.js` (`chessnuts-pwa-v2`), and +160 bilingual keys in `locales/{en,fr}.json` (480 total paths at 100% parity). Verified `node --test tests/`: **69/69 PASS, 0 FAIL**.
- **2026-12-10 (Chess Consultant, Dev & Marketing):** Added **The Scotch Game / L'Écossaise** (`scotch_game`, `under_1000`, White, ECO `C45`) with 2 verified multi-move lines (`scotch_open_center` [3 moves], `scotch_kick_with_e5` [2 moves]) to `docs/curriculum/openings-library.md`, `src/data/openingLibrary.js`, `locales/{en,fr}.json` (504 total paths at 100% parity), and `tests/openingLibrary.test.js` (now **7 openings / 14 lines / 36 player steps**, balancing `<1000` to 2 White + 2 Black). Verified `node --test tests/`: **69/69 PASS, 0 FAIL**.
- **2026-12-10 (UI/UX & Dev — Dynamic Move Animations):** Added smooth FLIP piece-slide animations (`220ms`, castling Rook glide, drag-drop double-slide guard, `prefers-reduced-motion` support) in `src/components/ChessBoard.js`/`.css` and 2-phase paced player → opponent turn choreography (`initialPreFen` → leading opponent slide → player move slide → `420ms` beat → opponent reply slide → unlock / victory modal) in `src/drills/openingLineRunner.js` & `src/app.js`. Verified `node --test tests/`: **70/70 PASS, 0 FAIL**.
- **2026-12-10 (All Teams — V1.3 Sprint 6 Chessly-Lite Course Path):** Shipped `CN-023`–`CN-025`: `docs/curriculum/chessly-method-analysis.md`, `getOpeningCourse` in `src/data/openingLibrary.js`, `learn` (auto green coaching arrow) / `drill` / `quiz` (`+40 🌰` Acorn Chest, zero hints) modes + node-level persistence in `src/drills/openingLineRunner.js`, Chessly-inspired `src/components/OpeningCourseView.js`/`.css` (Chapters, collapsible Studies, winding 3D isometric diamond path, glowing `YOU ARE HERE` pill, `🎁` chest), `src/sw.js` (`chessnuts-pwa-v3`), and 13 new EN/FR `openings.course.*` keys in `locales/{en,fr}.json` (517 total paths at 100% parity). Verified `node --test tests/`: **73/73 PASS, 0 FAIL**.
- **2026-12-10 (All Teams — V1.4 Sprint 7 Full 5–6 Move Opening Depth):** Deepened all **7 openings / 14 lines** from 36 to **77 interactive player moves** (`7` Move-1 core lines × 6 moves starting from `INITIAL_FEN` + `7` branch lines × 5 moves) across `docs/curriculum/openings-library.md`, `src/data/openingLibrary.js`, `locales/{en,fr}.json` (`682/682` paths at 100% EN/FR parity, 0 brand-safety issues), and `tests/openingLibrary.test.js` (100% legal + Anti-Mate-in-1 verified). Verified `node --test tests/`: **73/73 PASS, 0 FAIL**.
- **2026-12-10 (All Teams — V1.5 Sprint 8 Chess.com Animations, Expanded Today Pool & 2-Chapter Openings):** Shipped `CN-029`–`CN-032`: Web Animations API overlay piece glide (`240ms`) + `animateBlunderMove` glide → coral `✕` → hold → glide-back in `src/components/ChessBoard.js`/`.css` & `src/app.js`; +10 verified Today drills (`src/data/mvpDrills.js` → **28 total drills**) with anti-repeat shuffle in `src/drills/dailySession.js`; +7 verified 5-move Chapter-2 opening lines (`src/data/openingLibrary.js` → **7 openings / 14 Chapters / 21 lines / 112 player moves**) with 2-Chapter `<` `>` navigation in `getOpeningCourse`; and +198 EN/FR keys in `locales/{en,fr}.json` (`880/880` paths at 100% parity). Verified `node --test tests/`: **73/73 PASS, 0 FAIL**.
