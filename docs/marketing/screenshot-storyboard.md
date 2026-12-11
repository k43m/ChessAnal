# ChessNuts — 6-Panel App Store & Google Play Screenshot Storyboard

**Owner:** Copywriter & ASO Lead (Marketing)  
**Handoff To:** UI/UX Designer (capture & visual composition)  
**Target Formats:**
- **iOS 6.7" & 6.5" Portrait:** `1290 × 2796 px` / `1242 × 2688 px`
- **Google Play Phone Portrait:** `1080 × 1920 px` (9:16 safe area)

**Visual System Guidelines (`src/theme/theme.js`):**
- **Typography:** Headlines in **Fredoka** (Bold 700, crisp ivory `#FAF6EC` or acorn gold `#E8B85A`); subheadlines in **Nunito** (SemiBold 600, warm parchment `#D8CEBC`).
- **Palette:** Warm dark wood canvas (`#18130F` / `#2A211B`) paired with deep forest green (`#1B3B2B`), rich teal (`#2A6D6F`), and acorn gold (`#E8B85A`).
- **Consistency:** Keep device frames angled gently (`0°` or `±3°` max) with large, legible UI chrome—never shrink the chessboard below 65% of the frame width.
- **Localization:** Swap in-app text by toggling `chessnuts_locale` (`en` / `fr`) so captured UI matches the EN/FR marketing headers 100%.

---

## Panel 1 — Living Home Hero (Value Proposition & 3-Min Daily Habit)

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Stop hanging pieces. Start cracking games. | Fini les pièces données. Place aux coups gagnants. |
| **Subheadline** | Fun, stress-free 3-minute chess workouts for players under 1400 Elo. | Des séances d'échecs fun de 3 minutes pensées pour les joueurs sous 1400 Elo. |
| **Badge Callout** | `3 MIN / DAY` | `3 MIN / JOUR` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Warm wood-to-deep-forest radial gradient with subtle floating acorn/leaf silhouettes.
- Device screen shows the **Today (`nav.today`)** Home screen:
  - Top bar with ChessNuts emblem, glowing `🔥 7d` streak pill, and `145 🌰` balance.
  - Full-width **Home Hero Card** featuring **Acorn Pawn ("The Rookie" / `stage_1_acorn.png`)** in a golden aura frame, XP progress bar (`210 / 350 XP`), and **Coach Squirrel ("Master Nutty")** speech bubble (*"Welcome back, Rookie! Ready to crack a few tactics?"*).
  - Prominent tactile 3D acorn-gold CTA: **"Start Today's Session (3 min)"** (`"Lancer ma séance (3 min)"`).
  - Top of the **Daily Nut-Quests** strip visible below with `+25 🌰` badges.
- Optional foreground flourish: Small zoomed-out cutout of Coach Squirrel pointing cheerfully at the gold CTA button.

---

## Panel 2 — Interactive C.C.T. Anti-Blunder Radar (Signature Mechanic)

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Scan Checks, Captures & Threats | Scanne Échecs, Prises et Menaces |
| **Subheadline** | Build the #1 anti-blunder habit before you ever touch a piece. | Adopte le réflexe anti-gaffes n° 1 avant même de toucher une pièce. |
| **Badge Callout** | `C.C.T. RADAR` | `RADAR E.P.M.` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Deep teal-to-wood gradient highlighting tactical focus.
- Device screen shows an active **C.C.T. Tactical Scan** step inside the Daily Workout:
  - Top **Session Progress Bar** at `50%` with `🔥 2x Combo` pill.
  - **MascotCoachBar** docked above the board with **Coach Squirrel** in `thinking` state (teal ring + `🔍` micro-badge) saying: *"My whiskers are tingling… there's a sneaky forcing move hiding on this board!"*
  - **CctRadarBar** showing the 3 tactile color-coded pills: **Checks** (coral red, checked), **Captures** (squirrel orange, active), **Threats** (rich teal).
  - **Woodland Chessboard** (`#EFEAD8` / `#557E64`) displaying a classic under-1400 knight-fork position with a subtle teal/forest spotlight on the undefended rook and a crisp animated green SVG arrow pointing to the winning square.

---

## Panel 3 — 5-Second Blunder Reflex (Fast, Addictive Board Vision)

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Spot hanging pieces in 5 seconds | Repère les pièces en prise en 5 s |
| **Subheadline** | Train lightning-fast board vision and fill your Weekly Blunder Jar. | Entraîne ton œil tactique et remplis ton Bocal Anti-Gaffes chaque semaine. |
| **Badge Callout** | `⚡ 1.42s REFLEX` | `⚡ RÉFLEXE 1,42 s` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Forest green glow pulsing outward from the center of the board.
- Device screen captures the euphoric **Hit!** moment of **5-Second Blunder Reflex**:
  - Sleek timer bar frozen at ~72% remaining in bright forest green.
  - **Woodland Board** showing the opponent's blundered bishop highlighted in glowing forest green with a floating `+8 🌰` reward pill rising from the square.
  - Bright reaction badge overlaid cleanly: **`⚡ Lightning paws! Spotted in 1.42s!`** (`"⚡ Réflexes d'éclair ! Repéré en 1,42 s !"`).
  - **Coach Squirrel** in `happy` state (forest-green ring + `✨` badge) celebrating enthusiastically.

