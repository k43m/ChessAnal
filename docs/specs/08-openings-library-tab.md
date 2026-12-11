# Spec 08 — Dedicated Openings Library Tab & Multi-Move Line Trainer

**Spec ID:** `08-openings-library-tab`  
**Milestone:** V1.2 — Elo-Calibrated Opening Library  
**Status:** Ready for Implementation  
**Target Audience:** Chess players under 1400 Elo (split cleanly into `<1000 Elo` and `1000–1400 Elo`)  
**Primary Owners:** Chess Consultant (`docs/curriculum/`), Dev (`src/data/`, `src/drills/`, `src/app.js`, `tests/`), UI/UX (`src/components/`), Marketing (`locales/`)

---

## 1. Purpose & Player Value

Players under 1400 Elo want a dedicated place in the bottom navigation bar to browse and practice **practical openings tailored to their actual Elo**, without wading through 20-move Grandmaster theory.

This spec adds:
1. A **5th Bottom Navigation Tab: `📖 Openings` (`nav.openings`)** alongside `Today`, `Train`, `My Oak`, and `Review`.
2. An **Elo-Calibrated Opening Library (`OpeningsLibraryView`)** with clean filters:
   - **Elo Tier Switcher:** `<1000 Anti-Chaos` vs. `1000–1400 Repertoire` (synced with `profileStore.openingTier`!).
   - **Color Filter:** `All` | `White` | `Black`.
   - **Opening Cards:** Color badge (White/Black), Elo tag, short plain-language pitch, mastery progress bar (`e.g., 2/3 lines mastered`), and a tactile `"Practice"` CTA.
3. A **Multi-Move Guided Line Runner (`src/drills/openingLineRunner.js`)** so practicing an opening plays realistic opponent moves automatically and coaches the player through 2–4 key moves per line (with `MascotCoachBar` explanations, best-move hint arrows on blunders, instant retry, Mistake Queue logging, and XP/Nuts rewards).

---

## 2. User Stories

- **US-08.1 (Dedicated Bottom Tab):** As a player, I want an **Openings** tab right in the bottom bar so I can jump straight into opening practice in one tap on mobile (`360px` safe, `>= 48px` touch targets).
- **US-08.2 (Elo-Appropriate Repertoire):** As an 800-Elo player, I want to see openings that actually match what I face (`<1000 Anti-Chaos`: Italian Game, Anti-Scholar's Defense, Fried Liver Defense, Anti-Chaos `1. d4`), while being able to switch to `1000–1400 Repertoire` (London System, Caro-Kann, Queen's Gambit / Slav) anytime.
- **US-08.3 (Multi-Move Interactive Lines):** As a learner, I want to play through short, realistic 2-to-4-move sequences where the app plays my opponent's typical replies and Coach Squirrel explains *why* each move works—not just 1 static click.
- **US-08.4 (Mastery Tracking):** As a returning player, I want each opening card to remember which lines I've mastered (`localStorage`) so I can track my repertoire progress over time.

---

## 3. Core Mechanics & Technical Specification

### 3.1 5-Tab Bottom Navigation (`BottomTabBar` & `profileStore`)
Update `NAV_TABS` to 5 tabs:

| Tab ID | Icon | i18n Key | Role |
| :--- | :--- | :--- | :--- |
| `today` | 🏠 | `nav.today` | Living Home Hero, Daily Session, Daily Nut-Quests |
| `train` | ⚡ | `nav.train` | Blunder Radar, Opening Survival, Skills Lab |
| `openings` | 📖 | `nav.openings` | **NEW:** Elo-Calibrated Opening Library & Multi-Move Line Trainer |
| `oak` | 🌳 | `nav.oak` | Acorn-to-Oak Evolution, Blunder Jar, Visual Shop, Badges |
| `review` | 🔁 | `nav.review` | Spaced-Repetition Mistake Review Queue (with live unread badge) |

- At `360px` width, 5 equal tabs = `~68–72px` each with `min-height: 48px`, `font-size: 0.68rem`, zero horizontal overflow.

### 3.2 Opening Library Data Schema (`src/data/openingLibrary.js`)
Populated strictly from the Chess Consultant's verified curriculum (`docs/curriculum/openings-library.md`):
- **6 Openings total** (`3` for `under_1000`, `3` for `1000_to_1400`, covering both White & Black).
- Each opening contains **2–3 playable lines** (total 12–18 lines), every move legally verified against `src/chess/boardController.js`:
  ```js
  {
    id: 'italian_starter',
    tier: 'under_1000',        // 'under_1000' | '1000_to_1400'
    side: 'white',             // 'white' | 'black'
    eloRange: '600–1000',
    eco: 'C50',
    titleKey: 'openings.items.italian_starter.title',
    taglineKey: 'openings.items.italian_starter.tagline',
    lines: [
      {
        id: 'italian_castle_safe',
        nameKey: 'openings.lines.italian_castle_safe.name',
        startFen: '...',       // Starting FEN (standard initial FEN or setup FEN)
        steps: [
          // Opponent auto-moves (if opponent moves first) or player moves:
          { actor: 'opponent', move: 'e7e5' },
          {
            actor: 'player',
            bestMoves: ['e1g1'],
            safeAlts: ['d2d3'],
            promptKey: 'openings.lines.italian_castle_safe.step1_prompt',
            hintKey: 'openings.lines.italian_castle_safe.step1_hint',
            explainBestKey: 'openings.lines.italian_castle_safe.step1_best',
            explainBlunderKey: 'openings.lines.italian_castle_safe.step1_blunder',
          },
        ],
      },
    ],
  }
  ```

