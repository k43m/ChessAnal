# ChessNuts — UI/UX Theme Audit & Dev Remediation Brief

**Date:** 2026-12-09  
**Prepared by:** UI/UX Designer  
**Target Owner:** Lead Developer (`src/`, existing Streamlit & Mobile PWA surfaces)  
**Reference Theme Source of Truth:** `src/theme/tokens.css`, `src/theme/theme.js`, `src/theme/tokens.json`

---

## Objective

Bring all existing UI surfaces (Mobile PWA, Streamlit app, embedded chessboard, and course/academy modules) into alignment with the **ChessNuts** visual identity (**Warm Wood**, **Deep Forest Green**, **Rich Teal**, **Acorn Gold**) matching **Acorn Pawn ("The Rookie")** and **Coach Squirrel ("Master Nutty")**, and remove legacy styling, hardcoded strings, and pre-rebrand identifiers.

---

## P0 — Palette & Visual Token Deviations

### 1. Remove Duplicate & Conflicting Legacy CSS in `mobile/style.css`
- **Issue:** Lines `1` and `3` define two duplicate legacy `:root` blocks using old lime/slate colors (`--bg: #101a19`, `--accent: #cae66a`, `--tile-dark: #74917e`) before line `36` overrides them.
- **Issue:** Input controls still hardcode the legacy `#101a19` slate-teal background:
  - `.text-input` (`mobile/style.css:208`)
  - `.voice-controls input[type="password"], .voice-controls input[type="text"]` (`mobile/style.css:226`)
- **Issue:** Rules `.cn-hero-row` through `.cn-lesson-list` are duplicated identically (`mobile/style.css:53-76` and `mobile/style.css:231-254`).
- **Action:** Load `src/theme/tokens.css` as the single base stylesheet, remove duplicate `:root` and `.cn-*` blocks, and map all surfaces/inputs to `--cn-bg-*` and `--cn-border-*` tokens.

### 2. Introduce Deep Forest Green & Rich Teal Brand Accents
- **Issue:** Current styling (`mobile/style.css`, `academy_ui.py:50-89`, `chessly_course_ui.py`, `.streamlit/config.toml`) is nearly monochrome brown/gold and omits two core ChessNuts pillars: **Deep Forest Green** (`--cn-forest-*`) and **Rich Teal** (`--cn-teal-*`).
- **Issue:** `.streamlit/config.toml:17` uses off-brand blue (`#6CA8E8`) and purple (`#B388EB`) in `chartCategoricalColors`.
- **Action:**
  - Replace `.streamlit/config.toml` chart colors with ChessNuts tokens (`#E8B85A`, `#3E9469`, `#2CA3A6`, `#D97538`, `#E55353`, `#7DC96E`, `#C9925B`).
  - Use `--cn-forest-*` for progress/mastery/growth indicators and `--cn-teal-*` for interactive focus rings, secondary tactical cues, and "thinking" states.

### 3. Unify Canvas Background & Theme Meta Color
- **Issue:** Four different dark background hex values are used across entry points:
  - `#110E0C` (`.streamlit/config.toml:4`)
  - `#120f0d` (`mobile/style.css:36`)
  - `#151210` (`mobile/index.html:6`)
  - `#171310` (`mobile/manifest.webmanifest:11-12`)
- **Action:** Standardize all entry points on `--cn-bg-canvas` (`#120E0B`).

### 4. Unify Chessboard Tiles, Highlights & SVG Arrows
- **Issue:** Generic Chess.com-style colors (`#eeeed2` / `#769656` squares, `#c9d34a` last move, `#f4ed54` selected, `#18a558` / `#22c55e` hints, `#d9383a` / `#ef4444` errors) are hardcoded across three separate codepaths:
  - `mobile/style.css:4, 18-20, 36, 175-191`
  - `chessboard_component/index.html:11-30, 131-134`
  - `academy_ui.py:71-88` and `mobile/app.js:2339-2342`
- **Action:** Read board colors and overlay states from `src/theme/tokens.css` / `src/theme/theme.js` (`boardThemes.woodland` default: `#EFEAD8` / `#557E64`, Acorn Gold selection/last-move, Rich Teal legal-move dots/captures, Forest Green hint arrows, Crimson blunder highlights).

---

## P1 — Design Token Adoption, Mobile-First Ergonomics & Accessibility

### 5. Wire `src/theme/` Tokens Across All Views
- **Issue:** No view currently imports `src/theme/tokens.css` or `src/theme/tokens.json`; dozens of near-duplicate hex colors (`#1a1511`, `#1b1612`, `#1c1612`, `#1d1713`, `#3a2e23`, `#3d3126`, `#413426`, `#453728`) are scattered inline.
- **Action:** Replace inline hex literals with CSS custom properties (`--cn-*`) and wire `applyThemeToDocument({ mode, board })` to support `[data-theme="light"]` and board skins (`woodland`, `oakWood`, `tealClub`).