---

## Panel 4 — Live Coach Squirrel Reactions & Zero-Stress Retry

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Friendly roasts. Zero stress. | Des vannes sympas. Zéro pression. |
| **Subheadline** | Master Nutty shows why a move blunders—then lets you crush the retry. | Maître Noisette t'explique ta gaffe avec humour et te laisse retenter aussitôt. |
| **Badge Callout** | `INSTANT RETRY` | `ESSAI IMMÉDIAT` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Warm wood with a soft coral accent rim matching the `shocked` reaction palette.
- Device screen shows a friendly blunder-correction moment:
  - **MascotCoachBar** zoomed slightly for readability: **Coach Squirrel** in `shocked` state (coral ring + `😱` badge) with speech bubble: *"Whoa, hold your acorns! Did you just gift-wrap that piece for your opponent?"* (FR: *"Holà, lâche pas tes noisettes ! Tu viens vraiment d'emballer cette pièce en cadeau ?"*).
  - **Woodland Board** showing the player's blundered square tinted soft coral red, a coral danger arrow illustrating the opponent's capture, and a smooth forest-green arrow pointing to the safe winning move.
  - Large tactile **`Retry`** (`Réessayer`) button docked cleanly below the board.

---

## Panel 5 — Practical Under-1400 Opening Survival & Mistake Revenge

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Survive real openings & traps | Survie aux ouvertures et pièges |
| **Subheadline** | Skip 20-move theory. Master <1400 lines and crush your past mistakes. | Oublie la théorie de 20 coups. Maîtrise les lignes sous 1400 Elo et tes erreurs. |
| **Badge Callout** | `NO DRY LECTURES` | `ZÉRO COURS ENNUYEUX` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Rich warm wood + forest green card contrast.
- Device screen shows the clean **3-Card Train Hub (`nav.train`)**:
  1. **Blunder Radar** card (coral/orange accent icons: 5s Reflex, C.C.T. Scans).
  2. **Opening Survival** card (forest green accent: London System, Caro-Kann, Italian Game, Schoolyard Traps progress pills).
  3. **Skills Lab** card (teal accent: Essential Endgames, Quick Eval, Free Sparring).
- Bottom 4-tab navigation bar clearly visible (`Today`, `Train` active, `My Oak`, `Review` with a crisp coral badge `3` showing mistakes ready for Mistake Revenge).

---

## Panel 6 — Grow from Fresh Acorn to Mighty Oak (Gamification & Custom Boards)

| Field | English (`en-US`) | French (`fr-FR`) |
| :--- | :--- | :--- |
| **Headline** | Grow from Acorn to Mighty Oak | Grandis de Graine à Grand Chêne |
| **Subheadline** | Collect ChessNuts, protect streaks with Acorn Shields & unlock custom boards. | Récolte des ChessNuts, protège tes séries et débloque de superbes échiquiers. |
| **Badge Callout** | `0 → 1400+ ELO` | `0 → 1400+ ELO` |

**Visual Scene Description (for UI/UX Capture):**
- Background: Celebratory forest-green-to-acorn-gold gradient dusted with minimalist oak-leaf and golden-acorn confetti particles.
- Device screen shows the **Session Victory Celebration Modal** (`SessionCompleteModal`):
  - Header: **"Flawless Nut-Sweep!"** (`"Zéro gaffe, 100 % noisette !"`) + **Coach Squirrel** `happy` portrait.
  - 3 staggered stat pills: **`100% Accuracy`**, **`+65 🌰 ChessNuts`**, **`🔥 8d Streak`**.
  - Stage-Up banner highlighting **Growing Sapling (`stage_3_sapling.png`)** or **Mighty Oak (`stage_4_oak.png`)** with an animated golden XP bar.
- Floating hero strip across the bottom outside the phone frame:
  - Compact 4-stage visual progression parade (`stage_1_acorn.png` → `stage_2_sprout.png` → `stage_3_sapling.png` → `stage_4_oak.png`) + mini swatch previews of the unlockable **Oak Wood** (`oakWood`) and **Teal Club** (`tealClub`) boards.

---

## Production Checklist for UI/UX

- [ ] Capture all 6 screens in **EN** (`chessnuts_locale = "en"`) and **FR** (`chessnuts_locale = "fr"`).
- [ ] Verify zero clipped text or horizontal overflow at 360px / 390px logical width before upscaling to store resolutions.
- [ ] Verify every screenshot uses only approved ChessNuts branding (zero legacy names or developer toggles visible).
- [ ] Export PNGs without alpha transparency (App Store Connect requirement) in sRGB color profile.
