# ChessNuts V1.5 Chapter 2 Opening Expansion — 7 New 5-Move Sideline & Trap Lines

**Author:** Chess Pedagogy & Curriculum Consultant  
**Task:** V1.5 Sprint 8 (`CN-029`) — Add Chapter 2 (*"Weird Moves & Key Sidelines"*) to ALL 7 Openings  
**Verification:** **100% programmatically verified** via `src/chess/boardController.js` (`7/7` lines, `35/35` player steps, `0` illegal moves, `0` `safeAlts` allowing checkmate in 1)  
**Status:** Ready for Dev & Marketing Implementation

---

## Chapter 2 Overview (+7 Lines / +35 Interactive Player Moves)

| # | Opening ID | Tier | Side | Chapter 2 Title | New Line ID (5 Player Moves) | Core Lesson |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `italian_starter` | `under_1000` | `white` | `Ch. 2: Weird Moves & Traps` | `italian_vs_early_qh4` | Punish `2...Qh4?!` + `3...Bc5` early Queen raid & castle! |
| 2 | `scotch_game` | `under_1000` | `white` | `Ch. 2: Weird Moves & Traps` | `scotch_vs_passive_d6` | Crush `3...d6?!` with `dxe5`, `Qxd8+!`, and free `Nxe5!` |
| 3 | `anti_scholars_defense` | `under_1000` | `black` | `Ch. 2: Sneaky Move Orders` | `scholars_vs_bc4_qf3` | Neutralize `2. Qf3` + `3. Bc4` calmly & castle safely! |
| 4 | `fried_liver_shield` | `under_1000` | `black` | `Ch. 2: Quiet Italian Replies` | `fried_liver_vs_quiet_d3` | Beat `4. d3` with `Bc5`, `O-O`, `d6`, `h6`, and `Be6!` |
| 5 | `london_system` | `1000_to_1400` | `white` | `Ch. 2: "The Noob Setup"` | `london_vs_noob_nc6` | Punish `2...Nc6?!` (blocked c-pawn) with `c4!`, `Nc3`, `Qb3!` |
| 6 | `caro_kann` | `1000_to_1400` | `black` | `Ch. 2: The Exchange Caro` | `caro_kann_exchange_plan` | Active piece plan vs. `3. exd5 cxd5`: `Nc6`, `Nf6`, `Bg4!`, `Qd7!` |
| 7 | `queens_gambit_slav` | `1000_to_1400` | `black` | `Ch. 2: Quiet 3. e3 Sideline` | `slav_vs_quiet_e3` | Free the c8 Bishop cleanly (`4...Bf5!`) before `...e6`! |

---

## Tier 1 (`under_1000`) — Chapter 2 Lines

