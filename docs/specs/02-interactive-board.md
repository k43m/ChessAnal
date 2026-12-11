# Spec 02 — Interactive Chessboard, Live Coach Squirrel Bubble & Game Feel (SFX/Juice)

**Spec ID:** `02-interactive-board`  
**Milestone:** Milestone 1 — Core Loop: Onboarding & Interactive Board  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/`, `tests/`), UI/UX (`src/components/`, `src/theme/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

The interactive chessboard is where players spend 80% of their time. Today:
- Coach Squirrel disappears during drills, leaving only a dry `<p id="status">` line.
- There are zero lightweight sound effects (only heavy TTS voice synthesis), zero celebratory animations, and zero blunder feedback motion.
- The Academy board uses click-only interaction and flat green squares that clash with the warm wooden piece art.

This specification transforms the board into a **responsive, tactile, joyful Duolingo-style play space** with a live Coach Squirrel reaction bubble, Web Audio SFX, animated SVG coaching arrows, and unified drag-and-drop + tap-to-move interaction across every mode.

---

## 2. User Stories

- **US-02.1 (Live Mascot Coach):** As a player, I want Coach Squirrel ("Master Nutty") right above the board reacting visually (`idle`, `thinking`, `happy`, `shocked`) with witty speech bubbles whenever I play a brilliant move or make a blunder.
- **US-02.2 (Tactile & Responsive Controls):** As a mobile user, I want smooth tap-to-move and drag-and-drop with clear legal-move dots, wood piece animations, and generous square touch targets (`>= 40px`) in every game mode.
- **US-02.3 (Satisfying Audio & Visual Feedback):** As a player, I want crisp, zero-latency sound effects (wooden clack, capture snap, acorn crack chime on great moves, gentle boing on blunders) and subtle animations (board nudge on blunder, golden glow on brilliant moves) that make every move feel alive.
- **US-02.4 (Clear Visual Correction):** As a beginner, when I blunder, I want to see my wrong square highlighted in coral red, the best move drawn with a smooth forest-green arrow, and a stress-free one-tap retry.

---

## 3. Core Mechanics & UX Specification

### 3.1 Unified Chessboard Component (`ChessBoard`)
Used consistently across Opening Path, C.C.T. Drills, 5s Blunder Reflex, Survival Mode, and Mistake Review (no duplicate click-only boards):
- **Default Theme:** `boardThemes.woodland` (`#EFEAD8` / `#557E64`) with selectable `oakWood` and `tealClub` themes from `src/theme/theme.js`.
- **Input Modes:**
  - **Tap-to-move:** Tap source piece → highlights selected square (`boardHighlights.selectedSquare`) + legal move dots (`legalMoveDot`) & capture rings (`legalCaptureRing`). Tap destination to play.
  - **Pointer drag-and-drop:** Smooth floating piece ghost scaled `1.15x` above thumb offset so the player's finger never obscures the destination square.
  - **Promotion Popover:** Clean inline 4-piece selector (`Q`, `R`, `B`, `N`) anchored on the promotion file (never a browser `prompt()`).
- **SVG Tactical Overlay Layer:**
  - Animated hint/best-move arrow (`boardHighlights.hintArrow`, forest green).
  - Blunder danger arrow (`boardHighlights.blunderArrow`, coral red) showing why the blundered piece hangs or gets forked.
  - C.C.T. color-coded target badges when in C.C.T. highlight mode (Check = red, Capture = orange, Threat = teal).

### 3.2 Live Coach Squirrel Dialogue Bar (`MascotCoachBar`)
Always docked directly above the chessboard during active drills:
- **Layout:** `56×56px` circular/rounded-square portrait of `coach_nutty.png` inside a dynamic status ring + rounded speech bubble tail pointing to Coach Squirrel + optional compact `🔊` button to speak the line if TTS is enabled.
- **4 Expressive States** (directly bound to `mascotStates` in `src/theme/theme.js`):

