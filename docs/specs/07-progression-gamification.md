# Spec 07 — Acorn-to-Oak Progression, Daily Quests, Victory Modal & Visual Cosmetics

**Spec ID:** `07-progression-gamification`  
**Milestone:** Milestone 4 — Gamification: Acorn-to-Oak Progression & Streaks  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/`, `tests/`), UI/UX (`src/components/`, `src/theme/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

Gamification is what turns a good chess trainer into a daily habit. While `achievements.py` already defines strong primitives (4 Growth Stages, ChessNuts currency, Daily Nut-Quests, Blunder Jar, Shop, 16 Achievements), the current implementation misses three high-impact retention levers:
1. **No Session Victory Celebration Modal**: Finishing a drill silently drops the user back to text without a Duolingo-style celebratory summary (+XP, +🌰 Nuts, Streak Flame, Quest progress, Stage evolution).
2. **Cosmetics lack visual payoff**: Buying shop items (`glasses_gold`, `oak_crown`, `gm_cape`) only prints a text tag instead of visibly customizing the player's avatar frame or unlocking chessboard themes.
3. **Hidden Daily Quests on Mobile**: Daily Nut-Quests exist on Streamlit but are missing from the PWA Home screen.

This spec unifies the progression engine across platforms with visual, emotional rewards that make every 3-minute session feel genuinely gratifying.

---

## 2. User Stories

- **US-07.1 (Gratifying Session Finale):** As a player, when I finish my daily session or drill, I want a celebratory summary modal showing my accuracy, ChessNuts earned, streak flame lighting up, and animated XP progress toward my next Acorn-to-Oak stage.
- **US-07.2 (Acorn-to-Oak Evolution):** As a player under 1400 Elo, I want to watch my mascot visually evolve through 4 iconic stages (Acorn → Sprout → Sapling → Mighty Oak) with a dedicated Stage-Up celebration when I cross an XP threshold.
- **US-07.3 (Meaningful Shop Rewards):** As a player collecting `🌰 ChessNuts`, I want shop purchases to visibly upgrade my profile avatar frame/badge **or** unlock new chessboard themes (`oakWood`, `tealClub`) so spending currency feels exciting.
- **US-07.4 (Stress-Free Streak Protection):** As a casual learner, I want a warm daily streak system with an optional **Acorn Shield (Streak Freeze)** purchasable with ChessNuts so missing one busy day doesn't kill my motivation.

---

## 3. Core Mechanics & UX Specification

### 3.1 Acorn-to-Oak Growth Stages (`growthStages`)
Aligned directly with `growthStages` tokens in `src/theme/theme.js` and existing studio illustrations:

| Order | Stage ID | Illustration Asset | XP Threshold | Target Elo Band | Accent Token |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `acorn` | `stage_1_acorn.png` | `0 XP` | 0 – 600 Elo | `palette.wood[300]` |
| 2 | `sprout` | `stage_2_sprout.png` | `350 XP` | 600 – 900 Elo | `palette.forest[300]` |
| 3 | `sapling` | `stage_3_sapling.png` | `1000 XP` | 900 – 1200 Elo | `palette.teal[400]` |
| 4 | `mightyOak` | `stage_4_oak.png` | `2200 XP` | 1200 – 1400+ Elo | `palette.acorn[500]` |

### 3.2 Currency, XP & Blunder Jar Economy (`src/gamification/progressionEngine.js`)
- **Earn Rules:**
  - Correct C.C.T. / puzzle move (first try): `+15 XP`, `+10 🌰` (`+5 🌰` bonus if all 3 C.C.T. chips scanned)
  - 5s Blunder Reflex hit: `+12 XP`, `+8 🌰`, `+1 Blunder Jar` piece saved
  - Completed Daily Workout Session: `+50 XP`, `+30 🌰` completion bonus
  - Flawless drill (0 blunders): `+20 🌰` clean-sweep bonus
  - Mistake mastered in Review Queue: `+20 XP`, `+15 🌰`
  - Daily Nut-Quest completed: `+25 🌰` to `+30 🌰` (claimable with a satisfying bounce animation!)
- **Daily Streak & Acorn Shield:**
  - Completing **any** 1 drill or Daily Workout marks today's ISO date active and increments `streakCurrent`.
  - If a player misses 1 calendar day and owns an **Acorn Shield** (`streakFreezeCount > 0`), the shield auto-consumes on next launch with a supportive Coach Squirrel banner (*"Phew! Your Acorn Shield saved your 7-day streak!"*).

### 3.3 Session Victory Celebration Modal (`SessionCompleteModal`)
Triggered automatically at the end of a Daily Workout, Opening Study, or Mistake Revenge session:
1. **Header Celebration:** Confetti burst of oak leaves & golden acorns (CSS/Canvas particles, disabled under `prefers-reduced-motion`) + `sessionComplete` SFX + Coach Squirrel `happy` avatar.
2. **3 Stat Pills (Staggered Pop-In):**
   - Accuracy (`e.g., 92%`)
   - ChessNuts Earned (`+65 🌰` animated count-up)
   - Daily Streak (`🔥 5 days` lighting up in acorn gold)
