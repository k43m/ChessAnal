# Spec 00 — Foundation, i18n Pipeline, Theme Binding & Brand-Safety

**Spec ID:** `00-foundation-i18n`  
**Milestone:** Milestone 0 — Foundation & Architecture Setup  
**Status:** Ready for Implementation  
**Target Audience:** Chess players rated under 1400 Elo  
**Primary Owners:** Dev (`src/`, `tests/`), UI/UX (`src/theme/`, `src/components/`), Marketing (`locales/`)

---

## 1. Purpose & Attractiveness Impact

An audit of the legacy prototype (`mobile/` and `app.py`) revealed three foundational blockers to public launch and visual appeal:
1. **Hardcoded French copy** across HTML, JS, and Python, leaving `locales/en.json` and `locales/fr.json` unused.
2. **Disconnected Design System**: `src/theme/tokens.json` and `src/theme/theme.js` define ChessNuts' warm wood / forest green / rich teal identity and *Fredoka* + *Nunito* typography, while `mobile/style.css` still uses `system-ui`, duplicate `:root` blocks, and an overly dark brown monochrome palette.
3. **Brand-safety & personal data leaks**: Legacy references to `ChessAnal`, personal username `HK43M`, and awkward French naming (`Gland Pion`) appear in user-facing surfaces and storage keys.

This specification establishes the clean i18n resolver, theme binding contract, brand-safety rules, and persistent state schema required before feature implementation.

---

## 2. User Stories

- **US-00.1 (Language Switcher):** As a player, I want to switch seamlessly between English (`en`) and French (`fr`) at any time so the entire app—including Coach Squirrel's reactions—updates immediately without losing my progress.
- **US-00.2 (Cohesive Visual Polish):** As a mobile-first player, I want the app to feel like a playful, tactile chess game (warm wood, forest green, teal accents, rounded display typography) rather than a developer dashboard.
- **US-00.3 (Clean Privacy & Identity):** As a new user, I want my profile and local storage to start clean with zero pre-filled developer usernames or legacy internal project names.

---

## 3. Core Mechanics & Technical Specification

### 3.1 i18n Key Resolver (`src/i18n/`)
- **Source of Truth:** `locales/en.json` (primary) and `locales/fr.json` (secondary).
- **Resolution Rules:**
  - `t(key, params = {})` resolves dot-separated keys (e.g., `onboarding.common.step_progress`) against the active locale dictionary.
  - Supports named placeholder interpolation using `{paramName}` (e.g., `"Step {current} of {total}"` with `{ current: 1, total: 4 }`).
  - **Fallback chain:** Active locale → `en` fallback → return `[missing:key]` in dev mode (never crash or render `undefined`).
  - `tArray(key)` returns an array of strings (used for mascot reaction pools such as `mascot.reactions.blunder` and `mascot.reactions.brilliant`).
  - `pickReaction(poolKey, lastIndex)` selects a random line from `tArray(poolKey)` while guaranteeing it never repeats `lastIndex` back-to-back.
- **Locale Detection & Persistence:**
  - On first launch: detect `navigator.language` (`fr*` → `fr`, otherwise `en`).
  - Persist user override under `chessnuts_locale` (`"en"` | `"fr"`).
  - Changing locale updates `<html lang="...">` and triggers a reactive UI re-render.

### 3.2 Theme & Typography Activation (`src/theme/`)
- Consume `src/theme/tokens.css` and `src/theme/theme.js` (`applyThemeToDocument({ mode, board })`) as the single source of styling truth.
- Load **Fredoka** (display/headings, weights 600–700) and **Nunito** (body/UI, weights 500–800) with local fallback stack defined in `src/theme/tokens.json`.
- **CSS Hygiene:** Remove duplicate `:root` overrides and duplicated `.cn-*` class blocks present in legacy `mobile/style.css`.
- **Visual Balance:** Use deep forest green (`palette.forest[900]` / `forest[600]`) and rich teal (`palette.teal[600]` / `teal[400]`) as active surface & interactive accents alongside warm wood (`palette.wood[950..800]`) and acorn gold (`palette.acorn[500]`) so screens feel vibrant and inviting.
- **Settings Persistence:** Store `chessnuts_theme_mode` (`"dark"` | `"light"`, default `"dark"`) and `chessnuts_board_theme` (`"woodland"` | `"oakWood"` | `"tealClub"`, default `"woodland"`).