### 1. `italian_starter` (Ch. 2) → `italian_vs_early_qh4` (**5 Player Moves**)
- **Name (`openings.lines.italian_vs_early_qh4.name`):** `Punish Early ...Qh4?! Queen Raids`
- **`startFen`:** `rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2` *(after `1. e4 e5 2. Bc4`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d8h4` | — | *(Auto-played: `2...Qh4?!` — early Queen raid attacking e4!)* |
| 2 | `player` | `['d2d3']` | `['b1c3', 'd1e2']` | **Prompt:** `Black threw their Queen out on move 2 attacking e4! Stay cool—defend e4 cleanly without panicking.`<br>**Hint:** `Push d3 (or develop Nc3) to protect e4 solidly and open your c1 Bishop!` <br>**Best:** `Ice cold! d3 guards e4 like a rock—now let's see if Black tries Scholar's Mate!` <br>**Blunder:** `Don't push g3 while e4 is undefended (Qxe4+ forks King and Rook!). Defend e4 first with d3!` |
| 3 | `opponent` | `f8c5` | — | *(Auto-played: `3...Bc5` — threatening `Qxf2#`!)* |
| 4 | `player` | `['g2g3']` | `['d1e2', 'd1f3']` | **Prompt:** `Red alert! Black is threatening Qxf2# checkmate! Now that e4 is safe, block the mate AND kick that Queen!` <br>**Hint:** `Push your g-pawn one square to g3—slams f2 shut and bullies Black's Queen!` <br>**Best:** `Boom! g3 stops checkmate and sends Black's Queen scrambling!` <br>**Blunder:** `Watch f2! Ignoring Bc5 + Qh4 lets Black play Qxf2# checkmate! Slam the door with g3!` |
| 5 | `opponent` | `h4f6` | — | *(Auto-played: `4...Qf6` — STILL threatening `Qxf2#`!)* |
| 6 | `player` | `['g1f3']` | `['d1f3']` | **Prompt:** `Black retreated to f6 and is STILL eyeing f2 checkmate! Block the f-file cleanly while developing your Knight.`<br>**Hint:** `Jump your g1 Knight right between Black's Queen and f2!` <br>**Best:** `Shutdown complete! Nf3 blocks f2, develops a piece, and leaves Black's Queen looking silly.`<br>**Blunder:** `Don't blink—Black is still aiming at f2! Block the Queen cleanly with Nf3!` |
| 7 | `opponent` | `d7d6` | — | *(Auto-played: `5...d6`)* |
| 8 | `player` | `['b1c3']` | `['e1g1', 'c1g5']` | **Prompt:** `You're way ahead in development! Bring out your queenside Knight—eyeing a nasty leap to d5 later.`<br>**Hint:** `Develop your b1 Knight to c3 to control the center and threaten Nd5!` <br>**Best:** `Awesome! Nc3 develops smoothly and puts Black's Queen under constant threat of Nd5!` <br>**Blunder:** `Keep developing your army—bring your queenside Knight out to c3!` |
| 9 | `opponent` | `g8e7` | — | *(Auto-played: `6...Nge7`)* |
| 10 | `player` | `['e1g1']` | `['c1g5', 'c3d5']` | **Prompt:** `Finish your anti-chaos masterclass! Tuck your King safely into the corner.`<br>**Hint:** `Castle kingside with O-O so your King is completely safe and your Rook wakes up!` <br>**Best:** `Flawless! Castled King, full development, and Black's early Queen raid totally backfired!` <br>**Blunder:** `Don't leave your King in the middle—castle kingside with O-O now!` |

---

### 2. `scotch_game` (Ch. 2) → `scotch_vs_passive_d6` (**5 Player Moves**)
- **Name (`openings.lines.scotch_vs_passive_d6.name`):** `Crush Passive 3...d6?! & Win a Free Pawn`
- **`startFen`:** `r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq d3 0 3` *(after `1. e4 e5 2. Nf3 Nc6 3. d4`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d7d6` | — | *(Auto-played: `3...d6?!` — super common passive 800-Elo reply!)* |
| 2 | `player` | `['d4e5']` | `['f1b5', 'b1c3']` | **Prompt:** `Black refused to take on d4 and played passive d6! Trade pawns immediately to blow open the d-file.`<br>**Hint:** `Capture on e5 with your d4 pawn—forcing Black to trade and opening the d-file!` <br>**Best:** `Sharp! dxe5 opens the d-file right toward Black's Queen and uncastled King!` <br>**Blunder:** `Punish passive play! Take on e5 immediately to rip open the center!` |
| 3 | `opponent` | `d6e5` | — | *(Auto-played: `4...dxe5`)* |
| 4 | `player` | `['d1d8']` | `[]` | **Prompt:** `The d-file is wide open! Trade Queens with check to rip away Black's castling rights or pull their c6 Knight off defense!` <br>**Hint:** `Capture Black's Queen on d8 with check!` <br>**Best:** `Boom! Qxd8+! If Black takes with Kxd8 they lose castling—and if they take with Nxd8, watch what happens to e5!` <br>**Blunder:** `Don't miss the open d-file! Trade Queens immediately with Qxd8+!` |
| 5 | `opponent` | `c6d8` | — | *(Auto-played: `5...Nxd8` — abandoning the e5 pawn!)* |
| 6 | `player` | `['f3e5']` | `[]` | **Prompt:** `AHA! Black's c6 Knight just abandoned the e5 pawn to recapture your Queen! Scoop up that free central pawn!` <br>**Hint:** `Capture Black's undefended e5 pawn with your f3 Knight!` <br>**Best:** `YOINK! Nxe5 wins a completely free central pawn on move 6! Classic Scotch punishment!` <br>**Blunder:** `Free lunch alert! Black's e5 pawn has zero defenders—grab it with Nxe5!` |
| 7 | `opponent` | `f8d6` | — | *(Auto-played: `6...Bd6` — attacking your e5 Knight!)* |
| 8 | `player` | `['e5c4']` | `['e5f3']` | **Prompt:** `Black's Bishop attacked your Knight! Save it actively by jumping to c4 and counterattacking Black's Bishop!` <br>**Hint:** `Jump your e5 Knight to c4—safe AND attacking Black's d6 Bishop!` <br>**Best:** `Smooth! Nc4 keeps your Knight active and puts pressure right back on Black's Bishop!` <br>**Blunder:** `Don't leave your e5 Knight hanging! Jump it actively to c4!` |
| 9 | `opponent` | `g8f6` | — | *(Auto-played: `7...Nf6` — attacking e4!)* |
| 10 | `player` | `['b1c3']` | `['c4d6', 'f1d3']` | **Prompt:** `Black's Knight attacked your e4 pawn! Defend e4 cleanly while developing your queenside Knight.`<br>**Hint:** `Develop your b1 Knight to c3 to guard e4 like a rock!` <br>**Best:** `Up a clean pawn, active pieces, zero weaknesses—3...d6?! officially crushed!` <br>**Blunder:** `Guard your e4 pawn while developing—bring your Knight out to c3!` |

---

### 3. `anti_scholars_defense` (Ch. 2) → `scholars_vs_bc4_qf3` (**5 Player Moves**)
- **Name (`openings.lines.scholars_vs_bc4_qf3.name`):** `Beat the Sneaky 2. Qf3 + 3. Bc4 Order`
- **`startFen`:** `rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2` *(after `1. e4 e5`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d1f3` | — | *(Auto-played: `2. Qf3` — sneaky early Queen raid!)* |
| 2 | `player` | `['g8f6']` | `['b8c6']` | **Prompt:** `White brought their Queen to f3 on move 2, setting up Scholar's Mate! Shut it down BEFORE Bc4 even arrives.`<br>**Hint:** `Develop your g8 Knight to f6—blocking the f-file permanently so Qxf7# is impossible!` <br>**Best:** `Smart! Nf6 blocks the Queen's path to f7 on the spot and develops cleanly.`<br>**Blunder:** `Stop the f7 threat right now—jump your Knight to f6 to block White's Queen!` |
| 3 | `opponent` | `f1c4` | — | *(Auto-played: `3. Bc4` — still hoping you blunder!)* |
| 4 | `player` | `['b8c6']` | `['f8c5']` | **Prompt:** `Your f6 Knight already shields f7! Keep developing fast and eye the juicy d4 square.`<br>**Hint:** `Bring your b8 Knight out to c6—threatening ...Nd4! to bully White's Queen!` <br>**Best:** `Awesome! Both Knights out while White's Queen blocks their own g1 Knight!` <br>**Blunder:** `Stay ahead in development—bring your queenside Knight out to c6!` |
| 5 | `opponent` | `c2c3` | — | *(Auto-played: `4. c3` — stopping `...Nd4`)* |
| 6 | `player` | `['f8c5']` | `['f8e7', 'd7d6']` | **Prompt:** `White stopped Nd4, so keep developing your pieces! Bring your dark-squared Bishop out to an active diagonal.`<br>**Hint:** `Slide your f8 Bishop to c5—clearing the way to castle kingside!` <br>**Best:** `Textbook! Bc5 controls the center and gets you one move away from castling.`<br>**Blunder:** `Develop your dark-squared Bishop to c5 so your King can castle fast!` |
| 7 | `opponent` | `d2d3` | — | *(Auto-played: `5. d3`)* |
| 8 | `player` | `['d7d6']` | `['e8g8']` | **Prompt:** `Cement your e5 pawn and open the diagonal for your light-squared Bishop!` <br>**Hint:** `Push your d-pawn one square to d6.`<br>**Best:** `Clean and solid! d6 guards e5 and frees your c8 Bishop to join the party.`<br>**Blunder:** `Free your last minor piece cleanly—push d6!` |
| 9 | `opponent` | `g1e2` | — | *(Auto-played: `6. Ne2`)* |
| 10 | `player` | `['e8g8']` | `['c8g4', 'c8e6']` | **Prompt:** `Finish your development like a pro—tuck your King into safety!` <br>**Hint:** `Castle kingside with O-O!` <br>**Best:** `Effortless survival! Castled King, active pieces, and White's early Queen raid achieved nothing!` <br>**Blunder:** `Don't leave your King in the center—castle kingside with O-O!` |

---

### 4. `fried_liver_shield` (Ch. 2) → `fried_liver_vs_quiet_d3` (**5 Player Moves**)
- **Name (`openings.lines.fried_liver_vs_quiet_d3.name`):** `Beat the Quiet 4. d3 Italian Setup`
- **`startFen`:** `r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4` *(after `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d2d3` | — | *(Auto-played: `4. d3` — White skips Fried Liver!)* |
| 2 | `player` | `['f8c5']` | `['f8e7']` | **Prompt:** `No Fried Liver today—White played a calm d3! Develop your dark-squared Bishop actively and prepare to castle.`<br>**Hint:** `Slide your f8 Bishop out to c5—aiming at f2 and clearing your kingside!` <br>**Best:** `Classic Italian! Bc5 develops actively and gets your King ready to castle.`<br>**Blunder:** `Bring out your dark-squared Bishop to c5 so you can castle next move!` |
| 3 | `opponent` | `e1g1` | — | *(Auto-played: `5. O-O`)* |
| 4 | `player` | `['e8g8']` | `['d7d6']` | **Prompt:** `White castled—now match them and tuck your King safely away!` <br>**Hint:** `Castle kingside with O-O right now!` <br>**Best:** `Safe and sound! Your King is cozy and your Rook is ready for action.`<br>**Blunder:** `Keep your King safe—castle kingside with O-O!` |
| 5 | `opponent` | `b1c3` | — | *(Auto-played: `6. Nc3`)* |
| 6 | `player` | `['d7d6']` | `['h7h6', 'a7a6']` | **Prompt:** `Reinforce your e5 pawn and open the diagonal for your light-squared Bishop.`<br>**Hint:** `Push your d-pawn one square to d6!` <br>**Best:** `Solid! d6 protects e5 and wakes up your c8 Bishop.`<br>**Blunder:** `Support your e5 pawn and free your c8 Bishop cleanly with d6!` |
| 7 | `opponent` | `c1g5` | — | *(Auto-played: `7. Bg5` — pinning your f6 Knight!)* |
| 8 | `player` | `['h7h6']` | `['c8e6']` | **Prompt:** `White pinned your f6 Knight with Bg5! Put the question to that Bishop right away.`<br>**Hint:** `Push your h-pawn one square to h6 to make White's Bishop decide!` <br>**Best:** `Confident! h6 creates breathing room for your King and forces the Bishop back.`<br>**Blunder:** `Don't let the pin sit comfortably—ask the Bishop a question with h6!` |
| 9 | `opponent` | `g5h4` | — | *(Auto-played: `8. Bh4`)* |
| 10 | `player` | `['c8e6']` | `['g7g5']` | **Prompt:** `Finish developing your last minor piece AND challenge White's strong c4 Bishop!` <br>**Hint:** `Bring your c8 Bishop to e6 to neutralize White's Italian Bishop!` <br>**Best:** `Rock-solid! Every single piece developed, safe King, and zero weaknesses!` <br>**Blunder:** `Develop your c8 Bishop cleanly to e6 to neutralize White's c4 Bishop!` |

---

## Tier 2 (`1000_to_1400`) — Chapter 2 Lines

### 5. `london_system` (Ch. 2) → `london_vs_noob_nc6` (**5 Player Moves**)
- **Name (`openings.lines.london_vs_noob_nc6.name`):** `Crush "The Noob Setup" (2...Nc6?!)`
- **`startFen`:** `rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2` *(after `1. d4 d5 2. Bf4`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `b8c6` | — | *(Auto-played: `2...Nc6?!` — blocking their own c-pawn!)* |
| 2 | `player` | `['e2e3']` | `['g1f3', 'b1c3']` | **Prompt:** `Black played "The Noob Setup" (2...Nc6?!), blocking their own c-pawn! Build your rock-solid London foundation.`<br>**Hint:** `Push e3 to cement d4 and open your light-squared Bishop's diagonal.`<br>**Best:** `Calm and strong! Since Black can't play ...c5, you're about to take over the whole center!` <br>**Blunder:** `Build your London structure cleanly first—support d4 with e3!` |
| 3 | `opponent` | `g8f6` | — | *(Auto-played: `3...Nf6`)* |
| 4 | `player` | `['g1f3']` | `['b1c3', 'c2c4']` | **Prompt:** `Develop your kingside Knight to control the e5 square and prepare to seize space.`<br>**Hint:** `Jump your g1 Knight to f3.`<br>**Best:** `Textbook! Nf3 locks down e5—now get ready for a bold central punch!` <br>**Blunder:** `Keep developing smoothly—bring your kingside Knight out to f3!` |
| 5 | `opponent` | `c8f5` | — | *(Auto-played: `4...Bf5`)* |
| 6 | `player` | `['c2c4']` | `['f1b5', 'f1d3']` | **Prompt:** `Because Black blocked their c-pawn with Nc6, they can't counter with ...c5! Punish it by striking the center with c4!` <br>**Hint:** `Push your c-pawn TWO squares to c4 to attack d5 and claim massive space!` <br>**Best:** `BOOM! c4 punishes 2...Nc6?! directly—White takes over the center and targets b7 next!` <br>**Blunder:** `Don't play shy c3 when Black blocked their c-pawn—strike boldly with c4!` |
| 7 | `opponent` | `e7e6` | — | *(Auto-played: `5...e6`)* |
| 8 | `player` | `['b1c3']` | `['d1b3', 'a2a3']` | **Prompt:** `Pile more pressure onto d5! Develop your queenside Knight to its most active square.`<br>**Hint:** `Jump your b1 Knight to c3—now that c4 is already pushed, c3 is wide open!` <br>**Best:** `Maximum pressure! Nc3 dominates d5 and sets up Qb3 next!` <br>**Blunder:** `Use that open c3 square—develop your Knight right into the fight with Nc3!` |
| 9 | `opponent` | `f8b4` | — | *(Auto-played: `6...Bb4` — pinning Nc3)* |
| 10 | `player` | `['d1b3']` | `['a2a3', 'f1e2']` | **Prompt:** `Punish Black's missing c8 Bishop! Bring your Queen out to back up c3 AND attack Black's weak b7 pawn!` <br>**Hint:** `Slide your Queen to b3—defending c3 and targeting b7 at the same time!` <br>**Best:** `Noob Setup demolished! Qb3 hits b7, guards c3, and gives White a monster club advantage!` <br>**Blunder:** `Target Black's undefended b7 pawn and back up c3 cleanly with Qb3!` |

---

### 6. `caro_kann` (Ch. 2) → `caro_kann_exchange_plan` (**5 Player Moves**)
- **Name (`openings.lines.caro_kann_exchange_plan.name`):** `Beat the Exchange Caro (3. exd5)`
- **`startFen`:** `rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6 0 3` *(after `1. e4 c6 2. d4 d5`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `e4d5` | — | *(Auto-played: `3. exd5` — Exchange Variation!)* |
| 2 | `player` | `['c6d5']` | `[]` | **Prompt:** `White chose the Exchange Caro-Kann! Recapture with your pawn to keep a symmetrical center and open the c-file.`<br>**Hint:** `Take back on d5 with your c-pawn—never bring your Queen out early here!` <br>**Best:** `Clean! cxd5 gives your Rook an open c-file and clears c6 for your Knight.`<br>**Blunder:** `Don't pull your Queen out early—recapture cleanly with cxd5!` |
| 3 | `opponent` | `f1d3` | — | *(Auto-played: `4. Bd3`)* |
| 4 | `player` | `['b8c6']` | `['g8f6']` | **Prompt:** `Your c6 square is wide open! Develop your queenside Knight and put instant pressure on White's d4 pawn.`<br>**Hint:** `Jump your b8 Knight to c6—attacking d4 right away!` <br>**Best:** `Active! Nc6 forces White to defend d4 with c3.`<br>**Blunder:** `Use that open c6 square—develop your Knight to c6 to pressure d4!` |
| 5 | `opponent` | `c2c3` | — | *(Auto-played: `5. c3`)* |
| 6 | `player` | `['g8f6']` | `['d8c7', 'g7g6']` | **Prompt:** `Bring out your second Knight! Control e4 and keep your development humming.`<br>**Hint:** `Develop your g8 Knight to f6.`<br>**Best:** `Both Knights out smoothly—now get your light-squared Bishop active!` <br>**Blunder:** `Develop your kingside Knight naturally to f6!` |
| 7 | `opponent` | `c1f4` | — | *(Auto-played: `6. Bf4`)* |
| 8 | `player` | `['c8g4']` | `['g7g6']` | **Prompt:** `Caro-Kann Golden Rule: get your light-squared Bishop OUTSIDE your pawn chain before playing e6!` <br>**Hint:** `Slide your c8 Bishop to g4—active, annoying, and never trapped behind e6!` <br>**Best:** `Textbook Exchange Caro! Bg4 activates your Bishop with tempo before you play e6!` <br>**Blunder:** `Don't trap your c8 Bishop behind e6—bring it out actively to g4 first!` |
| 9 | `opponent` | `d1b3` | — | *(Auto-played: `7. Qb3` — targeting b7!)* |
| 10 | `player` | `['d8d7']` | `['d8c8']` | **Prompt:** `White's Queen jumped out to attack your b7 pawn! Defend b7 cleanly without weakening your queenside pawns.`<br>**Hint:** `Step your Queen up one square to d7—guards b7 cleanly and connects your Rooks!` <br>**Best:** `Ice cold! Qd7 defends b7 with zero weaknesses—next up are ...e6, ...Be7, and ...O-O!` <br>**Blunder:** `Don't hang b7 or push a shaky b6! Defend b7 smoothly with Qd7!` |

---

### 7. `queens_gambit_slav` (Ch. 2) → `slav_vs_quiet_e3` (**5 Player Moves**)
- **Name (`openings.lines.slav_vs_quiet_e3.name`):** `Free Your Bishop vs. Quiet 3. e3`
- **`startFen`:** `rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3` *(after `1. d4 d5 2. c4 c6`)*

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `e2e3` | — | *(Auto-played: `3. e3` — quiet Queen's Gambit)* |
| 2 | `player` | `['g8f6']` | `['c8f5']` | **Prompt:** `White played a quiet 3. e3. Develop your kingside Knight to control the center and reinforce d5.`<br>**Hint:** `Jump your g8 Knight to f6.`<br>**Best:** `Solid! Nf6 develops naturally and keeps everything rock-steady.`<br>**Blunder:** `Develop smoothly toward the center—bring your Knight to f6!` |
| 3 | `opponent` | `b1c3` | — | *(Auto-played: `4. Nc3`)* |
| 4 | `player` | `['c8f5']` | `['e7e6']` | **Prompt:** `Because White didn't play Qb3, your b7 pawn is safe—get your light-squared Bishop OUTSIDE your pawn chain BEFORE playing e6!` <br>**Hint:** `Slide your c8 Bishop out to f5 so it's active all game long!` <br>**Best:** `Chef's kiss! Bf5 frees your Bishop before e6—the #1 reason players love the Slav!` <br>**Blunder:** `Don't lock your c8 Bishop in prison behind e6—bring it out to f5 first!` |
| 5 | `opponent` | `g1f3` | — | *(Auto-played: `5. Nf3`)* |
| 6 | `player` | `['e7e6']` | `[]` | **Prompt:** `Your light-squared Bishop is safely outside! NOW seal your rock-solid pawn triangle with e6.`<br>**Hint:** `Push your e-pawn one square to e6 to cement d5 and open your f8 Bishop!` <br>**Best:** `Unbreakable! e6 locks in d5 while your f5 Bishop roams free.`<br>**Blunder:** `Now that Bf5 is out, complete your rock-solid center cleanly with e6!` |
| 7 | `opponent` | `f1d3` | — | *(Auto-played: `6. Bd3` — challenging your f5 Bishop!)* |
| 8 | `player` | `['f5d3']` | `['f5g6']` | **Prompt:** `White offered to trade off their active light-squared Bishop! Happily accept the trade and keep your structure spotless.`<br>**Hint:** `Capture White's Bishop on d3!` <br>**Best:** `Clean trade! Bxd3 removes White's best attacking Bishop with zero pawn weaknesses.`<br>**Blunder:** `Don't drop your f5 Bishop for free—trade cleanly with Bxd3!` |
| 9 | `opponent` | `d1d3` | — | *(Auto-played: `7. Qxd3`)* |
| 10 | `player` | `['b8d7']` | `['f8d6', 'f8e7']` | **Prompt:** `Finish developing your queenside Knight behind your c6 pawn—preparing Bd6 and O-O next!` <br>**Hint:** `Develop your b8 Knight to d7, supporting f6 and keeping c6 rock-solid.`<br>**Best:** `Slav Defense mastered! Zero trapped Bishops, smooth development, and effortless equality!` <br>**Blunder:** `Keep your pieces coordinated—develop your queenside Knight smoothly to d7!` |
