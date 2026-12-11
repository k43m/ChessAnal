# ChessNuts Opening Strategy Audit & V1.1 Two-Tier Curriculum Proposal

**Author:** Chess Pedagogy & Curriculum Consultant  
**Triggered By:** Founder & PM Field Report (Current Rating: **800 Elo**)  
**Scope:** Audit of `src/data/mvpDrills.js` (v1.0) + Practical Two-Tier Opening Strategy (`<1000 Elo` vs. `1000–1400 Elo`) + 10 Legally Verified V1.1 Opening & Anti-Trap Drills  
**Status:** Ready for PM, Dev, UI/UX & Founder Review

---

## Executive Summary (The Unfiltered Truth)

Our Founder hit the bullseye: **teaching a textbook move-2 London System (`1. d4 d5 2. Bf4`) to an 800-Elo player doesn't match the chaotic jungle they actually play in.**

At 600–950 Elo:
- **As Black**, you almost *never* face a calm, principled London System. You face **Wayward Queen (`2. Qh5`)**, **Scholar's Mate (`Bc4 + Qh5`)**, **Fried Liver (`Ng5` attacking f7)**, random early Queen raids, and Italian/Scotch pawn explosions.
- **As White**, even if you *want* to play the London System (`1. d4`), your 800-Elo opponents refuse to play `1...d5` like polite club players. They throw **Englund Gambits (`1...e5?!`)**, `1...Nc6`, copycat `2...Bf5`, or early Queen sorties at you—and autopilot London players blunder their d4 pawn on move 2!
- Worse, our current v1.0 drill pack has **three real chess/pedagogical bugs** (including a `safeAlt` that walks into **checkmate in 1**, a Scholar's Mate drill that makes *you* play hope chess instead of defending against it, and a London `safeAlt` that contradicts its own blunder warning).

**The Solution:** Split Opening Survival into a **User-Selectable 2-Tier Curriculum** (auto-suggested from Onboarding Skill Check and toggleable anytime in **Train** or **Settings**):
1. **Tier 1 — `<1000 Elo`: "Opening Survival & Anti-Chaos"** (Golden Principles + punishing cheap traps & weird gambits—zero rote 10-move theory).
2. **Tier 2 — `1000–1400 Elo`: "Club Repertoire Builder"** (Structured London System & Caro-Kann practical battlegrounds like `...c5`, `...Qb6`, Advance `3. e5 Bf5`, and the Hillbilly `2. Bc4`).

---

## Part 1 — Ruthless Audit of Current `MVP_DRILLS` (`src/data/mvpDrills.js`)

Below is a move-by-move pedagogical audit of all 10 v1.0 drills from a real **600–1000 Elo** player's perspective.

| # | Drill ID | Type / Elo | Verdict | Ruthless Diagnosis & Fix Needed |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `cct_back_rank_mate` | `cct` / 700 | **Fix `safeAlts`** | Good pattern, slightly bare board (fine for 650–700 Elo). **Bug:** `safeAlts: ['h2h3', 'g2g3']` rewards *missing checkmate in 1* (`Re8#`). Never give a passing grade for playing `h3` when you can checkmate immediately! Set `safeAlts: []`. |
| 2 | `cct_royal_fork` | `cct` / 900 | **CRITICAL CHESS BUG** | Great royal fork (`Nc7+`). **Critical Bug:** `safeAlts: ['d5c3']` is **literally a blunder into checkmate in 1**! After `1. Nc3??`, Black plays `1...Qe1#` (back-rank checkmate, verified via `boardController.js`). Remove `d5c3` immediately (`safeAlts: []`). |
| 3 | `cct_hanging_queen` | `cct` / 650 | **Keep (Warm-up)** | Clean 600-Elo onboarding warm-up. Just note it's an empty-board drill; in V1.1 we should add cluttered middlegame hanging-queen drills because 800-Elo players miss hanging pieces when the board is noisy, not when 3 pieces are left. |
| 4 | `reflex_free_bishop` | `reflex` / 650 | **Keep (Great!)** | **One of the best drills in v1.0.** Opponent plays `6...Bf5??` right into White's e4 pawn. 100% authentic 700-Elo blunder in a realistic opening position. |
| 5 | `reflex_mate_threat` | `reflex` / 750 | **PEDAGOGICAL MISMATCH** | **Backwards orientation!** `orientation: 'white'` puts the *player* in the seat of the Scholar's Mate spammer (`1. e4 e5 2. Qh5 Nc6 3. Bc4 a6?? 4. Qxf7#`), while the `explain_best` copy says *"now you won't fall for Scholar's Mate!"* We should **never** train under-1000 players to play `2. Qh5` hope chess. Flip the narrative: make the player **Black** defending against `2. Qh5` and `3. Bc4`! |
| 6 | `reflex_trapped_rook` | `reflex` / 800 | **Keep (Rename)** | Realistic 800-Elo "brainfart" (`8...Rxe4??` dropping a whole Rook to `Nxe4` or `dxe4`). Just a naming nitpick: the Rook isn't *trapped*, it's *suicidal/hanging*. |
| 7 | `opening_london_bf4` | `opening` / 850 | **Weak + Contradiction** | **1)** Only tests move 2 (`2. Bf4`) and the prompt literally tells you the square (*"to f4"*)—zero real thinking. **2)** Assumes Black politely plays `1...d5`, ignoring 800-Elo chaos (`1...e5?!`, `1...Nc6`). **3)** **Contradiction:** `safeAlts` includes `e2e3`, even though `explain_blunder` says *"If you block your Bishop in too early, it gets stuck behind your own pawns—play Bf4 first!"* |
| 8 | `opening_carokann_d5` | `opening` / 950 | **Too Robotic** | Same issue: tests move 2 (`2...d5`) when the prompt literally gives away the move. Doesn't teach what happens when White plays `2. Bc4` (Hillbilly), `3. e5` (Advance), or `2. Qh5`. Also `safeAlts: ['d7d6', 'g7g6']` completely betrays the point of `1...c6`. |
| 9 | `endgame_ladder_mate` | `endgame` / 750 | **Fix `safeAlts`** | Essential 750-Elo skill. **Bug:** `safeAlts: ['g1f2', 'g1g2']` accepts random King shuffles when `Rb8#` is checkmate in 1. Set `safeAlts: []`. |
| 10 | `endgame_pawn_promote` | `endgame` / 700 | **Too Trivial** | `k7/4P3/3K4/8/8/8/8/8 w` (`e8=Q`) is a 300-Elo "how rules work" click, not a 700-Elo endgame drill. At 700–1000 Elo, players blow winning endgames via **stalemate** or failing to **escort the pawn with their King**. Keep for `brand_new` (0–600) only, and replace for 700+ with King-and-Pawn escort / anti-stalemate drills. |

