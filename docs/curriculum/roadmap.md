# ChessNuts — Starter Curriculum Roadmap (<1400 Elo)

**Author:** Chess Pedagogy & Curriculum Consultant  
**Status:** Proposed v1.0  
**Target Audience:** Beginners & Club Improvers (400–1400 Elo)  
**Pedagogical Style:** Practical, high-energy, anti-"hope chess" coaching (inspired by GothamChess) — zero dry 20-move memorization, zero raw engine jargon (`+2.45`), 100% actionable habits that win real games under 1400 Elo.

---

## 1. Pedagogical Philosophy

Under 1400 Elo, players do **not** lose because they forgot move 14 of the Sicilian Najdorf. They lose because they hang pieces in one move, fall for 4-move opening cheese, miss simple forks, stalemate winning endgames, or have no idea what to do once their pieces are developed.

Every lesson in ChessNuts follows four non-negotiable rules:

1. **Kill "Hope Chess" First:** Never play a move hoping your opponent won't see your threat. Always check *Checks, Captures, and Threats (C.C.T.)* for both sides.
2. **Plain English Over Engine Numbers:** Coach Squirrel ("Master Nutty") explains *why* a move works or fails in human terms (*"Your knight was guarding the back rank — moving it turned off the security system!"*), never centipawn evaluations.
3. **Bite-Sized 3-Minute Reps:** Every lesson is built for 3–5 interactive drills (`cct`, `reflex`, `opening`, `endgame`) with instant feedback and zero lecture walls.
4. **Mistakes Become Fuel:** Every blunder automatically feeds the **Mistake Review Queue** ("Revenge Session") until solved cleanly twice in a row.

---

## 2. Curriculum Overview (Acorn → Mighty Oak)

| Module | Title | Target Elo | Growth Stage | Core Focus | Primary Drill Types |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Module 1** | **Stop Hanging Pieces: The Blunder Cure** | 400–700 | Acorn (Stage 1) | Eliminate 1-move blunders, build the C.C.T. habit, spot opponent threats | `reflex`, `cct` |
| **Module 2** | **Opening Survival: No Memorization Required** | 600–900 | Acorn → Sprout (Stage 1–2) | Opening principles, crushing early cheese, bulletproof London & Caro-Kann setups | `opening`, `reflex` |
| **Module 3** | **Tactical Vision: Win Material on Command** | 800–1100 | Sprout (Stage 2) | Instant recognition of forks, pins, skewers, discovered attacks & back-rank mates | `cct` |
| **Module 4** | **Practical Endgames: Actually Win Won Games** | 950–1250 | Sapling (Stage 3) | Zero-stalemate checkmates, active Kings, passed pawns & basic pawn endgames | `endgame` |
| **Module 5** | **Middlegame Plans: Breaking the 1400 Wall** | 1150–1400+ | Sapling → Mighty Oak (Stage 3–4) | Fixing bad pieces, targeting weaknesses, smart trades & full-position checklists | `cct`, `endgame`, `opening` |

> **MVP v1.0 Alignment:** All 10 existing starter drills in `src/data/mvpDrills.js` map directly into Modules 1–4 as anchor drills, allowing immediate expansion without breaking existing drill schemas or i18n namespaces.

---

## 3. Detailed 5-Module Starter Curriculum

---

### Module 1: Stop Hanging Pieces — The Blunder Cure
**Target Elo:** 400–700 | **Stage:** Acorn | **Goal:** Cut 1-move blunders in half in your very first week.

- **The Bad Habit We Kill:** Playing moves on autopilot without checking if a piece is undefended or if the opponent just threatened checkmate.
- **Coach Squirrel's Motto:** *"Before you touch a piece, check if it's free — and check if YOURS is free!"*
- **Existing MVP Anchor Drills:** `cct_hanging_queen`, `reflex_free_bishop`, `reflex_mate_threat`, `reflex_trapped_rook`

#### Lessons
1. **1.1 Free Candy & Basic Counting** (`reflex`, `cct`)
   - Spotting completely undefended pieces ("free candy") and counting attackers vs. defenders (2 attackers > 1 defender).
   - Avoiding "sniper bishops" hiding on the long diagonal.
2. **1.2 The C.C.T. Checklist** (`cct`)
   - Scanning **Checks → Captures → Threats** in order before committing to a move.
   - Turning a chaotic board into 2–3 concrete candidate moves.
3. **1.3 "Wait — What Do They Want?"** (`reflex`, `cct`)
   - Reading your opponent's last move instead of playing solitaire.
   - Stopping 1-move checkmates (`f7`/`f2`, back-rank, queen+bishop batteries) and rescuing attacked pieces.