### 6. Upgrade Typography & Mobile Touch Targets (`>= 44px`)
- **Issue:** All views fall back to generic `system-ui, -apple-system, "Segoe UI", sans-serif` (`mobile/style.css:1`, `chessboard_component/index.html:8`, `academy_ui.py:50`, `chessly_course_ui.py:31`) instead of `--cn-font-display` (`Fredoka` / `Nunito`), `--cn-font-body`, and `--cn-font-mono` (for SAN/FEN notation).
- **Issue:** Multiple mobile interactive controls in `mobile/style.css` fall below the `44px` (`--cn-touch-min`) mobile-first minimum:
  - `.cn-shop-btn` (`34px`, line `250`)
  - `.starter-btn` (`36px`, line `161`) & `.speak-btn` (`36px`, line `224`)
  - `.rework-card .rework-actions button` (`38px`, line `31`), `.ac-mod-btn` (`38px`, line `168`), `.c-arrow` (`32px × 38px`, line `88`)
  - `.quiet` (`40px`, line `1`) & `.tabs-5 .tab` (`40px`, `11px` font, line `157`)
  - `.ac-cct input` (`15px × 15px`, line `199`)
- **Action:** Enforce `min-height: var(--cn-touch-min)` (`44px`) on all interactive controls (`48px` for primary CTAs), add `:focus-visible` outlines using `--cn-border-focus`, add tactile 3D shadows (`--cn-shadow-tactile-*`) with `:active` press feedback, and respect `@media (prefers-reduced-motion: reduce)`.

---

## P1 — Missing Signature ChessNuts UI States

### 7. Mascot Reaction States (`happy`, `shocked`, `thinking`)
- **Issue:** Coach Squirrel avatars are static (`mobile/style.css:51-54, 163-164`) with no reaction feedback on move outcomes.
- **Action:** Bind move evaluation and drill states to `mascotStates` (`src/theme/theme.js`) and apply the corresponding ring/glow/animation classes (`cn-mascot-idle`, `cn-mascot-happy`, `cn-mascot-shocked`, `cn-mascot-thinking`).

### 8. Distinct Color Coding for C.C.T. (Checks, Captures, Threats)
- **Issue:** `.ac-cct` (`mobile/style.css:197-199`) renders all three C.C.T. cues in a single gold color (`#f2cb75`).
- **Action:** Color-code each category using `cctTokens` (`--cn-cct-check` red, `--cn-cct-capture` squirrel amber, `--cn-cct-threat` rich teal) so under-1400 players can scan categories at a glance.

---

## P2 — Legacy Rebrand Cleanup & i18n Compliance

### 9. Replace Legacy `ChessAnal` & `Chessly` Identifiers
- **User-facing / external references:**
  - GitHub token URL (`description=ChessAnal-Sync`): `mobile/index.html:22`, `app.py:2420`
  - Gist description & User-Agent (`ChessAnal Sync` / `ChessAnal-Sync/1.0`): `mobile/app.js:1294`, `gist_sync.py:37, 367`
- **Internal identifiers:**
  - Streamlit component names: `chessanal_chessboard` (`app.py:2258`), `chessanal_blunder_check_5s` (`academy_ui.py:258`)
  - Course module naming: `chessly_course_ui.py`, `chessly_nav_` (`app.py:34, 1922-1924`)
  - Storage keys: `chessanal-*` (`mobile/app.js:5-23, 913, 2801`, `gist_sync.py:29, 57`) — *Note: keep a one-time fallback migration if preserving existing user history is required.*

### 10. Eliminate Hardcoded French Strings (i18n Policy)
- **Issue:** `mobile/index.html`, `mobile/manifest.webmanifest:3-6`, `mobile/app.js`, `chessboard_component/index.html:2, 36` (`aria-label="Échiquier interactif"`), and `app.py:2252` hardcode French UI strings instead of resolving keys from `locales/en.json` (primary) and `locales/fr.json` (secondary).
- **Action:** Route all UI labels, aria-labels, and mascot prompts through the i18n resolver once scaffolded in Milestone 0 (`CN-003`).

---

## Dev Verification Checklist

- [ ] `src/theme/tokens.css` imported; legacy `#cae66a` / `#101a19` rules and duplicate `.cn-*` blocks removed from `mobile/style.css`.
- [ ] All canvas/theme-color values unified on `#120E0B`; `.streamlit/config.toml` updated with Forest Green & Rich Teal chart colors.
- [ ] Chessboard squares, highlights, and SVG arrows driven by `src/theme/` tokens across PWA, Streamlit board, and Academy.
- [ ] All mobile touch targets `>= 44px`, `:focus-visible` ring styled in Rich Teal, and `prefers-reduced-motion` honored.
- [ ] Mascot reaction states (`happy`, `shocked`, `thinking`) and distinct C.C.T. tag colors wired up.
- [ ] User-facing `ChessAnal` / `Chessly` strings replaced with `ChessNuts`; hardcoded UI copy scheduled/migrated to `locales/en.json` & `locales/fr.json`.