3. **Animated XP Progress Bar:** Smoothly fills from `xpBefore` → `xpAfter` toward the next Acorn-to-Oak stage.
4. **Stage-Up Moment (Conditional):** If `stageAfter.order > stageBefore.order`, display a special reveal banner with the new stage artwork (`stage_2_sprout.png`, etc.) and celebratory Coach Squirrel message.
5. **Daily Quest Progress Teaser:** Highlights any quest newly completed (`"Claim +25 🌰"`).
6. **Primary CTA:** `"Back to Home"` + secondary `"Play Bonus Drill"`.

### 3.4 Visual Cosmetics & Unlockables Shop (`OakShop`)
Upgrades the legacy shop so every item produces a **visible or functional reward**:

| Item ID | Category | Cost (`🌰`) | Tangible Reward |
| :--- | :--- | :--- | :--- |
| `frame_classic` | Avatar Frame | `0` (Owned) | Warm wooden border around Acorn Pawn |
| `frame_gold_glasses` | Avatar Frame | `40` | Animated golden shimmer ring + Master Nutty pin overlay on Hero Card |
| `board_oak_wood` | Board Theme | `75` | Unlocks & applies `boardThemes.oakWood` chessboard style |
| `board_teal_club` | Board Theme | `110` | Unlocks & applies `boardThemes.tealClub` chessboard style |
| `frame_oak_crown` | Avatar Frame | `140` | Forest-green & gold leaf laurel frame around Hero Card |
| `acorn_shield` | Consumable | `50` | Adds `+1 Acorn Shield` (auto-protects daily streak for 1 missed day, max stack 2) |

### 3.5 Blunder Jar ("Pieces Saved This Week")
- Featured inside the `🌳 My Oak` tab as a charming visual jar card with Coach Squirrel: shows rolling 7-day count of pieces saved in 5s Reflex, C.C.T. drills, and Mistake Revenge sessions, reinforcing positive progress instead of punishing mistakes.

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/gamification/progressionEngine.js` (XP/stage calculation, ChessNuts ledger, Daily Nut-Quests tracker, streak + Acorn Shield auto-freeze logic, shop purchase/equip validation, achievement evaluator) and full unit test suite (including edge cases: midnight rollovers, stage-up transitions, insufficient funds, streak freeze consumption). |
| **UI/UX (`src/components/`, `src/theme/`)** | Build `SessionCompleteModal` (with lightweight oak-leaf confetti & animated counters), `OakProfileView` (4-stage gallery, Blunder Jar card, visual `OakShop`, achievement grid), and avatar frame overlays. |
| **Marketing (`locales/`)** | Author all `progression.*`, `quests.*`, `victory.*`, `shop.*`, `blunder_jar.*`, and `achievements.*` keys in `locales/en.json` and `locales/fr.json`. |

---

## 5. Required i18n Keys

### Already Referenced in `src/theme/theme.js`
- `progression.stage.acorn.title`, `progression.stage.sprout.title`, `progression.stage.sapling.title`, `progression.stage.mightyOak.title`

### New Keys Required from Marketing
- `progression.stage.{acorn|sprout|sapling|mightyOak}.{elo_range|goal}`
- `progression.streak.days_count`, `progression.streak.shield_saved_banner`, `progression.xp_to_next`
- `quests.pins_puzzles.title`, `quests.blunder_reflex.title`, `quests.opening_survival.title`, `quests.claim_cta`, `quests.claimed_badge`
- `victory.title_great`, `victory.title_flawless`, `victory.stat_accuracy`, `victory.stat_nuts`, `victory.stat_streak`, `victory.stage_up_banner`, `victory.cta_home`, `victory.cta_bonus`
- `blunder_jar.title`, `blunder_jar.subtitle`, `blunder_jar.coach_quote`
- `shop.title`, `shop.buy_cta`, `shop.equip_cta`, `shop.equipped_badge`, `shop.insufficient_nuts`
- `shop.items.{frame_classic|frame_gold_glasses|board_oak_wood|board_teal_club|frame_oak_crown|acorn_shield}.{name|desc}`
- `achievements.section_title`, `achievements.unlocked_badge`, `achievements.items.*`

---

## 6. Acceptance Criteria

- [ ] Completing any Daily Workout or drill opens `SessionCompleteModal` displaying accurate stats, ChessNuts earned, animated XP progress, and updated streak.
- [ ] Crossing a stage XP threshold (`350`, `1000`, `2200`) triggers a Stage-Up celebration and updates the Home Hero illustration immediately.
- [ ] Purchasing `board_oak_wood` or `board_teal_club` deducts ChessNuts once, unlocks the board theme in Settings, and applies it immediately when equipped.
- [ ] Purchasing an `acorn_shield` increments `streakFreezeCount` (capped at 2) and automatically preserves `streakCurrent` across a 1-day gap (verified by deterministic date unit tests).
- [ ] All 3 Daily Nut-Quests reset cleanly at local midnight, track live progress from drills, and allow 1-tap reward claiming on the Home screen.
