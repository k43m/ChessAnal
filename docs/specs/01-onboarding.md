# Spec 01 — First-Run Onboarding, Living Home Hero & 4-Tab Navigation

**Spec ID:** `01-onboarding`  
**Milestone:** Milestone 1 — Core Loop: Onboarding & Interactive Board  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/`, `tests/`), UI/UX (`src/components/`, `src/theme/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

Currently, first-time players land on a dense 5-tab setup panel with dropdowns, API keys, and zero storytelling—while ChessNuts' greatest visual assets (`logo.png`, `coach_nutty.png`, `stage_1_acorn.png`–`stage_4_oak.png`) are hidden inside secondary tabs.

This spec defines:
1. A **delightful, skippable 4-step Onboarding Flow** (using the copy already drafted in `locales/en.json` & `locales/fr.json`) that builds instant charm and personalizes the player's starting level and daily goal.
2. A **Living Home Hero ("Today" Screen)** that puts Acorn Pawn, Coach Squirrel, the daily streak, Daily Nut-Quests, and a single magnetic **"Start Today's 3-Min Session"** CTA front and center.
3. A **clean 4-tab mobile bottom navigation bar** replacing the cluttered 5-tab + 7-sub-button layout.

---

## 2. User Stories

- **US-01.1 (Instant Welcome):** As a new player, I want an upbeat, 30-second introduction to Coach Squirrel and Acorn Pawn so I immediately understand the goal (stop blundering, grow from Acorn to Mighty Oak) without feeling intimidated.
- **US-01.2 (Personalized Start):** As a player under 1400 Elo, I want to pick my approximate level and daily time budget (3, 5, or 10 min) so my drills feel tailored to me from day one.
- **US-01.3 (Frictionless Daily Entry):** As a returning player, I want to open the app and tap one prominent button to start my daily bite-sized session without navigating through menus or dropdowns.
- **US-01.4 (Thumb-Friendly Navigation):** As a mobile user, I want 4 clear bottom navigation tabs with large touch targets (`>= 48px`) so I can reach every feature effortlessly with one hand.

---

## 3. Core Mechanics & UX Specification

### 3.1 First-Run Onboarding Flow (4 Steps + Instant First Drill)
Triggered automatically only when `profile.onboardingCompleted === false`. Always shows a subtle `Skip` button (`onboarding.common.skip`), progress indicator (`onboarding.common.step_progress`), and a compact `EN | FR` pill in the top corner.