| State | Trigger | Ring & Surface Token | Animation (`tokens.css`) | Dialogue Source |
| :--- | :--- | :--- | :--- | :--- |
| `idle` | Drill ready / waiting | Acorn gold (`palette.acorn[500]`) | `cn-mascot-idle` (gentle float) | Drill prompt / tip |
| `thinking` | Player pauses > 6s or taps Hint | Rich teal (`palette.teal[400]`) | `cn-mascot-thinking` (tilt pulse) | Hint explanation / C.C.T. cue |
| `happy` | Best move / brilliant move / drill solved | Forest green (`palette.forest[400]`) | `cn-mascot-happy` (energetic bounce) | Random non-repeating line from `mascot.reactions.brilliant` + move explanation |
| `shocked` | Blunder / hanging piece / timeout | Coral danger (`palette.feedback.danger`) | `cn-mascot-shocked` (quick shake) | Random non-repeating line from `mascot.reactions.blunder` + correction hint |

- **Badge Micro-Indicator:** Small floating emotion icon on the avatar corner (`✨` for `happy`, `😱` for `shocked`, `🔍` for `thinking`) for instant visual readability even before reading text.

### 3.3 Web Audio SFX Engine (`src/audio/sfxEngine.js`)
Zero external MP3 bloat, zero network latency, synthesized via Web Audio API (respects `settings.audio.sfx` toggle and `prefers-reduced-motion` for visuals):
- `move`: Soft warm wooden tap (low-pass filtered noise burst + subtle wood resonance).
- `capture`: Crisp double-tap wood snap.
- `check`: Bright alert wooden chime.
- `brilliant`: Cheerful ascending 2-note marimba/acorn chime (`C5 → G5`).
- `blunder`: Playful, non-punishing descending wooden "bonk" (`E4 → C4`).
- `levelUp` / `sessionComplete`: Warm 4-note woodland fanfare.

### 3.4 Micro-Interactions & Motion ("Juice")
- **Blunder feedback:** Brief horizontal micro-shake (`220ms`, `±4px`) on the destination square + coral flash + Coach Squirrel enters `shocked` state.
- **Brilliant / Correct move feedback:** Brief teal/forest shimmer on destination square + floating `+10 🌰` pill rising smoothly above the board (`500ms`) + Coach Squirrel enters `happy` state.
- **Reduced Motion Compliance:** When `prefers-reduced-motion: reduce` is active, replace shakes and bounces with crisp opacity/border transitions.

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/chess/boardController.js` (legal move validation, FEN state machine, promotion handling, hint/arrow payloads, move classification → mascot state mapper), `src/audio/sfxEngine.js`, and unit tests covering legal/illegal moves, promotions, and reaction state transitions. |
| **UI/UX (`src/components/`, `src/theme/`)** | Build `ChessBoard` (drag + tap + SVG arrows), `MascotCoachBar` with all 4 animated `mascotStates`, and floating `+🌰` reward badge. |
| **Marketing (`locales/`)** | Supply `mascot.state.*` labels, board UI action labels (`board.hint`, `board.retry`, `board.next`, `board.quit`, `board.promote_prompt`), and 6 short `mascot.reactions.thinking` hint-intro lines (EN + FR). |

---

## 5. Required i18n Keys

### Already Available in `locales/en.json` & `locales/fr.json`
- `mascot.names.coach_squirrel`, `mascot.names.acorn_pawn`
- `mascot.reactions.blunder` (10 lines)
- `mascot.reactions.brilliant` (10 lines)

### New Keys Required from Marketing
- `mascot.state.idle`, `mascot.state.happy`, `mascot.state.shocked`, `mascot.state.thinking` *(referenced by `src/theme/theme.js`)*
- `mascot.reactions.thinking` (array of 6 short hint-intro lines)
- `board.hint`, `board.retry`, `board.next`, `board.quit`, `board.continue`
- `board.promote_prompt`
- `board.aria_label`

---

## 6. Acceptance Criteria

- [ ] A single unified `ChessBoard` component supports both tap-to-move and pointer drag-and-drop across all drill modes with `>= 40px` square touch targets on 360px mobile screens.
- [ ] Every blunder triggers `shocked` state on `MascotCoachBar`, displays a non-repeating line from `mascot.reactions.blunder`, highlights the wrong square, and draws the best-move arrow.
- [ ] Every correct/brilliant move triggers `happy` state, plays the `brilliant` Web Audio SFX (when SFX is enabled), and displays a non-repeating line from `mascot.reactions.brilliant`.
- [ ] SFX engine initializes safely after first user gesture without console errors and respects the mute toggle.
- [ ] All animations gracefully degrade when `prefers-reduced-motion: reduce` is enabled.
