# Spec 03 — C.C.T. Anti-Blunder Drills & 3-Minute Daily Workout Loop

**Spec ID:** `03-cct-drills`  
**Milestone:** Milestone 2 — Anti-Blunder Core: C.C.T. Drills & Blunder Radar  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/`, `tests/`), UI/UX (`src/components/`, `src/theme/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

Under 1400 Elo, 80%+ of games are decided by 1-move blunders (hanging pieces, missed forks, back-rank mates). While the existing prototype already contains great drills (*5s Blunder Check*, *C.C.T. Checklist*, *Save the Furniture*, *Schoolyard Traps*, *Opening Survival*), they are scattered across 7 separate sub-buttons—causing decision fatigue.

This spec packages ChessNuts' signature anti-blunder training into:
1. A **frictionless 3-Minute Daily Workout** (one tap from the Home Hero that seamlessly chains 3–5 curated bite-sized drills into a Duolingo-style session with a top progress bar).
2. A **guided C.C.T. (Checks, Captures, Threats) Interactive Drill** where players visually scan and tag candidate moves/threats before playing, training the exact mental habit that stops blunders.
3. **Instant-Retry Blunder Radar Feedback** that turns every mistake into an encouraging, zero-stress learning moment and logs it to the Mistake Review Queue.

---

## 2. User Stories

- **US-03.1 (One-Tap Daily Session):** As a busy casual player, I want to tap **"Start Today's Session"** and play a crisp 3-minute mix of anti-blunder reflexes, C.C.T. tactics, and opening survival without manually picking settings.
- **US-03.2 (Active C.C.T. Habit Building):** As a player under 1400 Elo, I want interactive **Checks, Captures, and Threats** chips above the board that help me scan every critical move before I commit, so the checklist becomes automatic in real games.
- **US-03.3 (5-Second Blunder Reflex):** As a player who hangs pieces under time pressure, I want a thrilling 5-second visual reflex drill where I tap the threatened/hanging piece before the timer bar runs out.
- **US-03.4 (Blunder Radar Retry Loop):** As a learner, when I miss a move, I want immediate visual feedback (why it failed + Coach Squirrel reaction) and the chance to replay the winning move right away, while automatically saving the position to my Review Queue.

---

## 3. Core Mechanics & UX Specification

### 3.1 The 3-Minute Daily Workout Session (`DailySessionRunner`)
A Duolingo-style guided playlist generated dynamically from the player's Elo band, Mistake Queue, and active opening:
- **Session Size** (driven by onboarding `dailyGoalId`):
  - `casual` (3 min): **4 items** = 1× *5s Blunder Reflex* + 1× *C.C.T. Tactical Scan* + 1× *Opening Survival / Trap* + 1× *Mistake Revenge* (or bonus *Save the Piece* if queue is empty).
  - `regular` (5 min): **6 items** (adds 1× *C.C.T. Tactical Scan* + 1× *Essential Endgame*).
  - `serious` (10 min): **9 items** (expanded mix across all pillars).
- **Session HUD:**
  - Top horizontal progress bar (`0% → 100%`) filling smoothly with forest-green-to-acorn-gold gradient after each solved step.
  - Compact combo counter (`🔥 3x Streak`) that pulses when the player solves consecutive items on the first try.
  - Quit confirmation guard only when `completedCount > 0` to prevent accidental progress loss.

### 3.2 Interactive C.C.T. Drill Mechanic (`CctDrillEngine`)
Upgrades the passive checkboxes in the legacy prototype into an active, color-coded visual drill using `cctTokens` from `src/theme/theme.js`:
- **3 Interactive Scan Chips** (`min-height: 44px`, tactile pills):
  - **C — Checks** (`cctTokens.check`, coral red): Tapping shows/counts forcing checks or lets the player toggle their scan check.
  - **C — Captures** (`cctTokens.capture`, warm squirrel orange): Highlights/tracks candidate captures & hanging pieces.
  - **T — Threats** (`cctTokens.threat`, rich teal): Highlights/tracks the opponent's immediate threat after their last move.
- **Two Modes:**
  1. **Guided Mode (Default for < 1000 Elo):** Tapping any C.C.T. chip gently spotlights relevant squares on the board (non-spoiler tactical radar) and marks the chip checked, rewarding `+5 🌰` bonus when all 3 are scanned before solving cleanly.
  2. **Solo Mode (1000–1400 Elo):** Chips act as a quick self-check toggle without square spotlights unless the player requests a Hint.
