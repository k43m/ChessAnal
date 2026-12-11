# ChessNuts — Temporary Codebase & Stack Audit

**Date:** 2026-12-09  
**Scope:** Factual audit of everything currently present in `src/`, installed stack/dependencies, and (for context, clearly separated) existing prototype code outside `src/`.  
**Status Classification Legend:**
- **Functional:** Implemented with real logic/data and operational as built.
- **Partial:** Implemented in part, unwired/unconsumed, missing persistence/sync, or relying on simplified fallbacks.
- **Mocked / Fake:** Placeholder, stub, or simulated behavior without real backing logic.

---

## 1. Existing Features Inside `src/`

`src/` currently contains **only 5 files**, all inside `src/theme/`. There is **no application entry point, no game logic, no UI components (`src/components/`), and no `tests/` directory**.

| Path | Feature / Responsibility | Real Status | Evidence & Observations |
| :--- | :--- | :--- | :--- |
| `src/theme/palette.js` | Base color palette (`wood`, `forest`, `teal`, `acorn`, `squirrel`, `parchment`, `feedback`) exported as `Object.freeze` ESM object | **Partial (Unwired)** | Complete static token definitions; **not imported anywhere in the repo**. |
| `src/theme/theme.js` | Semantic dark/light `colorModes`, 3 `boardThemes` (`woodland`, `oakWood`, `tealClub`), `boardHighlights`, `cctTokens`, `mascotStates` (`idle`, `happy`, `shocked`, `thinking`), `growthStages`, `typography`, `layout`, `shadows`, `motion`, and `applyThemeToDocument()` DOM helper | **Partial (Unwired)** | Complete ESM module and DOM attribute setter (`data-theme`, `data-board-theme`), but **never imported or executed anywhere**. References i18n keys (`theme.board.*`, `cct.*.label`, `mascot.state.*`, `progression.stage.*.title`) that **do not exist yet** in `locales/en.json` or `locales/fr.json`. |
| `src/theme/index.js` | Public barrel re-export for `src/theme/` | **Partial (Unwired)** | Re-exports `palette.js` and `theme.js`; zero consumers in the workspace. |
| `src/theme/tokens.css` | CSS custom properties (`--cn-*`), `[data-theme='light']`, `[data-board-theme='oakWood'\|'tealClub']`, mascot CSS keyframes (`.cn-mascot-*`), `prefers-reduced-motion` support | **Partial (Unwired)** | Complete standalone stylesheet; **not linked or imported** by any HTML/CSS/JS file. |
| `src/theme/tokens.json` | JSON mirror of palette, typography, spacing, touch targets, radii, and motion tokens | **Partial (Unwired)** | Static JSON token file; zero consumers in the workspace. |

### Absent from `src/` (Not Implemented Yet)
- **No chess engine integration / chess rules logic** in `src/`
- **No move validation, board state machine, or hint/arrow engine** in `src/`
- **No C.C.T. drill engine or Blunder Radar logic** in `src/`
- **No puzzle runner, opening trainer, or spaced-repetition mistake queue** in `src/`
- **No gamification / Acorn-to-Oak state engine** in `src/`
- **No i18n loader / key resolver** in `src/`
- **No UI components** (`src/components/` does not exist)
- **No automated tests** (`tests/` does not exist)

---

## 2. Installed Stack, Dependencies & Environment

### 2.1 Declared Repository Dependencies
- **Python (`requirements.txt`):**
  - `streamlit>=1.40`
  - `python-chess>=1.999`
  - `pandas>=2.2`
  - `requests>=2.32`
  - `edge-tts>=7.0`
