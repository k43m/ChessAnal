# Spec 05 — Micro-Lesson Path, Starter Drill Pack & Unified App Shell Integration

**Spec ID:** `05-lessons-path`  
**Milestone:** Milestone 3 — Bite-Sized Lessons & Under-1400 Opening Survival  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/data/`, `src/app.js`, `tests/`), UI/UX (`src/components/`, `src/index.html`), Marketing (`locales/`)

---

## 1. Purpose & MVP Integration Goal

With core engines (`i18n`, `profileStore`, `sfxEngine`, `boardController`, `cctEngine`, `dailySession`, `progressionEngine`) and core UI components (`OnboardingFlow`, `HomeHeroCard`, `BottomTabBar`, `MascotCoachBar`, `ChessBoard`, `CctRadarBar`, `SessionProgressBar`, `SessionCompleteModal`, `SettingsDrawer`) now complete and tested, Sprint 3 wires everything into a **complete, playable bilingual ChessNuts web app** (`src/index.html` + `src/app.js`) backed by a verified starter drill pack and all 4 navigation tabs (`Today`, `Train`, `My Oak`, `Review`).

---

## 2. User Stories

- **US-05.1 (Zero-Friction Playable App):** As a player, I want to open `src/index.html`, complete or skip onboarding, tap **"Start Today's Session"**, play interactive C.C.T. / Reflex / Opening / Endgame drills with live Coach Squirrel reactions and sound effects, and celebrate with the Session Victory modal.
- **US-05.2 (3-Card Train Hub):** As a learner under 1400 Elo, I want the `⚡ Train` tab organized into 3 clean tracks (**Blunder Radar**, **Opening Survival**, **Skills Lab**) so I can jump straight into any practice mode in one tap.
- **US-05.3 (My Oak Growth & Cosmetics Hub):** As a player collecting `🌰 ChessNuts`, I want a dedicated `🌳 My Oak` tab showcasing my 4-stage Acorn-to-Oak evolution, weekly Blunder Jar, Visual Cosmetics Shop (buying/equipping frames, board themes, and Acorn Shields), and unlocked achievements.

---

## 3. Core Mechanics & Technical Specification

### 3.1 Verified Starter Drill Pack (`src/data/mvpDrills.js`)
Provides **10 legally verified, under-1400-calibrated chess positions** referencing i18n keys (zero hardcoded prose):

| Drill ID | Step Type | Focus | i18n Key Namespace |
| :--- | :--- | :--- | :--- |
| `cct_back_rank_mate` | `cct` | Back-rank checkmate scan | `drills.cct_back_rank_mate.*` |
| `cct_royal_fork` | `cct` | Knight fork winning the Queen | `drills.cct_royal_fork.*` |
| `cct_hanging_queen` | `cct` | Free hanging Queen capture | `drills.cct_hanging_queen.*` |
| `reflex_free_bishop` | `reflex` | 5s Reflex: spot undefended Bishop | `drills.reflex_free_bishop.*` |
| `reflex_mate_threat` | `reflex` | 5s Reflex: spot f7 mate square | `drills.reflex_mate_threat.*` |
| `reflex_trapped_rook` | `reflex` | 5s Reflex: spot hanging Rook | `drills.reflex_trapped_rook.*` |
| `opening_london_bf4` | `opening` | London System core setup (`Bf4`) | `drills.opening_london_bf4.*` |
| `opening_carokann_d5` | `opening` | Caro-Kann solid counter (`d5`) | `drills.opening_carokann_d5.*` |
| `endgame_ladder_mate` | `endgame` | Rook ladder checkmate finish | `drills.endgame_ladder_mate.*` |
| `endgame_pawn_promote` | `endgame` | Passed pawn promotion to Queen | `drills.endgame_pawn_promote.*` |

Each drill object follows a strict schema:
- `id`, `type` (`'cct' | 'reflex' | 'opening' | 'endgame'`), `eloBand`, `orientation` (`'white' | 'black'`), `fen`
- For move drills (`cct`, `opening`, `endgame`): `bestMoves` (array of UCI strings like `'e1e8'`), `safeAlts` (optional UCI array), `dangerArrow` (optional `{ from, to }`)
- For `reflex` drills: `preFen`, `opponentMove` (`{ from, to }`), `fen` (post-move), `targetSquare`
- i18n keys: `titleKey`, `promptKey`, `hintKey`, `explainBestKey`, `explainBlunderKey`

### 3.2 Unified App Shell & Controller (`src/index.html` + `src/app.js`)
- **Static Mount Contract (`src/index.html`):**
  - Clean mobile-first HTML5 shell importing `./components/components.css` and `<script type="module" src="./app.js"></script>`.
  - Semantic containers: `#cn-app-root`, `#cn-main-view`, `#cn-bottom-nav`, `#cn-modal-layer`, `#cn-drawer-layer`.
  - Default `assetBasePath`: `'../mobile/'` (resolves `logo.png`, `coach_nutty.png`, `stage_1_acorn.png`–`stage_4_oak.png`, `pieces/wood/*.png`) and loads `../locales/en.json` & `../locales/fr.json` via `fetch` (with clean error handling).
