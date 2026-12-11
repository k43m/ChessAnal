# Spec 06 — Under-1400 Opening Survival & Mistake Review Queue

**Spec ID:** `06-opening-survival`  
**Milestone:** Milestone 3 — Bite-Sized Lessons & Under-1400 Opening Survival  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/drills/`, `tests/`), UI/UX (`src/components/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

Under 1400 Elo, players repeatedly fall into the same handful of early-game traps and forget corrections after a single puzzle. A dedicated **Mistake Review Queue** ("Revenge Queue") turns every blunder from any mode (Daily Workout, C.C.T. Drills, 5s Reflex, Opening Survival) into a bite-sized spaced-repetition comeback with a clear badge counter on the `🔁 Review` tab.

---

## 2. User Stories

- **US-06.1 (Automatic Mistake Capture):** As a player, whenever I blunder in any drill or miss a 5s Blunder Reflex target, I want that exact position saved automatically to my Mistake Review Queue so I can conquer it later.
- **US-06.2 (One-Tap Revenge Session):** As a returning player seeing a badge on the `🔁 Review` tab, I want to tap **"Start Revenge Session"** to replay my due mistakes cleanly and earn `+20 XP` and `+15 🌰` per mastered position.
- **US-06.3 (Spaced Repetition Mastery):** As a learner, I want a mistake to require **2 clean first-try solves** before graduating as Mastered, ensuring the pattern actually sticks.

---

## 3. Core Mechanics & Technical Specification

### 3.1 Mistake Review Queue (`src/drills/mistakeQueue.js`)
- **Storage Key:** `chessnuts_mistake_queue` (JSON array of mistake entries persisted via `storage`).
- **Entry Schema:**
  ```js
  {
    id,               // Drill ID or deterministic key (e.g., `${drillId}` or `fen:${fen}`)
    drillId,          // Source drill ID from mvpDrills or custom drill
    type,             // 'cct' | 'reflex' | 'opening' | 'endgame'
    fen,              // Position FEN
    orientation,      // 'white' | 'black'
    bestMoves,        // Array of winning UCI moves (or targetSquare for reflex)
    targetSquare,     // Optional for reflex items
    titleKey,         // i18n title key
    promptKey,        // i18n prompt key
    hintKey,          // i18n hint key
    explainBestKey,   // i18n explanation key
    explainBlunderKey,// i18n blunder explanation key
    wrongMove,        // Last blunder move played (e.g., 'd1d5')
    mistakeCount,     // Total times missed
    cleanStreak,      // Consecutive clean first-try solves (0..2)
    mastered,         // boolean (true once cleanStreak >= 2)
    addedAt,          // ISO date string
    dueDate,          // Local YYYY-MM-DD date string when next due
    lastReviewedAt,   // ISO date string | null
  }
  ```
- **Spaced-Repetition Rules:**
  - `recordMistake(item)`: adds new entry (`cleanStreak = 0`, `mastered = false`, `dueDate = today`) or updates existing entry (`mistakeCount += 1`, resets `cleanStreak = 0`, `mastered = false`, `dueDate = today`).
  - `recordReviewOutcome(id, { cleanFirstTry })`:
    - If `cleanFirstTry === true`: `cleanStreak += 1`.
      - When `cleanStreak === 1`: `dueDate = today + 1 day` (returns `{ mastered: false, cleanStreak: 1 }`).
      - When `cleanStreak >= 2`: `mastered = true` (returns `{ mastered: true, cleanStreak: 2 }`, eligible for `+20 XP` / `+15 🌰` Mastery reward via `progressionEngine.recordMistakeMastered()`).
    - If `cleanFirstTry === false`: resets `cleanStreak = 0`, `mistakeCount += 1`, `dueDate = today`.
  - `getDueItems()` returns all non-mastered entries sorted by `dueDate` ascending then `mistakeCount` descending (optionally `includeUpcoming` for immediate manual retry in the Review tab).
  - `getUnmasteredCount()` drives the live badge counter on `BottomTabBar` (`reviewCount`).
  - Reactive `subscribe(listener)` support.

### 3.2 Review Queue UI (`ReviewQueueView`)
- **Empty State:** Celebratory Coach Squirrel `happy` card (`review.empty_title`, `review.empty_body`, CTA `review.empty_cta` jumping to Today/Train).
- **Populated State:**
  - Header with live count + prominent tactile 3D CTA (`review.revenge_cta` with `{count}`) launching a Revenge Session directly through `DailySessionRunner`.
  - Clean card list of unmastered mistakes showing: step-type badge, drill title (`titleKey`), mastery progress pill (`review.mastered_progress` e.g. `"1/2"`), due badge (`review.due_badge`), and 1-tap `review.item_retry_cta` button.

---

## 4. Acceptance Criteria

- [ ] Blundering in any drill automatically inserts or updates the entry in `mistakeQueue` and increments the `BottomTabBar` `reviewCount` badge.
- [ ] Solving a queued mistake cleanly on the first try increments `cleanStreak` (`0 → 1 → 2`), schedules a 1-day interval on solve #1, and marks it `mastered = true` on solve #2.
- [ ] Failing during review resets `cleanStreak` to `0` and keeps the item due immediately.
- [ ] Completing a Revenge Session awards Mastery rewards via `progressionEngine.recordMistakeMastered()` and decrements `reviewCount`.
- [ ] All mistake queue logic is verified by deterministic unit tests in `tests/mistakeQueue.test.js`.