- **JavaScript / Node.js:**
  - **No `package.json`**, lockfile (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`), `node_modules/`, `tsconfig.json`, or bundler config (`vite.config.*`, etc.) exists in the repository.
  - **Runtime CDN dependency (used only by `mobile/`):** `chess.js@1.4.0` loaded as ESM from `https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm` (cached offline by `mobile/sw.js`).
- **Build / CI / Deployment:**
  - `.github/workflows/deploy-pwa.yml`: publishes `mobile/` directly as static files to GitHub Pages (no build step, does not touch `src/`).
  - `.streamlit/config.toml`: Streamlit dark theme configuration for root `app.py`.

### 2.2 Local Binaries & Runtimes Observed on Machine
- **Node.js:** `v20.11.1` (global)
- **npm:** `10.2.4` (global)
- **Python:** `python.exe` resolves to the WindowsApps shim (`C:\Users\quent\AppData\Local\Microsoft\WindowsApps\python.exe`), which could not be executed inside the sandbox environment (`pip list` could not be verified directly; no `.venv/` or `venv/` folder exists in the repo).
- **Stockfish Engine (local, git-ignored per `README.md`):** Present on disk at `stockfish-windows-x86-64-universal/stockfish/stockfish-windows-x86-64-universal.exe` (alongside Stockfish C++ source files).

---

## 3. Existing Code & Assets Outside `src/` (Legacy / Prototype Context)

While `src/` only holds design tokens, the repository root and `mobile/` contain two legacy/prototype implementations (both hardcoded in **French** and not using `src/theme/` or `locales/`), plus initialized localization files.

### 3.1 Localization Files (`locales/`)
| Path | Feature | Real Status | Observations |
| :--- | :--- | :--- | :--- |
| `locales/en.json`, `locales/fr.json` | Bilingual i18n dictionaries (140 lines each, 100% key parity between EN and FR) | **Partial (Unwired)** | Contains `meta`, `app`, `onboarding.*`, `mascot.names`, and 10 blunder + 10 brilliant mascot reaction lines. **Not loaded by any runtime code.** Does not yet include the keys referenced in `src/theme/theme.js`. |

### 3.2 Root Python / Streamlit Prototype (`*.py`, `chessboard_component/`)
| Path | Feature | Real Status | Observations |
| :--- | :--- | :--- | :--- |
| `app.py` | Main Streamlit dashboard: Chess.com public archive import, PGN upload, stats, Stockfish game review, opening training UI, tabs wiring | **Functional** | Uses `streamlit`, `python-chess`, `pandas`, `requests`. Hardcoded French copy; not integrated with `src/` or `locales/`. |
| `blunder_radar.py` | Lichess public games fetcher + Stockfish blunder analysis ("Blunder Nutcracker") with hung-piece/mate/capture plain-French diagnostics | **Functional** | Real UCI Stockfish analysis (`>=220 cp` blunder threshold) and real Lichess HTTP API. Hardcoded French strings. |
| `opening_trainer.py` | Opening drill engine: `<1400` weighted club-reply library, `>=1400` Stockfish `UCI_LimitStrength`/`UCI_Elo`, move evaluation, `opening_history.json` mistake/rework persistence | **Functional** | Reads `mobile/opening_library.json` (v2, 8 openings). Hardcoded French descriptions. |
| `chessly_course_ui.py` | Chapter/study course navigator UI for Streamlit | **Functional** | Renders structured course progression in Streamlit; hardcoded French. |
| `academy_ui.py` | `<1400` Academy UI (7 modules from `mobile/academy_content.json`: 5s Blunder Check, Nut Lessons, Schoolyard Traps, Save the Furniture, Blind Eval, Endgames, Tactical Puzzles) | **Partial** | Interactive puzzle runner & modules work using `python-chess`, **but** the C.C.T. checklist (`_render_cct_checklist`) is purely visual/manual checkboxes with no automated C.C.T. move tagging or verification. |
| `achievements.py` | Gamification engine: XP, 4 Acorn-to-Oak growth stages, streaks, 16 achievements, daily quests, Blunder Jar, ChessNuts shop | **Partial** | Core XP/streak/quest/achievement math and purchase state work, **but** shop items (`CHESSNUTS_SHOP`) only update an `equipped_item` string/badge label — no actual avatar/mascot visual changes. |
| `gist_sync.py` | GitHub Gist cloud sync with bidirectional history merge | **Functional** | Real GitHub Gist API integration (requires user PAT with `gist` scope). |
| `voice_coach.py` | TTS coach (`edge-tts` + `.tts_cache`, optional Gemini TTS & OpenAI TTS via user API keys) | **Functional** | Real TTS synthesis + chess SAN-to-French speech formatter. |
| `chessboard_component/index.html` | Custom Streamlit HTML/JS interactive chessboard | **Functional** | Click & pointer-drag moves, piece animations, SVG arrows, wood piece sprites (`pieces/wood/*.png`). |
| `build_opening_library.py`, `build_academy_content.py` | Offline content generator scripts producing `mobile/opening_library.json` and `mobile/academy_content.json` | **Functional** | Uses `python-chess` (and Stockfish in `build_academy_content.py`) to build static JSON datasets. |

### 3.3 Standalone Mobile PWA (`mobile/`)
| Path | Feature | Real Status | Observations |
| :--- | :--- | :--- | :--- |
| `mobile/index.html`, `mobile/style.css`, `mobile/sw.js`, `mobile/manifest.webmanifest` | Installable offline PWA shell (vanilla HTML/CSS/ESM JS, no bundler) | **Functional** | Service Worker (`chessanal-pwa-v19`) caches shell, JSON data, sprites, mascot PNGs (`coach_nutty.png`, `stage_1_acorn.png`–`stage_4_oak.png`), and CDN `chess.js@1.4.0`. Hardcoded French UI; does not use `src/theme/`. |
| `mobile/app.js` — Opening Course, Free Drill & Mistake Rework | Interactive opening training, chapter/study progress, `localStorage` mistake queue | **Partial** | Fully functional against `opening_library.json` (`<1400` weighted club replies). **No Stockfish engine**: once out of book in `game` phase, opponent falls back to a minimal 1-ply heuristic (`pickSmartBotMove()`, random choice among top 3 captures/center/checks/castling). |
| `mobile/academy_ui.js` — `<1400` Academy (7 modules) | 5s Blunder Check (real `setInterval` timer), 3 Nut Lessons, 7 Schoolyard Traps, 6 Save the Furniture, 6 Blind Eval, 6 Endgames, 20 Tactical Puzzles | **Partial** | Interactive client-side drills work via `chess.js`, **but**: (1) C.C.T. checkboxes are manual UI-only toggles (no move classification); (2) **all academy scores, streaks, and completions are in-memory only** — never saved to `localStorage`, never synced via Gist, and never connected to XP/trophies/quests. |
| `mobile/app.js` — Trophies, Growth Stages & Shop | XP, 4 growth stages, streaks, 16 achievements, Blunder Jar summary, 5-item shop | **Partial** | XP/achievements persist in `localStorage` and sync via Gist, **but**: (1) shop state (`chessnuts-shop` in `localStorage`) is isolated from canonical history and not synced to Gist; (2) shop items only display a text badge (`Look : ...`); (3) Daily Quests from Python's `achievements.py` are not implemented on mobile. |
| `mobile/app.js` — Voice Coach & Gist Sync | Browser `speechSynthesis` + optional Gemini TTS API; GitHub Gist sync | **Functional** | Real browser TTS, optional Gemini TTS HTTP call (user key), and real GitHub Gist read/merge/write. |

---

## 4. Key Takeaways for Next Steps

1. **`src/` is effectively greenfield** beyond the 5 unwired theme files in `src/theme/`.
2. **No JavaScript/TypeScript project toolchain or test framework is installed/configured yet** (`package.json` and `tests/` do not exist).
3. **Reusable non-`src/` assets & data already exist** if the team decides to reuse them: wood piece PNGs, mascot & 4 growth-stage PNGs, `mobile/opening_library.json` (8 openings, French), `mobile/academy_content.json` (French), and `locales/{en,fr}.json` (onboarding + mascot reactions).
4. **i18n gap to resolve early:** `src/theme/theme.js` already references i18n keys (`theme.board.*`, `cct.*.label`, `mascot.state.*`, `progression.stage.*.title`) that are not yet present in `locales/en.json` / `locales/fr.json`.