### 3.3 Brand-Safety & Legacy Migration
- **Forbidden User-Facing Strings:** Zero visible occurrences of `ChessAnal`, `HK43M`, or `Gland Pion` in UI copy, page titles, manifests, or sync prompts.
- **Approved Naming:**
  - Brand: **ChessNuts** (EN & FR)
  - Coach Mascot: **Master Nutty** / **Coach Squirrel** (EN) — **Maître Noisette** / **Coach Écureuil** (FR)
  - Player Mascot: **The Rookie** / **Acorn Pawn** (EN) — **La Recrue** / **Graine de Pion** (FR)
- **Storage Key Migration:** Migrate legacy keys (`chessanal-opening-history`, `chessanal-sync-config`, `chessanal-voice-settings`) once on startup into `chessnuts_*` namespaces without deleting existing player progress.
- **Zero Self-Deprecation:** Remove the footer disclaimer telling mobile users to go to the PC Streamlit app; present the mobile experience as a complete, standalone trainer.

### 3.4 Settings Drawer (Decluttering Main Navigation)
Move all power-user and technical controls out of main screens into a single `⚙️ Settings` drawer/modal accessible from the top bar:
- Language toggle (`EN` / `FR`)
- Color mode (`Dark` / `Light`) & Board theme (`Woodland` / `Oak Wood` / `Teal Club`)
- Audio controls: **Sound Effects (SFX)** toggle (default `ON`) & **Voice Coach (TTS)** toggle (default `OFF` until opted in, with browser/Gemini config nested inside)
- Optional Cloud Sync (GitHub Gist) & Developer/Unlock-All toggle hidden behind an "Advanced" accordion.

---

## 4. Parallel Team Contracts

| Role | Deliverable |
| :--- | :--- |
| **Dev (`src/`, `tests/`)** | Implement `src/i18n/index.js` (`t`, `tArray`, `pickReaction`, `setLocale`, `getLocale`), `chessnuts_*` storage migration helper, and unit tests verifying 100% EN/FR key parity, placeholder parity, and non-repeating reaction selection. |
| **UI/UX (`src/theme/`, `src/components/`)** | Wire `tokens.css`, Fredoka/Nunito typography, `SettingsDrawer` component, and remove legacy duplicate CSS rules. |
| **Marketing (`locales/`)** | Add `settings.*` and `theme.*` keys to `locales/en.json` and `locales/fr.json` while keeping 100% parity and brand-safe FR terminology. |

---

## 5. Required i18n Keys

### Already Available in `locales/en.json` & `locales/fr.json`
- `meta.locale`, `meta.language_name`
- `app.name`, `app.tagline`
- `mascot.names.coach_squirrel`, `mascot.names.acorn_pawn`

### New Keys Required from Marketing
- `settings.title`
- `settings.language.label`
- `settings.appearance.title`, `settings.appearance.mode_dark`, `settings.appearance.mode_light`
- `settings.audio.sfx_label`, `settings.audio.voice_label`, `settings.audio.voice_configure`
- `settings.advanced.title`, `settings.advanced.sync_label`, `settings.advanced.unlock_all_label`
- `theme.board.woodland`, `theme.board.oakWood`, `theme.board.tealClub` *(referenced by `src/theme/theme.js`)*

---

## 6. Acceptance Criteria

- [ ] `t(key, params)` resolves nested keys, interpolates `{placeholders}`, and falls back cleanly to `en` when a key is missing.
- [ ] Automated test in `tests/` fails if `locales/en.json` and `locales/fr.json` have mismatched keys, array lengths, or `{placeholder}` tokens.
- [ ] Switching language between EN and FR updates all visible UI text immediately and persists across page reloads.
- [ ] `applyThemeToDocument()` applies `data-theme` and `data-board-theme` with zero duplicated `:root` blocks.
- [ ] Zero user-facing occurrences of `ChessAnal`, `HK43M`, or `Gland Pion` exist in the UI or manifest.
- [ ] Existing users with `chessanal-*` localStorage data retain 100% of their progress after automatic migration.