---

## Part 2 — Realistic Opening Strategy: `<1000 Elo` vs. `1000–1400 Elo`

### What 800-Elo Players *Actually* Face Every Day

Stop pretending 800-Elo games look like club tournaments. Here is the real street-fight reality:

- **When you play Black at 600–950 Elo:**
  - **~75% of games start with `1. e4`**, and half of those turn into immediate cheap-trap attacks:
    1. **Wayward Queen (`1. e4 e5 2. Qh5`)** — Players panic and push `2...g6??`, hanging e5 AND their h8 Rook.
    2. **Scholar's Mate (`2. Qh5 Nc6 3. Bc4`)** — Players autopilot `3...Nf6??` and get checkmated on f7.
    3. **Fried Liver / Knight Attack (`1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5`)** — Players play `4...Bc5??` or `4...h6??` and get forked on f7.
    4. **Bowdler / Early Bishop & Queen Chaos** — Opponents ignore development to throw two pieces at f7.
  - **You almost never face a disciplined London System as Black under 1000 Elo.**

- **When you play White at 600–950 Elo:**
  - If you play **`1. e4`**, Black constantly plays bizarre, unprincipled moves like **Damiano Defense (`2...f6??`)**, early `2...Qf6?!`, or copycat Italian (`3...Bc5`) where *White* forgets to castle and hangs a Knight with `4. Ng5?? Qxg5!`.
  - If you play **`1. d4` (London)**, Black rarely gives you the peaceful `1...d5 2. Bf4 Nf6 3. e3 e6` dream. Instead you get hit with **Englund Gambit (`1. d4 e5?!`)** (where autopilot `2. Bf4??` hangs a free pawn!), `1...Nc6`, or copycat `2...Bf5`.

### Proposed 2-Tier User-Selectable Opening Curriculum

