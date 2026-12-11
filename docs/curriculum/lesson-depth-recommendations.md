# Opening Lesson Depth Recommendations & V1.4 Scotch Game Prototype

**Author:** Chess Pedagogy & Curriculum Consultant  
**Triggered By:** Founder (800 Elo) V1.3 Playtest Feedback (*"The lessons are really very short; I think it would be interesting to offer more moves."*)  
**Verification:** **100% programmatically verified** via `src/chess/boardController.js` (`scotch_open_center` [6 player moves] & `scotch_kick_with_e5` [5 player moves], `0` illegal moves, `0` `safeAlts` allowing checkmate in 1)  
**Status:** Ready for PM, Dev & Marketing (V1.4 Deepening Sprint)

---

## 1. The Pedagogical Sweet Spot for Opening Lesson Depth

Our Founder nailed a classic chess-app design trap: **2–3 player moves feels like a flashcard, not an opening.**

### Why 2–3 Moves Is Too Short
- **Zero rhythm or muscle memory:** Clicking 2 moves takes ~5 seconds—over before your brain even registers the opening pattern.
- **Stranded in move-4 limbo:** Your Knights are half-asleep, your King is still stuck in the center, and you have no idea *what happens on move 5 and move 6* when your opponent keeps attacking.

### Why 12–15 Moves Is Too Long Under 1400 Elo
- Past move 7–8, real `<1400` opponents almost never stay in book. Memorizing move 12 of a GM mainline wastes time and creates frustration when your opponent plays a random move on move 5.

### The Exact Sweet Spot by Elo Tier

| Elo Tier | Recommended Depth | Target End-State of Every Line | Session Feel |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`<1000 Elo`)** | **5–6 player moves** | Full opening arc: *Core strike / trap defense → Piece development → Castled King or ironclad center!* | ~30–45 seconds per lesson—genuinely satisfying! |
| **Tier 2 (`1000–1400 Elo`)** | **6–7 player moves** | Complete thematic structure: *London pyramid + `Bd3` + `O-O`, or Caro-Kann `Bf5` + `e6` + `c5` + `Nc6`!* | ~45–60 seconds per lesson—real club mastery! |