### 3.3 Multi-Move Line Runner & Mastery Store (`src/drills/openingLineRunner.js`)
- `createOpeningLineRunner({ opening, line })`:
  - Loads `line.startFen` into `boardController`.
  - Automatically advances through any leading `actor: 'opponent'` steps, recording `lastMove` so the board highlights the opponent's move.
  - Exposes `submitPlayerMove({ from, to, promotion })`:
    - Matches `bestMoves` → advances move on board, plays any subsequent opponent reply move(s) until the next player step or `completed: true`! Returns `{ outcome: 'best', mascotState: 'happy', completed, nextStep, lastMove, explainKey }`.
    - Matches `safeAlts` → free retry (`outcome: 'good_alt'`, `mascotState: 'thinking'`, does not advance).
    - Otherwise → blunder (`outcome: 'blunder'`, `mascotState: 'shocked'`, best-move green hint arrow `{ from, to }`, logs blunder flag for the line, instant retry).
- `createOpeningProgressStore({ storage })` persisted under `chessnuts_opening_progress`:
  - Tracks mastered line IDs per opening (`markLineMastered(openingId, lineId)`), `getOpeningMastery(opening)` → `{ masteredCount, totalCount, percent }`, and `subscribe(listener)`.

### 3.4 Openings Library View (`src/components/OpeningsLibraryView.js` & `.css`)
- Factory `createOpeningsLibraryView({ container, t, openingTier, sideFilter = 'all', openings, masteryMap, onTierChange, onSideFilterChange, onPracticeOpening, onPracticeLine })`.
- Layout:
  - Header (`openings.title`, `openings.subtitle`).
  - **2-Pill Elo Tier Switcher** (`<1000 Anti-Chaos` | `1000–1400 Repertoire`, synced with `profileStore.openingTier`).
  - **3-Pill Color Filter** (`openings.filter.all` | `openings.filter.white` | `openings.filter.black`, `>= 44px`).
  - **Opening Cards:**
    - White/Black side pill (`openings.side.white` / `openings.side.black`) + Elo pill (`600–1000` / `1000–1400`)
    - Opening title & tagline (`openings.items.{id}.*`)
    - Mastery progress bar (`openings.mastery_progress` with `{done}` / `{total}`)
    - Compact expandable/visible line pills showing checkmarks (`✓`) on mastered lines, plus a prominent tactile `"Practice"` CTA (`openings.practice_cta`) that launches the next unmastered line (or replays the opening).

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Chess Consultant (`docs/curriculum/`)** | Author `docs/curriculum/openings-library.md` with 6 Elo-calibrated openings (3 `under_1000`, 3 `1000_to_1400`), 2–3 multi-move lines each, 100% verified against `boardController.js`, with plain-English GothamChess explanations. |
| **Dev (`src/`, `tests/`)** | Add `'openings'` to `NAV_TABS` in `profileStore.js`, implement `src/data/openingLibrary.js`, `src/drills/openingLineRunner.js`, wire the `openings` tab & interactive multi-move line session into `src/app.js`, update `src/sw.js` precache list, and add full unit + legality + anti-mate-in-1 tests in `tests/openingLibrary.test.js`. |
| **UI/UX (`src/components/`)** | Add `'openings'` tab to `BottomTabBar.js`/`.css` (5-tab `360px`-safe layout), build `OpeningsLibraryView.js`/`.css`, export in `index.js` & `components.css`. |
| **Marketing (`locales/`)** | Add `nav.openings`, `openings.*` UI keys, and all bilingual opening titles, taglines, line names, and step explanations to `locales/en.json` and `locales/fr.json` at 100% parity. |

---

## 5. Required i18n Keys

- `nav.openings` (`"Openings"` / `"Ouvertures"`)
- `openings.title`, `openings.subtitle`
- `openings.filter.all`, `openings.filter.white`, `openings.filter.black`
- `openings.side.white`, `openings.side.black`
- `openings.mastery_progress` (`"{done}/{total} lines mastered"` / `"{done}/{total} lignes maîtrisées"`)
- `openings.practice_cta` (`"Practice"` / `"S'entraîner"`), `openings.replay_cta` (`"Replay"` / `"Rejouer"`), `openings.step_counter` (`"Move {current} of {total}"` / `"Coup {current} sur {total}"`)
- `openings.items.{openingId}.{title, tagline}`
- `openings.lines.{lineId}.{name, step1_prompt, step1_hint, step1_best, step1_blunder, ...}`

---

## 6. Acceptance Criteria

- [ ] `BottomTabBar` displays all 5 tabs (`Today`, `Train`, `Openings`, `My Oak`, `Review`) cleanly at `360px` width with `>= 48px` touch targets and zero horizontal overflow.
- [ ] Switching Elo tier (`<1000` ↔ `1000–1400`) in `OpeningsLibraryView` syncs with `profileStore.openingTier` (also reflected in `TrainHub` and `SettingsDrawer`).
- [ ] Every opening line in `src/data/openingLibrary.js` passes automated move-by-move legality verification AND anti-mate-in-1 `safeAlts` checks.
- [ ] Playing through a multi-move line auto-plays opponent replies, highlights `lastMove`, rewards XP/Nuts on completion, persists line mastery in `chessnuts_opening_progress`, and opens `SessionCompleteModal`.
- [ ] All `src/sw.js` precache checks and 100% EN/FR parity tests pass.