Align directly with `OnboardingFlow` Skill Check (`brand_new`, `under_800`, `800_to_1100`, `1100_to_1400`) and expose a clean **Tier Switcher** inside the **Train → Opening Survival** card AND **Settings**:

| Tier ID | Display Name | Default For Onboarding Bands | Core Philosophy | What You Drill |
| :--- | :--- | :--- | :--- | :--- |
| `under_1000` | **Under 1000: Anti-Chaos & Survival** | `brand_new`, `under_800` *(default for 800 Elo!)* | **Survive the first 6 moves without blundering.** Golden Opening Principles (center, develop Knights & Bishops, castle early) + crushing the 5 most common cheap traps—whether you play `1. e4` or `1. d4`. | Defending Wayward Queen (`2...Nc6`), crushing Scholar's Mate (`3...g6!`), stopping Fried Liver (`4...d5!`), punishing Damiano (`3. Nxe5!`), anti-autopilot vs Englund (`2. dxe5!`), and castling instead of hope-chess (`4. O-O`). |
| `1000_to_1400` | **1000–1400: Club Repertoire Builder** | `800_to_1100` *(opt-in)*, `1100_to_1400` | **Play a real, repeatable system with a plan.** Once opponents stop hanging pieces on move 3, structured systems like the **London System** (White) and **Caro-Kann** (Black) become cheat codes. | London Pyramid vs `...c5` (`4. c3!`), London Defense vs `...Qb6` (`5. Qb3!`), Caro-Kann Advance (`3...Bf5!` before `...e6`), and punishing the Hillbilly Attack (`2. Bc4 d5!`). |

> **UX Recommendation for PM & UI/UX:** Let **any user** toggle freely between `<1000 Anti-Chaos` and `1000–1400 Repertoire` right inside the **Opening Survival** card (e.g., a 2-pill segmented control: `Under 1000` | `1000–1400`). An 800-Elo player who *wants* to peek at the London System can switch anytime, while by default they get drills that save their rating *tonight*.

---

## Part 3 — Concrete, Legally Verified V1.1 Opening & Anti-Trap Drill Pack (10 Drills)

Every single `preFen`, `opponentMove`, `fen`, `bestMoves`, and `safeAlts` below has been **100% verified against `src/chess/boardController.js`** (exact FEN match including halfmove/fullmove clocks and en-passant squares, plus full legal move validation).

### Tier 1: `under_1000` — "Opening Survival & Anti-Chaos" (6 Drills: 3 Black, 3 White)

---