- **Move Classification (`evaluateDrillMove`):**
  - `brilliant` / `best`: Matches the puzzle's optimal move(s) on first try → `happy` mascot reaction + `+15 🌰` + advance step.
  - `good_alt`: Legal safe move that does not blunder (within `< 100cp` or whitelisted safe alternatives) → encouraging prompt *"Safe move, but there's an even sharper tactic!"* + free retry.
  - `blunder`: Drops material, misses a forced mate, or ignores an immediate threat → `shocked` mascot reaction + danger arrow explaining the punishment + instant retry + adds position to `mistakeQueue`.

### 3.3 5-Second Blunder Reflex (`BlunderReflexMode`)
Preserves and polishes the most addictive mechanic from `academy_ui.js`:
- **Pre-round state:** Shows board *before* opponent's move with a crisp `"Start 5s Timer"` CTA (auto-starts smoothly on round 2+ after a 600ms beat so flow feels snappy).
- **Playing state:** Opponent piece animates to its square, 60fps progress bar depletes smoothly from forest green → acorn gold → urgent coral (`< 35%`), player taps the hanging piece or mating square.
- **Outcome:**
  - **Hit (`<= 5.0s`):** Green square pulse, reaction time pill (`⚡ 1.42s!`), Coach Squirrel `happy` reaction, increments *Blunder Jar* (`piecesSaved + 1`).
  - **Miss / Timeout:** Golden highlight reveals the missed target square, Coach Squirrel `shocked` reaction with 1-sentence plain-language explanation, logs to Mistake Queue.

### 3.4 Simplified Train Tab Grouping (Replacing 7 Flat Buttons)
Inside the `⚡ Train` tab, group all standalone practice modes into **3 clear, scannable cards** instead of 7 cramped pills:
1. **Blunder Radar** — *5s Blunder Reflex* + *C.C.T. Tactical Drills* + *Save the Piece*
2. **Opening Survival** — *Guided Opening Path* (London, Caro-Kann, Slav, Italian, etc.) + *Schoolyard Traps*
3. **Skills Lab** — *Essential Endgames*, *Blind Eval*, and *Free Sparring*

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/drills/dailySession.js` (playlist generator + progress state), `src/drills/cctEngine.js` (C.C.T. candidate move tagging: `findChecks`, `findCaptures`, `findImmediateThreats`, move evaluation, Blunder Radar logging), `src/drills/blunderReflex.js`, and comprehensive unit tests using `chess.js`. |
| **UI/UX (`src/components/`)** | Build `SessionProgressBar`, `CctRadarBar` (consuming `cctTokens`), `BlunderReflexTimer`, and the 3-card `TrainHub` layout. |
| **Marketing (`locales/`)** | Author `cct.*`, `session.*`, `reflex.*`, and `train_hub.*` keys in `locales/en.json` and `locales/fr.json` with punchy, encouraging copy. |

---

## 5. Required i18n Keys

### Already Referenced in `src/theme/theme.js`
- `cct.checks.label`, `cct.captures.label`, `cct.threats.label`

### New Keys Required from Marketing
- `cct.prompt`, `cct.scan_bonus`, `cct.guided_hint_check`, `cct.guided_hint_capture`, `cct.guided_hint_threat`
- `session.header_title`, `session.combo_badge`, `session.quit_confirm_title`, `session.quit_confirm_body`
- `session.step_types.reflex`, `session.step_types.cct`, `session.step_types.opening`, `session.step_types.revenge`, `session.step_types.endgame`
- `reflex.title`, `reflex.ready_prompt`, `reflex.cta_start`, `reflex.hit_banner`, `reflex.miss_banner`, `reflex.timeout_banner`
- `train_hub.blunder_radar.title`, `train_hub.blunder_radar.desc`
- `train_hub.opening_survival.title`, `train_hub.opening_survival.desc`
- `train_hub.skills_lab.title`, `train_hub.skills_lab.desc`

---

## 6. Acceptance Criteria

- [ ] `DailySessionRunner` generates a balanced 4/6/9-item workout matching the player's `dailyGoalId` and pulls due items from the Mistake Queue when available.
- [ ] `cctEngine` accurately detects legal checks, captures, and opponent hanging-piece threats for any valid FEN (verified by unit tests in `tests/`).
- [ ] Blundering in any drill triggers immediate visual correction (arrow + Coach Squirrel `shocked` bubble), allows instant retry, and persists the position into the Mistake Review Queue.
- [ ] 5-Second Blunder Reflex timer runs smoothly at 60fps, transitions to urgent red under 35% time remaining, and increments the player's Blunder Jar counter upon a hit.
- [ ] `Train` tab replaces the 7 flat sub-buttons with 3 clear category cards that remain clean and uncluttered on 360px viewports.