4. **1.4 Don't Panic, Don't Get Cute** (`cct`)
   - Choosing safe, solid captures over flashy blunders.
   - Spotting "danger levels" (when a bigger piece is threatened, don't stop to save a pawn).
5. **Boss Trial — Blunder-Free Survival Gauntlet**
   - 5 mixed `reflex` (5-second) + `cct` positions. Pass condition: 0 hanging-piece blunders.

---

### Module 2: Opening Survival — No Memorization Required
**Target Elo:** 600–900 | **Stage:** Acorn → Sprout | **Goal:** Reach move 10 safely every single game with a clear plan and zero theory stress.

- **The Bad Habit We Kill:** Moving the same piece three times, bringing the Queen out on move 2, forgetting to castle, or panicking against Scholar's Mate and Fried Liver traps.
- **Coach Squirrel's Motto:** *"Control the center, wake up your army, tuck the King in bed. Do that and you're already beating half the lobby."*
- **Existing MVP Anchor Drills:** `opening_london_bf4`, `opening_carokann_d5`

#### Lessons
1. **2.1 The 3 Golden Opening Rules** (`opening`)
   - Claim the center (`e4`/`d4`), develop Knights and Bishops once, castle early.
   - Recognizing when breaking a rule (e.g., grabbing a poisoned flank pawn) gets you crushed.
2. **2.2 Anti-Cheese Boot Camp** (`opening`, `reflex`)
   - Refuting the Wayward Queen Attack / Scholar's Mate (`1.e4 e5 2.Qh5 Nc6 3.Bc4 g6!`).
   - Defending `f7` against the Fried Liver (`Ng5`) and early Bishop+Queen batteries without losing your rook.
3. **2.3 White's Bulletproof Weapon: The London System** (`opening`)
   - The core pyramid (`1.d4`, `2.Bf4`, `e3`, `Nf3`, `c3`, `Bd3`) that works against almost anything Black plays.
   - Key practical idea: don't fear `...Qb6` hitting `b2` — learn the simple, safe responses.
4. **2.4 Black's Brick Wall: Caro-Kann & Solid `d5`** (`opening`)
   - Against `1.e4`: The Caro-Kann (`1...c6 2.d4 d5`) — rock-solid, no weak `f7` square, easy plans.
   - Against `1.d4`: Solid classical `1...d5` + `...Nf6` + `...e6` development without getting cramped.
5. **Boss Trial — 10-Move Survival Test**
   - 5 opening decision drills mixing trap-dodging and clean London/Caro-Kann development.

---

### Module 3: Tactical Vision — Win Material on Command
**Target Elo:** 800–1100 | **Stage:** Sprout | **Goal:** Spot 1-to-2-move material-winning tactics instantly in live games.

- **The Bad Habit We Kill:** Playing slow, passive moves when a game-ending fork, pin, or back-rank mate is staring right at you.
- **Coach Squirrel's Motto:** *"Tactics aren't magic — they're just patterns you've seen before. And always PP on the PP: Put Pressure on the Pinned Piece!"*
- **Existing MVP Anchor Drills:** `cct_royal_fork`, `cct_back_rank_mate`

#### Lessons
1. **3.1 Forks & Royal Family Splits** (`cct`)
   - Knight forks (especially on `c7`/`f7` and King+Queen "royal forks"), Queen double attacks, and sneaky pawn forks.
2. **3.2 Pins & Skewers ("PP on the PP")** (`cct`)
   - Absolute pins (against the King) vs. relative pins (against the Queen).
   - Attacking a pinned piece with a *cheaper* piece (usually a pawn) to win it cleanly.
   - Spotting X-ray skewers along open files and diagonals.
3. **3.3 Discovered Attacks & Double Checks** (`cct`)
   - Moving one piece to unleash a hidden sniper behind it.
   - Why a **double check** forces the King to move — making it the deadliest tactical weapon on the board.
4. **3.4 Overworked Defenders & Back-Rank Knockouts** (`cct`)
   - Spotting pieces doing two jobs at once and deflecting/capturing them.
   - Delivering back-rank mates — and remembering to make *luft* (`h3`/`h6`) so it never happens to you.
5. **Boss Trial — Tactical Combo Sprint**
   - 6 unlabeled tactical drills (no motif hint upfront) to build real-game pattern recognition.

---

### Module 4: Practical Endgames — Actually Win Won Games
**Target Elo:** 950–1250 | **Stage:** Sapling | **Goal:** Convert winning material cleanly with zero accidental stalemates.

- **The Bad Habit We Kill:** Being up a Queen and accidentally stalemating, or hiding your King in the corner while your opponent's King eats all your pawns.
- **Coach Squirrel's Motto:** *"Up a Queen and you stalemated? Straight to the Blunder Jar. Let's fix that forever."*
- **Existing MVP Anchor Drills:** `endgame_ladder_mate`, `endgame_pawn_promote`

#### Lessons
1. **4.1 Checkmate Without Stalemate** (`endgame`)
   - Two-Rook / Queen+Rook **Ladder Mate** (rolling the King to the edge).
   - Queen+King **Box Method** (shrink the box, leave the King 2 squares to breathe, bring your King in — never stalemate!).
2. **4.2 The Solo Rook & King Mate** (`endgame`)
   - Cutting off the enemy King, using the "waiting move" to force opposition, and driving the King to the rim.
3. **4.3 The King Is a Fighting Piece** (`endgame`)
   - Activating your King immediately once Queens are off the board.
   - Creating and pushing an outside passed pawn while distracting the enemy King.
4. **4.4 Pawn Endgame Cheat Codes** (`endgame`)
   - **Rule of the Square:** Instantly know if a King can catch a passed pawn without counting every move.
   - **Basic Opposition:** Stepping directly in front of your pawn to guarantee promotion.
5. **Boss Trial — Conversion Clinic**
   - 5 must-win endgame drills (1 Ladder Mate, 1 Queen+King anti-stalemate check, 1 Rook+King finish, 2 King+Pawn promotions).

---

### Module 5: Middlegame Plans — Breaking the 1400 Wall
**Target Elo:** 1150–1400+ | **Stage:** Sapling → Mighty Oak | **Goal:** Always know what to do when there's no immediate tactic on the board.

- **The Bad Habit We Kill:** Finishing development and thinking *"Now what?"*, then pushing random flank pawns or launching fake attacks that blow up in your face.
- **Coach Squirrel's Motto:** *"No tactics? No problem. Find your laziest piece, put it to work, and poke their weakest pawn."*

#### Lessons
1. **5.1 Wake Up Your Laziest Piece** (`cct`, `opening`)
   - Putting Rooks on open or half-open files.
   - Planting Knights on protected central outposts where enemy pawns can't kick them.
2. **5.2 Target Practice: Weak Pawns & King Safety** (`cct`)
   - Spotting and piling up on backward, isolated, or doubled pawns.
   - Knowing when to attack the enemy King (castled opposite sides or stripped pawn shield) vs. when an attack is premature.
3. **5.3 Smart Trades vs. Bad Trades** (`cct`, `endgame`)
   - Trading pieces (especially Queens) when you're up material to simplify into a won endgame.
   - Avoiding trades that activate your opponent's rook or fix their pawn structure.
4. **5.4 The 1400 Full-Board Checklist** (`cct`, `reflex`, `endgame`)
   - Combining C.C.T. safety, tactical alertness, and a 1-sentence positional plan under real game pressure.
5. **Boss Trial — "Mighty Oak" Graduation Exam**
   - 6-position full-spectrum gauntlet: 1 opening trap defense, 1 reflex blunder save, 2 multi-motif tactics, 1 middlegame plan choice, and 1 endgame conversion.

---

## 4. Content Production & Quality Standards

Before any module's drills are handed off from Pedagogy (`docs/curriculum/`) to Dev (`src/data/`) and Marketing (`locales/`), every drill must pass this checklist:

1. **Legality & Uniqueness:** Every FEN is legally valid, castling/en-passant rights are accurate, and `bestMoves` (plus `safeAlts` if any) are verified so a genuinely good alternative is never unfairly marked as a blunder.
2. **Calibrated Distractors:** Blunder explanations specifically address the *most likely* <1400 mistake in that position (e.g., taking a poisoned pawn, missing a back-rank mate, or stalemating).
3. **Zero Engine Jargon:** Explanations use concrete board logic (*"Forks the King and Rook"*, *"Blocks the check and develops a piece"*) — never raw engine scores.
4. **Schema Readiness:** Every drill spec delivers the exact fields required by `docs/specs/05-lessons-path.md`:
   - `id`, `module`, `lesson`, `type`, `eloBand`, `orientation`, `fen`
   - `bestMoves` / `safeAlts` / `dangerArrow` (or `preFen` + `opponentMove` + `targetSquare` for `reflex`)
   - Draft English copy for `title`, `prompt`, `hint`, `explain_best`, and `explain_blunder` (ready for Marketing to localize into `locales/en.json` and `locales/fr.json`).

---

## 5. Recommended Next Steps

1. **Approve Curriculum Order:** Confirm the 5-module sequence and target Elo bands above.
2. **Author Module 1 Drill Pack (`docs/curriculum/module-01-blunder-cure.md`):** Deliver 12–16 verified FEN positions, move trees, and Coach Squirrel explanations to expand beyond the 10-drill MVP pack.
3. **Audit Existing 10 MVP Drills:** Run a quick pedagogical & chess-accuracy review of `src/data/mvpDrills.js` to ensure zero ambiguous alternatives or misleading hints.