#### Drill 1: `open_u1000_stop_wayward_e5`
- **Tier:** `under_1000` | **Elo Band:** `650` | **Orientation:** `black` | **Type:** `opening`
- **Line:** `1. e4 e5 2. Qh5` *(Wayward Queen — Don't Panic-Push `g6`!)*
- **`preFen`:** `rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2`
- **`opponentMove`:** `{ from: 'd1', to: 'h5' }`
- **`fen`:** `rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2`
- **`bestMoves`:** `['b8c6']`
- **`safeAlts`:** `['d7d6', 'd8e7']`
- **Copy (Plain English, Coach Squirrel / GothamChess tone):**
  - **Title:** `Wayward Queen: Stay Cool`
  - **Prompt:** `White just threw their Queen out on move 2! Your e5 pawn is under attack—defend it calmly while developing a piece.`
  - **Hint:** `Don't push g6 yet! That leaves your e5 pawn hanging to a royal check that wins your corner Rook. Bring a Knight out to guard e5 first.`
  - **Explain Best:** `Ice in your veins! Nc6 develops a Knight AND protects e5. Now White's Queen is just a big target you'll kick around for free!`
  - **Explain Blunder:** `Hold on! Never rush g6 when e5 is undefended—Qxe5+ forks your King and your Rook on h8! Defend e5 first with Nc6.`

---

#### Drill 2: `open_u1000_crush_scholars_mate`
- **Tier:** `under_1000` | **Elo Band:** `750` | **Orientation:** `black` | **Type:** `opening`
- **Line:** `1. e4 e5 2. Qh5 Nc6 3. Bc4` *(Crushing Scholar's Mate)*
- **`preFen`:** `r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3`
- **`opponentMove`:** `{ from: 'f1', to: 'c4' }`
- **`fen`:** `r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3`
- **`bestMoves`:** `['g7g6']`
- **`safeAlts`:** `['d8e7', 'd8f6']`
- **Copy:**
  - **Title:** `Shut Down Scholar's Mate`
  - **Prompt:** `Red alert! White is threatening Qxf7# checkmate next move. Block the mate AND kick that greedy Queen out of your yard!`
  - **Hint:** `Your e5 pawn is already safe now—push a pawn to slam the door on f7 and attack White's Queen at the same time!`
  - **Explain Best:** `Boom! Because Nc6 already guards e5, g6 blocks checkmate AND forces the Queen to run away. That's how you bully Scholar's Mate!`
  - **Explain Blunder:** `Watch f7! Playing Nf6 or ignoring the threat lets White play Qxf7# checkmate on the spot. Slam the door with g6!`

---

#### Drill 3: `open_u1000_defend_fried_liver`
- **Tier:** `under_1000` | **Elo Band:** `850` | **Orientation:** `black` | **Type:** `opening`
- **Line:** `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5` *(Stopping the Fried Liver)*
- **`preFen`:** `r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4`
- **`opponentMove`:** `{ from: 'f3', to: 'g5' }`
- **`fen`:** `r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4`
- **`bestMoves`:** `['d7d5']`
- **`safeAlts`:** `[]`
- **Copy:**
  - **Title:** `Freeze the Fried Liver`
  - **Prompt:** `White's Knight and Bishop are gang-attacking your weak f7 pawn! Cut off the Bishop's diagonal right now.`
  - **Hint:** `You can't just defend f7 passively—push your d-pawn two squares to block the c4 Bishop and fight for the center!`
  - **Explain Best:** `Chef's kiss! d5 slams the Bishop's diagonal shut and stops Nxf7 cold. You just neutralized the #1 trap under 1000 Elo!`
  - **Explain Blunder:** `Danger! Moves like Bc5 or h6 walk straight into Nxf7, forking your Queen and Rook. Always cut off the Bishop with d5!`

---

#### Drill 4: `open_u1000_punish_damiano`
- **Tier:** `under_1000` | **Elo Band:** `750` | **Orientation:** `white` | **Type:** `opening`
- **Line:** `1. e4 e5 2. Nf3 f6??` *(Punishing "Never Play f6!")*
- **`preFen`:** `rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2`
- **`opponentMove`:** `{ from: 'f7', to: 'f6' }`
- **`fen`:** `rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3`
- **`bestMoves`:** `['f3e5']`
- **`safeAlts`:** `['f1c4', 'd2d4']`
- **Copy:**
  - **Title:** `Rule #1: Punish f6!`
  - **Prompt:** `Black just broke the golden rule by defending e5 with their f-pawn! Take the pawn anyway—if they recapture, Qh5+ destroys them.`
  - **Hint:** `Look at your Knight on f3: snagging e5 looks crazy, but if Black takes back with fxe5, your Queen storms into h5 with a killer check!`
  - **Explain Best:** `Nxe5! Pure punishment! If Black plays fxe5, Qh5+ wins the e5 pawn back with a crushing attack (and wins the h8 Rook if they play g6!).`
  - **Explain Blunder:** `Too polite! When your opponent opens the dangerous diagonal next to their King with f6, strike immediately with Nxe5!`

---

#### Drill 5: `open_u1000_crush_englund`
- **Tier:** `under_1000` | **Elo Band:** `850` | **Orientation:** `white` | **Type:** `opening`
- **Line:** `1. d4 e5?!` *(Anti-Autopilot vs. the Englund Gambit)*
- **`preFen`:** `rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1`
- **`opponentMove`:** `{ from: 'e7', to: 'e5' }`
- **`fen`:** `rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq e6 0 2`
- **`bestMoves`:** `['d4e5']`
- **`safeAlts`:** `['e2e3']`
- **Copy:**
  - **Title:** `No Autopilot! Grab the Free Pawn`
  - **Prompt:** `You wanted a calm d4 game, and Black threw e5 right at your face! Don't autopilot Bf4—check what's actually hanging.`
  - **Hint:** `Black's e5 pawn has zero defenders, and it's attacking your d4 pawn! Just take it for free.`
  - **Explain Best:** `Yoink! Never play opening moves on autopilot—if you played Bf4 blindly, Black would take your d4 pawn for free. Take dxe5 and smile!`
  - **Explain Blunder:** `Autopilot alert! Playing Bf4 or Nf3 here lets Black capture exd4 for free. Always check what your opponent's last move attacks!`

---

#### Drill 6: `open_u1000_golden_castle`
- **Tier:** `under_1000` | **Elo Band:** `700` | **Orientation:** `white` | **Type:** `opening`
- **Line:** `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5` *(Golden Principle: Castle First, Don't Hang Ng5!)*
- **`preFen`:** `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3`
- **`opponentMove`:** `{ from: 'f8', to: 'c5' }`
- **`fen`:** `r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4`
- **`bestMoves`:** `['e1g1']`
- **`safeAlts`:** `['c2c3', 'd2d3', 'b1c3']`
- **Copy:**
  - **Title:** `Golden Rule: Castle to Safety`
  - **Prompt:** `Your Knight and Bishop are out, and Black just played Bc5. Tuck your King into a cozy fortress—and resist any reckless Knight jumps!`
  - **Hint:** `The path between your King and h1 Rook is completely clear. Castle kingside now!`
  - **Explain Best:** `Textbook! Castling keeps your King safe and brings your Rook into the game. Bonus win: you didn't fall for 4. Ng5?? which hangs the Knight to Qxg5!`
  - **Explain Blunder:** `Whoa—be careful! Jumping to g5 here hangs your Knight to Black's Queen (Qxg5!), and random edge pawn pushes waste time. Castle with O-O!`

---

### Tier 2: `1000_to_1400` — "Club Repertoire Builder" (4 Drills: 2 London White, 2 Caro-Kann Black)

---

#### Drill 7: `open_1000_london_vs_c5`
- **Tier:** `1000_to_1400` | **Elo Band:** `1100` | **Orientation:** `white` | **Type:** `opening`
- **Line:** `1. d4 d5 2. Bf4 Nf6 3. e3 c5` *(London System: Complete the Pyramid vs. `...c5`)*
- **`preFen`:** `rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR b KQkq - 0 3`
- **`opponentMove`:** `{ from: 'c7', to: 'c5' }`
- **`fen`:** `rnbqkb1r/pp2pppp/5n2/2pp4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq c6 0 4`
- **`bestMoves`:** `['c2c3']`
- **`safeAlts`:** `['g1f3', 'b1d2']`
- **Copy:**
  - **Title:** `London Pyramid vs. c5`
  - **Prompt:** `Black just struck your center with c5—the #1 test against the London! Reinforce your d4 pawn and build your rock-solid pyramid.`
  - **Hint:** `Don't panic-trade with dxc5 and don't block your c-pawn with Nc3! Support d4 with your c-pawn.`
  - **Explain Best:** `Rock-solid! c3 completes the classic London pawn triangle (c3-d4-e3). If Black trades cxd4, you recapture exd4 and own the board.`
  - **Explain Blunder:** `Hold your structure! Trading dxc5 gives up your center and develops Black's Bishop for free, while Nc3 blocks your c-pawn. Play c3!`

---

#### Drill 8: `open_1000_london_vs_qb6`
- **Tier:** `1000_to_1400` | **Elo Band:** `1200` | **Orientation:** `white` | **Type:** `opening`
- **Line:** `1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3 Qb6` *(London System: Defending b2 vs. `...Qb6`)*
- **`preFen`:** `r1bqkbnr/pp2pppp/2n5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR b KQkq - 0 4`
- **`opponentMove`:** `{ from: 'd8', to: 'b6' }`
- **`fen`:** `r1b1kbnr/pp2pppp/1qn5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR w KQkq - 1 5`
- **`bestMoves`:** `['d1b3']`
- **`safeAlts`:** `['d1c2', 'd1c1']`
- **Copy:**
  - **Title:** `London Shield: Meet Qb6`
  - **Prompt:** `Your dark-squared Bishop left b2 undefended, and Black's Queen just pounced! Defend b2 cleanly without weakening your pawns.`
  - **Hint:** `Skip b3 (it creates holes!). Bring your own Queen out to b3 to guard b2 and challenge Black's Queen head-on.`
  - **Explain Best:** `Grandmaster-approved! Qb3 protects b2 cleanly—and if Black trades Queens (Qxb3 axb3), your a1 Rook wakes up on a wide-open file!`
  - **Explain Blunder:** `Careful! Leaving b2 hanging drops a pawn and wrecks your queenside, while pushing b3 weakens your light squares. Answer Qb6 with Qb3!`

---

#### Drill 9: `open_1000_carokann_advance_bf5`
- **Tier:** `1000_to_1400` | **Elo Band:** `1050` | **Orientation:** `black` | **Type:** `opening`
- **Line:** `1. e4 c6 2. d4 d5 3. e5` *(Caro-Kann Advance: Free Your Bishop Before `...e6`!)*
- **`preFen`:** `rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3`
- **`opponentMove`:** `{ from: 'e4', to: 'e5' }`
- **`fen`:** `rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3`
- **`bestMoves`:** `['c8f5']`
- **`safeAlts`:** `['c6c5']`
- **Copy:**
  - **Title:** `Caro-Kann: Free the Bishop!`
  - **Prompt:** `White pushed e5 to grab space (the Advance Variation). Don't trap your light-squared Bishop behind e6—get it outside the pawn chain first!`
  - **Hint:** `Before you ever play e6 in the Caro-Kann, slide your c8 Bishop out onto an active diagonal!`
  - **Explain Best:** `Now you're playing real Caro-Kann! Bf5 gets your Bishop outside the pawn chain so you can play e6 next with zero trapped pieces.`
  - **Explain Blunder:** `Trap alert! Playing e6 right away locks your c8 Bishop in prison behind your own pawns for half the game. Play Bf5 first!`

---

#### Drill 10: `open_1000_carokann_vs_hillbilly`
- **Tier:** `1000_to_1400` | **Elo Band:** `1100` | **Orientation:** `black` | **Type:** `opening`
- **Line:** `1. e4 c6 2. Bc4` *(Caro-Kann: Punishing the Hillbilly Attack)*
- **`preFen`:** `rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2`
- **`opponentMove`:** `{ from: 'f1', to: 'c4' }`
- **`fen`:** `rnbqkbnr/pp1ppppp/2p5/8/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2`
- **`bestMoves`:** `['d7d5']`
- **`safeAlts`:** `[]`
- **Copy:**
  - **Title:** `Caro-Kann: Smash the Hillbilly`
  - **Prompt:** `White skipped d4 and threw their Bishop to c4 hoping for quick tricks! Strike the center and kick that Bishop immediately.`
  - **Hint:** `Your c6 pawn is waiting to back up a central punch—push d5 to attack White's Bishop with tempo!`
  - **Explain Best:** `Smacked right back! d5 grabs the center AND forces White's Bishop to move again. After exd5 cxd5, Black has a dream center!`
  - **Explain Blunder:** `Don't play shy! White's c4 Bishop is a juicy target—strike the center immediately with d5 and take over the game!`

---

## Implementation Handoff Notes (For PM, Dev, UI/UX & Marketing)

1. **Immediate V1.0 Bug Fixes (High Priority for Dev):**
   - `cct_royal_fork`: Remove `d5c3` from `safeAlts` (it hangs `Qe1#` checkmate in 1!).
   - `cct_back_rank_mate` & `endgame_ladder_mate`: Clear `safeAlts: []` so missing mate-in-1 is never graded as "safe".
   - `reflex_mate_threat`: Replace or flip orientation so the user *defends* against Scholar's Mate rather than playing it.
2. **Schema Addition (Dev — `src/data/mvpDrills.js` & `src/state/profileStore.js`):**
   - Add optional `tier: 'under_1000' | '1000_to_1400'` field on `opening` drills and `openingTier` preference on user profile (default `'under_1000'` for `brand_new` / `under_800`, `'1000_to_1400'` for `1100_to_1400`, user-selectable anytime).
   - Support animating `preFen` + `opponentMove` before the player's turn on `opening` drills too (already supported on `reflex` drills!) so the user *feels* the opponent throwing `2. Qh5`, `4. Ng5`, `1...e5?!`, or `4...Qb6` at them!
3. **UI/UX (`TrainHub` & `SettingsDrawer`):**
   - Add a clean 2-option pill toggle on the **Opening Survival** card: `Under 1000 (Anti-Chaos)` | `1000–1400 (Repertoire)`.
4. **Marketing (`locales/en.json` & `locales/fr.json`):**
   - Use the plain-English copy drafted above for all 10 new `drills.open_*` keys and mirror into `locales/fr.json`.