- **App Controller (`createChessNutsApp` in `src/app.js`):**
  - Wires `i18n`, `profileStore`, `sfxEngine`, `progressionEngine`, `mistakeQueue`, `boardController`, `cctEngine`, `dailySession`, and `applyThemeToDocument()`.
  - Routes cleanly between:
    1. `OnboardingFlow` (when `onboardingCompleted === false`)
    2. `Today` (`HomeHeroCard` + Acorn Shield toast banner if `shieldSavedBanner` active)
    3. `Train` (`TrainHub` 3-card launcher starting filtered sessions for Blunder Radar, Opening Survival, or Skills Lab)
    4. `Oak` (`OakProfileView` — 4-stage gallery, weekly Blunder Jar, Visual Cosmetics Shop with live buy/equip, and 8-badge Achievements grid)
    5. `Review` (`ReviewQueueView` — unmastered mistakes list + 1-tap "Revenge Session" launcher)
    6. Active Drill Overlay (`SessionProgressBar` + `MascotCoachBar` + `CctRadarBar` + `ChessBoard` + Hint/Next controls → `SessionCompleteModal`)
  - Live `SettingsDrawer` wired to locale switching (instant full re-render), dark/light mode, unlocked board themes, SFX toggle, and Unlock-All dev toggle.

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/data/mvpDrills.js`, `src/drills/mistakeQueue.js` (per Spec 06), `src/app.js` (`createChessNutsApp` + auto-boot in browser), and integration tests verifying every drill FEN/bestMove legality + full end-to-end session & progression loop. |
| **UI/UX (`src/components/`, `src/index.html`)** | Build `TrainHub`, `OakProfileView`, `ReviewQueueView` (+ CSS) in `src/components/`, update `src/components/index.js` & `components.css`, and create the playable `src/index.html` + `src/components/AppShell.css`. |
| **Marketing (`locales/`)** | Add all `drills.{id}.*`, `oak.*`, and `review.*` keys to `locales/en.json` and `locales/fr.json` with 100% EN/FR parity, playful Coach Squirrel tone, and zero brand-safety issues. |

---

## 5. Required i18n Keys

### New Keys Required from Marketing
- **Drill Pack (`drills.{id}.{title,prompt,hint,explain_best,explain_blunder}`)** for all 10 IDs listed in Section 3.1
- **My Oak View (`oak.*`):**
  - `oak.title`, `oak.stages_section_title`, `oak.current_stage_badge`, `oak.locked_stage_badge`, `oak.shields_count` (with `{count}`)
  - `oak.shop_section_subtitle`, `oak.frame_equipped_toast`
- **Train Hub CTAs (`train_hub.*`):**
  - `train_hub.title`, `train_hub.subtitle`, `train_hub.start_cta`
- **Review Queue (`review.*` — also shared with Spec 06):**
  - `review.title`, `review.subtitle`, `review.revenge_cta` (with `{count}`), `review.empty_title`, `review.empty_body`, `review.empty_cta`, `review.item_retry_cta`, `review.mastered_progress` (with `{done}` and `{total}`), `review.due_badge`

---

## 6. Acceptance Criteria

- [ ] Every drill in `src/data/mvpDrills.js` passes automated legality verification via `boardController.js` (valid FEN, legal `bestMoves`, legal `opponentMove` for reflex rounds).
- [ ] Opening `src/index.html` over a local HTTP server renders onboarding → Today → active drill → Victory Modal → My Oak Shop → Review Queue cleanly at `360px` mobile width and desktop.
- [ ] Switching language (`EN` ↔ `FR`) inside `SettingsDrawer` or `OnboardingFlow` updates all visible text across every tab immediately with zero unresolved keys.
- [ ] Buying and equipping `board_oak_wood` or `board_teal_club` in `OakProfileView` immediately unlocks and applies the board theme in `SettingsDrawer` and `ChessBoard`.