### Should Lines Start From Move 1 (`INITIAL_FEN`)?
**Use the "Move-1 Core, Branch-Point Sideline" Rule:**
1. **Chapter 1 / Line 1 ("Core Setup"):** **ALWAYS start from `INITIAL_FEN` (Move 1)!** Playing `1. e4`, `2. Nf3`, `3. d4` from a fresh board builds genuine game-start muscle memory and makes the lesson feel like a real game.
2. **Chapter 2 / Line 2+ ("Specific Sideline / Trap"):** Start at the **branch point** (e.g., move 3–4 right before the opponent's key reply like `4...Nf6` or `4...Qb6`), so players aren't bored re-clicking `1. e4` ten times—while still playing **5–6 meaningful moves** *after* the branch!

---

## 2. Concrete V1.4 Prototype Upgrade: **The Scotch Game (`scotch_game`, `<1000`)**

Below are the upgraded, **100% `boardController.js`-verified** 5-to-6-move versions of both Scotch Game lines—ready for immediate V1.4 drop-in.

---

### Upgraded Line 1: `scotch_open_center` (**6 Player Moves** — From Move 1!)
- **Name:** `Crack the Center & Defend d4 Like a Fortress`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` *(Move 1 — `INITIAL_FEN`)*
- **Full Sequence:** `1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3!`
- **Verified Final FEN:** `r1b1k1nr/pppp1ppp/2n2q2/2b5/3NP3/2P1B3/PP3PPP/RN1QKB1R b KQkq - 0 6`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `player` | `['e2e4']` | `[]` | **Prompt:** `Kick off the Scotch Game! Claim the center and open highways for your Queen and Bishop.`<br>**Hint:** `Push your king's pawn two squares forward to e4!` <br>**Best:** `Boom! 1. e4 grabs the center immediately—let's see how Black answers.`<br>**Blunder:** `Start strong right down the middle—open the Scotch Game with 1. e4!` |
| 2 | `opponent` | `e7e5` | — | *(Auto-played: `1...e5`)* |
| 3 | `player` | `['g1f3']` | `[]` | **Prompt:** `Black matched you with e5! Develop your kingside Knight to attack e5 right away.`<br>**Hint:** `Jump your g1 Knight toward the center to f3!` <br>**Best:** `Clean! Nf3 develops with tempo and forces Black to defend their e5 pawn.`<br>**Blunder:** `Follow Golden Principles—develop your Knight to f3 to attack e5!` |
| 4 | `opponent` | `b8c6` | — | *(Auto-played: `2...Nc6`)* |
| 5 | `player` | `['d2d4']` | `['f1c4', 'b1c3']` | **Prompt:** `Skip the slow Italian buildup! Launch the Scotch Game by smashing open the center on move 3.`<br>**Hint:** `Push your d-pawn two squares right into the center—both your Queen and Knight back it up!` <br>**Best:** `Boom! 3. d4! You immediately open lines for both Bishops and force Black to react right now.`<br>**Blunder:** `Don't play shy! The whole point of the Scotch Game is striking the center immediately with d4!` |
| 6 | `opponent` | `e5d4` | — | *(Auto-played: `3...exd4`)* |
| 7 | `player` | `['f3d4']` | `['f1c4']` | **Prompt:** `Black traded off their central pawn! Recapture cleanly with your Knight to rule the middle of the board.`<br>**Hint:** `Bring your f3 Knight onto d4—keep your Queen safely tucked away for now.`<br>**Best:** `Textbook Scotch! Nxd4 puts a monster Knight right in the heart of the board.`<br>**Blunder:** `Recapture with your Knight (Nxd4!) so you keep your Queen safe and dominate the center!` |
| 8 | `opponent` | `f8c5` | — | *(Auto-played: `4...Bc5` — double-attacking d4!)* |
| 9 | `player` | `['c1e3']` | `['d4c6', 'd4b3']` | **Prompt:** `Black's Bishop and Knight are both aiming at your d4 Knight! Defend it calmly while developing a new piece.`<br>**Hint:** `Develop your dark-squared Bishop to e3 so it guards your d4 Knight like a bodyguard!` <br>**Best:** `Clean defense! Be3 develops with purpose and holds d4 like a rock.`<br>**Blunder:** `Watch d4! Ignoring Black's Bishop drops your Knight for free. Develop and defend with Be3!` |
| 10 | `opponent` | `d8f6` | — | *(Auto-played: `5...Qf6` — THE #1 Scotch test: 3 pieces attacking d4!)* |
| 11 | `player` | `['c2c3']` | `[]` | **Prompt:** `Alarm bells! Black's Queen just joined the pile-up—now THREE pieces attack your d4 Knight! Lock down d4 with a pawn.`<br>**Hint:** `Push your c-pawn one square to c3 so d4 becomes an unbreakable fortress!` <br>**Best:** `Ironclad! c3 turns d4 into concrete—next up are Bc4/Be2 and O-O with a dream Scotch position!` <br>**Blunder:** `Watch out—Black has three attackers on d4! Reinforce it solidly with c3 right now!` |

---

### Upgraded Line 2: `scotch_kick_with_e5` (**5 Player Moves** — Complete Anti-`4...Nf6` Plan!)
- **Name:** `Trade on c6, Kick with e5 & Dominate Space`
- **`startFen`:** `r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4` *(branch after `1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4`)*
- **Full Sequence:** `4...Nf6 5. Nxc6! bxc6 6. e5! Qe7 7. Qe2! Nd5 8. c4! Nb6 9. Nc3!`
- **Verified Final FEN:** `r1b1kb1r/p1ppqppp/1np5/4P3/2P5/2N5/PP2QPPP/R1B1KB1R b KQkq - 2 9`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `g8f6` | — | *(Auto-played: `4...Nf6` — attacking e4!)* |
| 2 | `player` | `['d4c6']` | `['b1c3']` | **Prompt:** `Black's Knight just attacked your e4 pawn! Before saving e4, trade Knights on c6 to wreck Black's queenside pawns.`<br>**Hint:** `Capture Black's c6 Knight with your d4 Knight—forcing Black to double their pawns!` <br>**Best:** `Nasty! Nxc6 forces bxc6 and ruins Black's pawn structure—now comes the real punch!` <br>**Blunder:** `Don't panic and drop e4! Take on c6 first to mess up Black's pawns and set up your e5 counter-punch!` |
| 3 | `opponent` | `b7c6` | — | *(Auto-played: `5...bxc6`)* |
| 4 | `player` | `['e4e5']` | `['f1d3', 'b1c3']` | **Prompt:** `Your e4 pawn is still attacked by Black's f6 Knight—save it by pushing forward and kicking that Knight out of town!` <br>**Hint:** `Push your e-pawn one square to e5! It escapes the attack AND bullies Black's f6 Knight.`<br>**Best:** `BOOM! e5 saves your pawn, grabs huge space, and puts Black's Knight on the run!` <br>**Blunder:** `Don't hang your e4 pawn! Push e5 to save it AND kick Black's Knight with tempo!` |
| 5 | `opponent` | `d8e7` | — | *(Auto-played: `6...Qe7` — pinning your e5 pawn to your King!)* |
| 6 | `player` | `['d1e2']` | `[]` | **Prompt:** `Sneaky! Black pinned your e5 pawn to your King so they didn't have to move their Knight yet. Unpin and defend e5 calmly!` <br>**Hint:** `Step your Queen up one square to e2—now e5 is rock-solid and Black's Knight MUST flee!` <br>**Best:** `Ice cold! Qe2 breaks the pin, defends e5, and forces Black's Knight to retreat!` <br>**Blunder:** `Careful—your e5 pawn is pinned to your King! Defend it and break the pin cleanly with Qe2!` |
| 7 | `opponent` | `f6d5` | — | *(Auto-played: `7...Nd5`)* |
| 8 | `player` | `['c2c4']` | `['b1c3', 'g2g3']` | **Prompt:** `Black's Knight hopped into the center on d5—don't let it get comfy! Kick it away again and claim massive space!` <br>**Hint:** `Push your c-pawn two squares to c4 to bully that Knight off d5!` <br>**Best:** `Relentless! c4 chases Black's Knight all the way to the edge and gives you a monster center!` <br>**Blunder:** `Keep the pressure on! Kick Black's central Knight right out of town with c4!` |
| 9 | `opponent` | `d5b6` | — | *(Auto-played: `8...Nb6`)* |
| 10 | `player` | `['b1c3']` | `['b2b3', 'g2g3']` | **Prompt:** `Black's pieces are tangled on the queenside! Finish strong by developing your Knight toward the center.`<br>**Hint:** `Bring your b1 Knight out to c3—controlling d5 and preparing Bf4/Bd2 and castling!` <br>**Best:** `Total domination! You wrecked Black's pawns, kicked their Knight twice, and developed smoothly—now cruise into the middlegame!` <br>**Blunder:** `Don't lose momentum—develop your queenside Knight to c3 to keep Black squeezed!` |

---

## 3. Smooth V1.4 Rollout Plan for the Remaining 6 Openings

Apply the exact same **5–6 player moves (`<1000`)** and **6–7 player moves (`1000–1400`)** upgrade across all remaining 12 lines in V1.4:

| Opening | Tier | Line 1 (Start from `INITIAL_FEN` → 5–6 moves) | Line 2 (Branch-point → 5–6 moves) |
| :--- | :--- | :--- | :--- |
| **`italian_starter`** | `under_1000` | `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 O-O 6. c3!` *(6 moves — full castled Italian!)* | `2...f6?? 3. Nxe5! fxe5 4. Qh5+ g6 5. Qxe5+ Qe7 6. Qxh8!` *(4–5 moves — actually winning the Rook!)* |
| **`anti_scholars_defense`** | `under_1000` | `1. e4 e5 2. Qh5 Nc6 3. Bc4 g6 4. Qf3 Nf6 5. Ne2 Bg7 6. O-O O-O` *(5–6 moves — safe castled King!)* | `2. Bc4 Nf6 3. Qf3 Nc6 4. d3 Nd4 5. Qd1 d5! 6. exd5 Nxd5` *(5 moves — crushing center!)* |
| **`fried_liver_shield`** | `under_1000` | `4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6!` *(5 moves — kicking the Knight out!)* | `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. Nc3 O-O 6. O-O d6` *(5–6 moves — solid setup!)* |
| **`london_system`** | `1000_to_1400` | `1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3!` *(7 moves — full London!)* | `4...Qb6 5. Qb3 Qxb3 6. axb3 cxd4 7. exd4 Nc6 8. Nd2` *(5–6 moves — open a-file mastery!)* |
| **`caro_kann`** | `1000_to_1400` | `1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. O-O Nc6` *(6 moves — full Advance counter!)* | `2. Bc4 d5 3. exd5 cxd5 4. Bb3 Nc6 5. Nf3 Bg4 6. O-O e6` *(5–6 moves — dream Hillbilly crush!)* |
| **`queens_gambit_slav`** | `1000_to_1400` | `1. d4 d5 2. c4 c6 3. Nc3 Nf6 4. Nf3 e6 5. e3 Nbd7 6. Bd3 Bd6` *(6 moves — full Semi-Slav!)* | `3. cxd5 cxd5 4. Nc3 Nf6 5. Nf3 Nc6 6. Bf4 Bf5 7. e3 e6` *(5–6 moves — active Exchange Slav!)* |

> **UX Tip for V1.4:** Keep the `Move {current} of {total}` progress counter in `SessionProgressBar` so players visibly feel the satisfying 5-to-6-move journey—and in `📖 Guided Learn`, the green arrow makes 6 moves fly by in 30 seconds while building real, lasting muscle memory!