1. **Step 1 — Welcome & Meet the Squad**
   - Hero visual: Animated medallion ([logo.png](file:///d:/dev/ChessAnal/mobile/logo.png)) + Coach Squirrel greeting bubble (`onboarding.welcome.coach_greeting`).
   - Display `onboarding.welcome.eyebrow`, `onboarding.welcome.title`, `onboarding.welcome.subtitle`.
   - Compact dual-mascot card introducing **Master Nutty** (`coach_nutty.png`) and **The Rookie** (`stage_1_acorn.png`) using `onboarding.meet_the_team.*`.
   - Primary tactile CTA: `onboarding.welcome.cta_start`.

2. **Step 2 — Skill Check ("Where are you on the chess tree?")**
   - 4 large tappable cards (`min-height: 64px`) mapped to Elo bands:
     - `brand_new` → default drill difficulty `600`
     - `under_800` → default drill difficulty `800`
     - `800_to_1100` → default drill difficulty `1000`
     - `1100_to_1400` → default drill difficulty `1250`
   - Selecting a card highlights it with `palette.acorn[500]` border + bounce micro-animation and enables `onboarding.skill_check.cta_next`.

3. **Step 3 — Daily Goal Setup ("Pick your daily crunch")**
   - Coach Squirrel prompt (`onboarding.goal_setup.coach_prompt`) + 3 tactile option cards:
     - `casual` (3 min / day — 3 exercises)
     - `regular` (5 min / day — 5 exercises, pre-selected as recommended)
     - `serious` (10 min / day — 8 exercises)
   - Saves `profile.dailyGoalId` and `profile.dailyTargetMinutes`.

4. **Step 4 — Core Promise & Launch First Drill**
   - 3 visual pillar cards (`onboarding.core_promise.pillars.*`) styled with distinct accents:
     - `no_blunders` → Danger/Coral accent
     - `bite_sized` → Forest green accent
     - `grow_mighty` → Acorn gold accent
   - Primary CTA (`onboarding.core_promise.cta_start_first_drill`) marks `onboardingCompleted = true` and launches a **guided 1-move C.C.T. warm-up drill** accompanied by `onboarding.first_move_tip.*` so the player gets a dopamine hit within their first 60 seconds.

### 3.2 Living Home Hero ("Today" Screen)
Replaces the current setup wall as the default view for returning users:
- **Compact Top Bar:** Small ChessNuts emblem + live counters (`🔥 Streak`, `🌰 Nuts Balance`) + `⚙️ Settings` icon button.
- **Hero Mascot Card (Full-Width, Forest-to-Wood Gradient):**
  - Left: Large (`88×88px`) rounded portrait of the player's current growth stage (`stage_1_acorn.png` → `stage_4_oak.png`) with stage glow (`growthStages[id].glow`) and equipped cosmetic badge overlay.
  - Right: Stage title, Elo range, XP progress bar to next stage, and Coach Squirrel's dynamic daily tip speech bubble.
- **Primary Magnetic CTA (Tactile 3D Button, `shadows.tactilePrimary`, `min-height: 56px`):**
  - **"Start Today's Session (3 min)"** (adapts duration to `profile.dailyTargetMinutes`, shows completion state if daily workout is already done).
- **Daily Nut-Quests Strip (3 Compact Cards):**
  - Directly visible on Home (not buried in Trophies), showing live progress bars and `+25 🌰` / `+30 🌰` rewards.
- **Quick Launch Shelf (2 Cards below the fold):**
  - *Opening Path* (resume current chapter/study with 1 tap)
  - *5-Second Blunder Reflex* (jump straight into timed reflex mode)

### 3.3 Simplified 4-Tab Mobile Bottom Navigation
Fixed bottom tab bar on mobile (`padding-bottom: env(safe-area-inset-bottom)`, `min-height: 60px`, converts to clean top/side nav on desktop):

| Tab ID | Icon | i18n Key | Contents |
| :--- | :--- | :--- | :--- |
| `today` | 🏠 | `nav.today` | Living Home Hero, Daily 3-Min Session CTA, Daily Nut-Quests, Quick Resume |
| `train` | ⚡ | `nav.train` | Structured Opening Path, Anti-Blunder Academy (grouped into 3 clear tracks: *Blunder Radar*, *Tactics & Traps*, *Endgames*), and Free Sparring |
| `oak` | 🌳 | `nav.oak` | Acorn-to-Oak Evolution Showcase, Blunder Jar, Visual Cosmetics Shop, and Achievements |
| `review` | 🔁 | `nav.review` | Mistake Review Queue with live badge counter (unmastered errors) + 1-tap "Revenge Session" |

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/state/profileStore.js` (onboarding state, skill band → Elo mapping, daily goal persistence, active tab router) and unit tests for onboarding completion, skip behavior, and defaults. |
| **UI/UX (`src/components/`)** | Build `OnboardingFlow`, `HomeHeroCard`, `DailyWorkoutCta`, and `BottomTabBar` using `src/theme/theme.js` tokens (`touchTargets`, `shadows.tactilePrimary`, `growthStages`). |
| **Marketing (`locales/`)** | Add `nav.*` and `home.*` keys to `locales/en.json` and `locales/fr.json` (onboarding keys are already live in both files). |

---

## 5. Required i18n Keys

### Already Available in `locales/en.json` & `locales/fr.json`
- `onboarding.common.*` (`skip`, `back`, `continue`, `step_progress`)
- `onboarding.welcome.*`
- `onboarding.meet_the_team.*`
- `onboarding.skill_check.*`
- `onboarding.goal_setup.*`
- `onboarding.core_promise.*`
- `onboarding.first_move_tip.*`

### New Keys Required from Marketing
- `nav.today`, `nav.train`, `nav.oak`, `nav.review`
- `home.daily_session.cta_start` (e.g., `"Start Today's Session ({minutes} min)"`)
- `home.daily_session.cta_bonus` (e.g., `"Play a Bonus Session"`)
- `home.daily_session.completed_badge`
- `home.quests.section_title`
- `home.quick_launch.resume_opening`, `home.quick_launch.blunder_reflex`
- `home.coach_daily_greetings` (array of 5 short welcome-back lines from Coach Squirrel)

---

## 6. Acceptance Criteria

- [ ] New users see the 4-step Onboarding Flow on first launch and can either complete it or skip it cleanly.
- [ ] Selecting a skill band and daily goal persists across reloads and pre-configures default drill Elo and daily session length.
- [ ] Returning users land directly on the **Today** screen featuring their current Acorn Pawn stage illustration, XP progress bar, Daily Nut-Quests, and a prominent single primary CTA.
- [ ] All bottom navigation buttons and onboarding cards meet mobile touch-target minimums (`>= 48px` height).
- [ ] Zero technical controls (Stockfish path, API keys, Gist token, unlock-all checkbox) appear on the main `Today` screen.
- [ ] Onboarding flow and Home screen render cleanly at `360px` mobile width without horizontal overflow.
