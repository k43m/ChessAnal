# ChessNuts Opening Library Curriculum (V1.4 Deepened) — 7 Practical Openings & 14 Full-Arc Lines

**Author:** Chess Pedagogy & Curriculum Consultant  
**Spec Reference:** [`docs/specs/08-openings-library-tab.md`](../specs/08-openings-library-tab.md) & [`docs/curriculum/lesson-depth-recommendations.md`](lesson-depth-recommendations.md)  
**Verification:** **100% programmatically verified** via `src/chess/boardController.js` (`14/14` lines, `77/77` player steps, `0` illegal moves, `0` `safeAlts` allowing checkmate in 1)  
**Target Audience:** `<1000 Elo` (*Anti-Chaos & Golden Principles*) and `1000–1400 Elo` (*Club Repertoire Builder*)  
**Status:** Ready for Dev & Marketing V1.4 Implementation (`CN-026`)

---

## Curriculum Overview (V1.4 Deepened — 5 to 6 Player Moves Per Line!)

| # | Opening ID | Tier | Side | Elo Range | ECO | Line 1 (From Move 1 — 6 Moves) | Line 2 (Branch-Point — 5 Moves) |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- | :--- |
| 1 | `italian_starter` | `under_1000` | `white` | `600–1000` | `C50` | `italian_castle_safe` (6) | `italian_punish_damiano` (5) |
| 2 | `scotch_game` | `under_1000` | `white` | `600–1000` | `C45` | `scotch_open_center` (6) | `scotch_kick_with_e5` (5) |
| 3 | `anti_scholars_defense` | `under_1000` | `black` | `600–1000` | `C20` | `scholars_three_move_shutdown` (6) | `scholars_kick_and_develop` (5) |
| 4 | `fried_liver_shield` | `under_1000` | `black` | `700–1000` | `C57` | `fried_liver_na5_counter` (5, branch) | `fried_liver_italian_solid` (6, Move 1) |
| 5 | `london_system` | `1000_to_1400` | `white` | `1000–1400` | `D02` | `london_pyramid_vs_c5` (6) | `london_shield_vs_qb6` (5) |
| 6 | `caro_kann` | `1000_to_1400` | `black` | `1000–1400` | `B12` | `caro_kann_advance_setup` (6) | `caro_kann_smash_hillbilly` (5) |
| 7 | `queens_gambit_slav` | `1000_to_1400` | `black` | `1000–1400` | `D10` | `slav_solid_triangle` (6) | `slav_exchange_bishop_free` (5) |

> **Design Note for Dev & Marketing:** All Opening IDs and Line IDs are 100% preserved from V1.2/V1.3 (zero breaking changes to saved mastery). Every player step has **1 canonical `bestMove`** so the scripted opponent reply is guaranteed legal, while solid alternatives live in `safeAlts`.

---

## Tier 1 — `under_1000`: Anti-Chaos & Golden Principles

---

### 1. `italian_starter` — Italian Game: Golden Principles
- **Tier:** `under_1000` | **Side:** `white` | **Elo Range:** `600–1000` | **ECO:** `C50`
- **Title (`openings.items.italian_starter.title`):** `Italian Game: Golden Principles`
- **Tagline (`openings.items.italian_starter.tagline`):** `Develop fast, castle early, and punish greedy pawn blunders—zero memorization needed.`

#### Line 1.1: `italian_castle_safe` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.italian_castle_safe.name`):** `Develop & Castle Like a Boss`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `player` | `['e2e4']` | `[]` | **Prompt:** `Kick off the Italian Game! Claim the center and open lines for your Queen and Bishop.`<br>**Hint:** `Push your king's pawn two squares forward to e4!` <br>**Best:** `Boom! 1. e4 grabs the heart of the board immediately.`<br>**Blunder:** `Start bold right down the middle—open the Italian Game with 1. e4!` |
| 2 | `opponent` | `e7e5` | — | *(Auto-played: `1...e5`)* |
| 3 | `player` | `['g1f3']` | `['f1c4', 'b1c3']` | **Prompt:** `Black matched your center with e5! Bring out your kingside Knight to attack e5 and prepare to castle.`<br>**Hint:** `Knights before Bishops! Leap your g1 Knight toward the center to put pressure on e5.`<br>**Best:** `Clean and classic! Nf3 develops a piece, attacks e5, and clears the path for castling.`<br>**Blunder:** `Don't push random edge pawns or bring your Queen out early—develop your Knight to f3 with tempo!` |
| 4 | `opponent` | `b8c6` | — | *(Auto-played: `2...Nc6`)* |
| 5 | `player` | `['f1c4']` | `['f1b5', 'b1c3']` | **Prompt:** `Black defended e5 with Nc6. Now bring out your light-squared Bishop to eye Black's weak f7 square!` <br>**Hint:** `Slide your f1 Bishop onto the active Italian diagonal—aiming at f7 and clearing your back rank.`<br>**Best:** `Italian vibes! Bc4 grabs a powerhouse diagonal and gets you one move away from castling.`<br>**Blunder:** `Keep developing smoothly! Don't block your Bishop with d3 yet—activate it to c4 first!` |
| 6 | `opponent` | `f8c5` | — | *(Auto-played: `3...Bc5`)* |
| 7 | `player` | `['e1g1']` | `['c2c3', 'd2d3']` | **Prompt:** `Black mirrored you with Bc5! Tuck your King into a cozy fortress—and resist any reckless Knight jumps.`<br>**Hint:** `Your kingside is completely clear. Castle kingside right now!` <br>**Best:** `Textbook Golden Principles! O-O keeps your King safe, wakes up your Rook, and dodges the 4. Ng5?? Qxg5! blunder.`<br>**Blunder:** `Careful! Jumping to g5 here hangs your Knight to Black's Queen (Qxg5!). Castle to safety with O-O!` |
| 8 | `opponent` | `g8f6` | — | *(Auto-played: `4...Nf6` — attacking e4!)* |
| 9 | `player` | `['d2d3']` | `['b1c3', 'f1e1']` | **Prompt:** `Black's Knight just attacked your e4 pawn! Defend e4 solidly AND open the diagonal for your dark-squared Bishop.`<br>**Hint:** `Push your d-pawn one square to d3—simple, solid, and frees your c1 Bishop!` <br>**Best:** `Rock-solid! d3 guards e4 like a shield and lets your c1 Bishop join the game.`<br>**Blunder:** `Watch your e4 pawn! Defend it calmly with d3 so Black doesn't snatch it for free!` |
| 10 | `opponent` | `e8g8` | — | *(Auto-played: `5...O-O`)* |
| 11 | `player` | `['c2c3']` | `['b1c3', 'c1g5']` | **Prompt:** `Finish your Italian setup like a pro! Give your c4 Bishop a cozy escape square on b3 and prepare to push d4 later.`<br>**Hint:** `Push your c-pawn one square to c3—the signature Italian waiting move!` <br>**Best:** `Masterclass! c3 keeps your Bishop safe from ...Na5, controls d4, and hands you an effortless middlegame!` <br>**Blunder:** `Keep your structure flexible—push c3 to support d4 and give your Bishop a safe retreat!` |

#### Line 1.2: `italian_punish_damiano` (**5 Player Moves** — Branch After `2. Nf3`)
- **Name (`openings.lines.italian_punish_damiano.name`):** `Punish "Never Play f6!" & Win the Rook`
- **`startFen`:** `rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `f7f6` | — | *(Auto-played: `2...f6??` — Damiano Defense)* |
| 2 | `player` | `['f3e5']` | `['f1c4', 'd2d4']` | **Prompt:** `Black defended e5 with their f-pawn—breaking chess's #1 survival rule! Punish it by taking on e5 anyway.`<br>**Hint:** `Your Knight looks sacrificed on e5, but if Black takes back, your Queen storms onto h5 with check!` <br>**Best:** `Boom! Nxe5! If Black gets greedy and captures your Knight, their King is walking straight into a disaster.`<br>**Blunder:** `Too polite! When your opponent weakens their King's diagonal with f6, strike immediately with Nxe5!` |
| 3 | `opponent` | `f6e5` | — | *(Auto-played: `3...fxe5??`)* |
| 4 | `player` | `['d1h5']` | `[]` | **Prompt:** `Black took the bait! Unleash your Queen on the wide-open diagonal next to Black's King!` <br>**Hint:** `Check Black's King from h5—attacking the King and eyeing the e5 pawn!` <br>**Best:** `Crushing! Qh5+ puts Black in huge trouble—blocking with g6 walks right into a royal fork!` <br>**Blunder:** `Don't let Black off the hook! Deliver the killer check on h5 right now!` |
| 5 | `opponent` | `g7g6` | — | *(Auto-played: `4...g6` — blocking the check)* |
| 6 | `player` | `['h5e5']` | `[]` | **Prompt:** `Black blocked with g6—leaving their e5 pawn AND their h8 corner Rook wide open! Fork them both with check!` <br>**Hint:** `Capture the e5 pawn with your Queen—it gives check AND attacks the Rook on h8!` <br>**Best:** `BOOM! Qxe5+ forks the King and the h8 Rook! Black has zero way to save both!` <br>**Blunder:** `Don't miss the fork! Snap up e5 with your Queen to check the King and win the h8 Rook!` |
| 7 | `opponent` | `d8e7` | — | *(Auto-played: `5...Qe7` — blocking check)* |
| 8 | `player` | `['e5h8']` | `[]` | **Prompt:** `Cash in your prize! Scoop up Black's undefended Rook in the corner!` <br>**Hint:** `Slide your Queen straight down the diagonal to h8 and grab the free Rook!` <br>**Best:** `Yoink! Qxh8! You just won a full Rook on move 6—now stay sharp for one last sneaky check!` <br>**Blunder:** `Take the free Rook! Slide your Queen to h8 and cash in your Damiano punishment!` |
| 9 | `opponent` | `e7e4` | — | *(Auto-played: `6...Qxe4+` — sneaky desperation check!)* |
| 10 | `player` | `['f1e2']` | `['e1d1']` | **Prompt:** `Black tried a desperation check on e4! Block it calmly while developing a piece so you can castle next.`<br>**Hint:** `Slide your f1 Bishop to e2—it blocks check, guards g2, and keeps castling alive!` <br>**Best:** `Ice cold! Be2 blocks check cleanly, keeps castling ready, and leaves you up a whole Rook!` <br>**Blunder:** `Don't panic! Block the check with Be2 so your King stays safe and you cruise to an easy win!` |

---

### 2. `scotch_game` — The Scotch Game
- **Tier:** `under_1000` | **Side:** `white` | **Elo Range:** `600–1000` | **ECO:** `C45`
- **Title (`openings.items.scotch_game.title`):** `The Scotch Game`
- **Tagline (`openings.items.scotch_game.tagline`):** `Blow open the center on move 3, unleash both Bishops fast, and force Black to guess under pressure!`

#### Line 2.1: `scotch_open_center` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.scotch_open_center.name`):** `Crack the Center & Defend d4 Like a Fortress`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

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
| 10 | `opponent` | `d8f6` | — | *(Auto-played: `5...Qf6` — 3 pieces attacking d4!)* |
| 11 | `player` | `['c2c3']` | `[]` | **Prompt:** `Alarm bells! Black's Queen just joined the pile-up—now THREE pieces attack your d4 Knight! Lock down d4 with a pawn.`<br>**Hint:** `Push your c-pawn one square to c3 so d4 becomes an unbreakable fortress!` <br>**Best:** `Ironclad! c3 turns d4 into concrete—next up are Bc4/Be2 and O-O with a dream Scotch position!` <br>**Blunder:** `Watch out—Black has three attackers on d4! Reinforce it solidly with c3 right now!` |

#### Line 2.2: `scotch_kick_with_e5` (**5 Player Moves** — Branch After `4. Nxd4`)
- **Name (`openings.lines.scotch_kick_with_e5.name`):** `Trade on c6, Kick with e5 & Dominate Space`
- **`startFen`:** `r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `g8f6` | — | *(Auto-played: `4...Nf6` — attacking e4!)* |
| 2 | `player` | `['d4c6']` | `['b1c3']` | **Prompt:** `Black's Knight just attacked your e4 pawn! Before saving e4, trade Knights on c6 to wreck Black's queenside pawns.`<br>**Hint:** `Capture Black's c6 Knight with your d4 Knight—forcing Black to double their pawns!` <br>**Best:** `Nasty! Nxc6 forces bxc6 and ruins Black's pawn structure—now comes the real punch!` <br>**Blunder:** `Don't panic and drop e4! Take on c6 first to mess up Black's pawns and set up your e5 counter-punch!` |
| 3 | `opponent` | `b7c6` | — | *(Auto-played: `5...bxc6`)* |
| 4 | `player` | `['e4e5']` | `['f1d3', 'b1c3']` | **Prompt:** `Your e4 pawn is still attacked by Black's f6 Knight—save it by pushing forward and kicking that Knight out of town!` <br>**Hint:** `Push your e-pawn one square to e5! It escapes the attack AND bullies Black's f6 Knight.`<br>**Best:** `BOOM! e5 saves your pawn, grabs huge space, and puts Black's Knight on the run!` <br>**Blunder:** `Don't hang your e4 pawn! Push e5 to save it AND kick Black's Knight with tempo!` |
| 5 | `opponent` | `d8e7` | — | *(Auto-played: `6...Qe7` — pinning e5 to your King!)* |
| 6 | `player` | `['d1e2']` | `[]` | **Prompt:** `Sneaky! Black pinned your e5 pawn to your King so they didn't have to move their Knight yet. Unpin and defend e5 calmly!` <br>**Hint:** `Step your Queen up one square to e2—now e5 is rock-solid and Black's Knight MUST flee!` <br>**Best:** `Ice cold! Qe2 breaks the pin, defends e5, and forces Black's Knight to retreat!` <br>**Blunder:** `Careful—your e5 pawn is pinned to your King! Defend it and break the pin cleanly with Qe2!` |
| 7 | `opponent` | `f6d5` | — | *(Auto-played: `7...Nd5`)* |
| 8 | `player` | `['c2c4']` | `['b1c3', 'g2g3']` | **Prompt:** `Black's Knight hopped into the center on d5—don't let it get comfy! Kick it away again and claim massive space!` <br>**Hint:** `Push your c-pawn two squares to c4 to bully that Knight off d5!` <br>**Best:** `Relentless! c4 chases Black's Knight all the way to the edge and gives you a monster center!` <br>**Blunder:** `Keep the pressure on! Kick Black's central Knight right out of town with c4!` |
| 9 | `opponent` | `d5b6` | — | *(Auto-played: `8...Nb6`)* |
| 10 | `player` | `['b1c3']` | `['b2b3', 'g2g3']` | **Prompt:** `Black's pieces are tangled on the queenside! Finish strong by developing your Knight toward the center.`<br>**Hint:** `Bring your b1 Knight out to c3—controlling d5 and preparing Bf4/Bd2 and castling!` <br>**Best:** `Total domination! You wrecked Black's pawns, kicked their Knight twice, and developed smoothly—now cruise into the middlegame!` <br>**Blunder:** `Don't lose momentum—develop your queenside Knight to c3 to keep Black squeezed!` |

---

### 3. `anti_scholars_defense` — Anti-Scholar's & Wayward Queen
- **Tier:** `under_1000` | **Side:** `black` | **Elo Range:** `600–1000` | **ECO:** `C20`
- **Title (`openings.items.anti_scholars_defense.title`):** `Anti-Scholar's & Wayward Queen`
- **Tagline (`openings.items.anti_scholars_defense.tagline`):** `Shut down 4-move checkmate spammers and kick their greedy Queen all over the board.`

#### Line 3.1: `scholars_three_move_shutdown` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.scholars_three_move_shutdown.name`):** `Shut Down Scholar's Mate & Castle Safely`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `e2e4` | — | *(Auto-played: `1. e4`)* |
| 2 | `player` | `['e7e5']` | `[]` | **Prompt:** `White opened with e4! Stake your claim in the center right back.`<br>**Hint:** `Push your king's pawn two squares to e5!` <br>**Best:** `Solid! 1...e5 fights for the center immediately—now watch out for early Queen tricks!` <br>**Blunder:** `Fight for the center right away—answer 1. e4 with 1...e5!` |
| 3 | `opponent` | `d1h5` | — | *(Auto-played: `2. Qh5` — Wayward Queen)* |
| 4 | `player` | `['b8c6']` | `['d7d6', 'd8e7']` | **Prompt:** `White threw their Queen out on move 2! Your e5 pawn is attacked—stay calm and defend it while developing.`<br>**Hint:** `Do NOT push g6 yet! That hangs e5 AND your h8 Rook. Bring a Knight out to protect e5 first.`<br>**Best:** `Ice cold! Nc6 defends e5 cleanly and develops a piece. Now White's Queen is just a giant target.`<br>**Blunder:** `Trap alert! Pushing g6 now walks straight into Qxe5+, forking your King and corner Rook! Play Nc6 first.` |
| 5 | `opponent` | `f1c4` | — | *(Auto-played: `3. Bc4` — threatening `Qxf7#`)* |
| 6 | `player` | `['g7g6']` | `['d8e7', 'd8f6']` | **Prompt:** `Red alert! White is threatening Qxf7# checkmate next move. Block the mate AND kick that Queen!` <br>**Hint:** `Because Nc6 already guards e5, you can safely push your g-pawn to block f7 and attack White's Queen!` <br>**Best:** `Smashed it! g6 blocks checkmate and forces White's Queen to run away like a scared squirrel.`<br>**Blunder:** `Watch f7! Moves like Nf6 or Bc5 walk straight into Qxf7# checkmate. Slam the door with g6!` |
| 7 | `opponent` | `h5f3` | — | *(Auto-played: `4. Qf3` — doubling down on `Qxf7#`!)* |
| 8 | `player` | `['g8f6']` | `['d8f6', 'd8e7']` | **Prompt:** `White's Queen retreated to f3 and is STILL threatening Qxf7# checkmate! Block the f-file and develop your other Knight.`<br>**Hint:** `Jump your g8 Knight right between White's Queen and your f7 pawn!` <br>**Best:** `Scholar's Mate is officially dead! Nf6 blocks f7, develops smoothly, and leaves White's Queen looking silly.`<br>**Blunder:** `Careful—White is still aiming straight at f7! Block the Queen's path cleanly with Nf6.` |
| 9 | `opponent` | `g1e2` | — | *(Auto-played: `5. Ne2`)* |
| 10 | `player` | `['f8g7']` | `['d7d6', 'f8c5']` | **Prompt:** `Now put your g6 pawn to work! Tuck your dark-squared Bishop into the cozy g7 garage to guard your King and rule the long diagonal.`<br>**Hint:** `Slide your f8 Bishop one square to g7 (a fianchetto!) so you can castle next move.`<br>**Best:** `Gorgeously solid! Bg7 shields your King, controls the whole diagonal, and clears the way to castle!` <br>**Blunder:** `Finish your kingside development cleanly—tuck your Bishop onto g7 so you can castle!` |
| 11 | `opponent` | `e1g1` | — | *(Auto-played: `6. O-O`)* |
| 12 | `player` | `['e8g8']` | `['d7d6']` | **Prompt:** `Finish the job! Castle kingside and enjoy a rock-solid, trap-proof middlegame.`<br>**Hint:** `Castle kingside with O-O to lock your King safely behind Bg7!` <br>**Best:** `Flawless survival! You crushed Scholar's Mate, developed everything, and castled into a fortress!` <br>**Blunder:** `Don't leave your King in the center—castle kingside with O-O now!` |

#### Line 3.2: `scholars_kick_and_develop` (**5 Player Moves** — Branch After `1. e4 e5`)
- **Name (`openings.lines.scholars_kick_and_develop.name`):** `Punish Early Bc4 + Qf3 & Crush the Center`
- **`startFen`:** `rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `f1c4` | — | *(Auto-played: `2. Bc4` — Bishop's Opening / Scholar's setup)* |
| 2 | `player` | `['g8f6']` | `['f8c5', 'b8c6']` | **Prompt:** `White brought out their Bishop early, fishing for f7 tricks. Develop your Knight to attack e4 AND guard h5!` <br>**Hint:** `Bring your g8 Knight to f6—it attacks White's e4 pawn and makes 3. Qh5?? hang their Queen!` <br>**Best:** `Smart move! Nf6 attacks e4 and completely stops Qh5 before it even starts.`<br>**Blunder:** `Don't play passive pawn moves—activate your Knight to f6 to challenge the center and cover h5!` |
| 3 | `opponent` | `d1f3` | — | *(Auto-played: `3. Qf3`)* |
| 4 | `player` | `['b8c6']` | `['f8c5', 'd7d6']` | **Prompt:** `White still brought their Queen out to f3 (blocked by your f6 Knight!). Develop your second Knight and eye the juicy d4 square.`<br>**Hint:** `Bring your b8 Knight out to c6—from there it targets d4!` <br>**Best:** `Awesome! Both Knights are out, f7 is totally safe, and White's Queen is about to regret stepping out early.`<br>**Blunder:** `Keep developing your pieces! Bring your other Knight to c6 so you can bully White's Queen.` |
| 5 | `opponent` | `d2d3` | — | *(Auto-played: `4. d3`)* |
| 6 | `player` | `['c6d4']` | `['f8c5', 'f8e7']` | **Prompt:** `White forgot to guard the d4 square! Leap your Knight in to attack White's Queen AND threaten a fork on c2!` <br>**Hint:** `Jump your c6 Knight right into the middle of the board on d4!` <br>**Best:** `BOOM! Nd4 hits the Queen and threatens Nxc2+ forking King and Rook! White's Queen has to run home!` <br>**Blunder:** `You've got a massive tempo attack! Leap your Knight to d4 to bully the Queen and threaten c2!` |
| 7 | `opponent` | `f3d1` | — | *(Auto-played: `5. Qd1` — Queen retreats all the way home!)* |
| 8 | `player` | `['d7d5']` | `['f8c5', 'c7c6']` | **Prompt:** `White's Queen ran all the way back to d1! Now blow open the center AND attack White's c4 Bishop with tempo!` <br>**Hint:** `Push your d-pawn two squares to d5—it's backed up by your Queen and Knight!` <br>**Best:** `Crushing! d5 rips open the center while White's pieces are still asleep on the back rank!` <br>**Blunder:** `Strike while you're way ahead in development—push d5 to attack White's Bishop and grab the center!` |
| 9 | `opponent` | `e4d5` | — | *(Auto-played: `6. exd5`)* |
| 10 | `player` | `['f6d5']` | `[]` | **Prompt:** `Recapture with your Knight and plant TWO monster Knights right in the center of the board!` <br>**Hint:** `Take back on d5 with your f6 Knight—keeping your Queen safe and dominating the board!` <br>**Best:** `Total demolition! Two central Knights, huge development lead, and White wasted two moves with their Queen!` <br>**Blunder:** `Don't drop a free pawn—recapture cleanly with Nxd5 and own the entire center!` |

---

### 4. `fried_liver_shield` — Fried Liver Shield
- **Tier:** `under_1000` | **Side:** `black` | **Elo Range:** `700–1000` | **ECO:** `C57`
- **Title (`openings.items.fried_liver_shield.title`):** `Fried Liver Shield`
- **Tagline (`openings.items.fried_liver_shield.tagline`):** `Never get forked on f7 again—either counterattack with d5 + Na5! or sidestep it with 3...Bc5.`

#### Line 4.1: `fried_liver_na5_counter` (**5 Player Moves** — Branch After `3...Nf6`)
- **Name (`openings.lines.fried_liver_na5_counter.name`):** `The Full d5 + Na5! Counter-Punch`
- **`startFen`:** `r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `f3g5` | — | *(Auto-played: `4. Ng5` — attacking f7!)* |
| 2 | `player` | `['d7d5']` | `[]` | **Prompt:** `White's Knight and Bishop are gang-attacking f7! Slam the Bishop's diagonal shut right now.`<br>**Hint:** `Push your d-pawn two squares to block the c4 Bishop and fight for the center!` <br>**Best:** `Spot on! d5 cuts off the Bishop and stops Nxf7 cold. Step one of the Fried Liver Shield complete!` <br>**Blunder:** `Danger! Moves like Bc5 or h6 allow Nxf7, forking your Queen and Rook! Always block the diagonal with d5!` |
| 3 | `opponent` | `e4d5` | — | *(Auto-played: `5. exd5`)* |
| 4 | `player` | `['c6a5']` | `['b7b5']` | **Prompt:** `STOP! Do NOT recapture Nxd5 (that walks into Nxf7! Fried Liver!). Instead, jump your c6 Knight to the edge to kick White's Bishop!` <br>**Hint:** `Ignore the d5 pawn for one second—leap your attacked c6 Knight to a5 to attack the c4 Bishop!` <br>**Best:** `Masterclass! Na5 saves your Knight, attacks the c4 Bishop, and completely dodges the Fried Liver trap!` <br>**Blunder:** `Whoa—Nxd5?? walks straight into 6. Nxf7! Kxf7 7. Qf3+! Always counterattack with Na5 instead!` |
| 5 | `opponent` | `c4b5` | — | *(Auto-played: `6. Bb5+` — checking your King!)* |
| 6 | `player` | `['c7c6']` | `['c8d7']` | **Prompt:** `White gave check with Bb5+! Block the check with a pawn AND attack White's Bishop at the exact same time.`<br>**Hint:** `Push your c-pawn one square to c6—blocking check and hitting both the Bishop and the d5 pawn!` <br>**Best:** `Fearless! c6 blocks check and puts White's Bishop right back under fire!` <br>**Blunder:** `Block the check actively—push c6 to kick White's Bishop and fight back!` |
| 7 | `opponent` | `d5c6` | — | *(Auto-played: `7. dxc6`)* |
| 8 | `player` | `['b7c6']` | `[]` | **Prompt:** `Recapture with your b-pawn—now White's Bishop is STILL attacked and has to run away!` <br>**Hint:** `Take back on c6 with your b-pawn to kick the b5 Bishop immediately!` <br>**Best:** `Boom! bxc6 keeps White's Bishop running and opens lines for all your pieces!` <br>**Blunder:** `Don't let White stay up two pawns—recapture cleanly with bxc6 to attack their Bishop!` |
| 9 | `opponent` | `b5e2` | — | *(Auto-played: `8. Be2`)* |
| 10 | `player` | `['h7h6']` | `['f8c5']` | **Prompt:** `Now kick that annoying g5 Knight right out of your yard! You've got huge activity and zero Fried Liver nightmares.`<br>**Hint:** `Push your h-pawn one square to h6 to send White's g5 Knight packing!` <br>**Best:** `Polerio Defense mastered! h6 boots the Knight back, and Black has active pieces, open lines, and zero stress!` <br>**Blunder:** `Kick that intruder out! Push h6 to chase White's g5 Knight away for good!` |

#### Line 4.2: `fried_liver_italian_solid` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.fried_liver_italian_solid.name`):** `Sidestep Fried Liver with 3...Bc5 & Castle`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `e2e4` | — | *(Auto-played: `1. e4`)* |
| 2 | `player` | `['e7e5']` | `[]` | **Prompt:** `White opened with e4! Match them straight down the middle.`<br>**Hint:** `Push your e-pawn two squares to e5!` <br>**Best:** `Clean! 1...e5 claims equal space in the center.`<br>**Blunder:** `Fight for the center immediately—answer 1. e4 with 1...e5!` |
| 3 | `opponent` | `g1f3` | — | *(Auto-played: `2. Nf3` — attacking e5!)* |
| 4 | `player` | `['b8c6']` | `['g8f6']` | **Prompt:** `White's Knight attacked e5! Defend it naturally while developing your queenside Knight.`<br>**Hint:** `Jump your b8 Knight to c6 to guard e5 cleanly.`<br>**Best:** `Textbook! Nc6 protects e5 and develops a piece toward the center.`<br>**Blunder:** `Don't push f6 or hang e5—defend it cleanly by developing Nc6!` |
| 5 | `opponent` | `f1c4` | — | *(Auto-played: `3. Bc4`)* |
| 6 | `player` | `['f8c5']` | `['g8f6']` | **Prompt:** `Want to avoid Fried Liver headaches altogether? Develop your dark-squared Bishop FIRST so your Queen still watches g5!` <br>**Hint:** `Mirror White's Bishop with Bc5—now if White tries 4. Ng5??, you just take it with Qxg5!` <br>**Best:** `Genius shortcut! Bc5 develops actively AND keeps g5 guarded by your Queen. Zero Fried Liver allowed!` <br>**Blunder:** `Develop your Bishop to c5 first—it grabs a great diagonal and gets you ready to castle quickly!` |
| 7 | `opponent` | `d2d3` | — | *(Auto-played: `4. d3`)* |
| 8 | `player` | `['g8f6']` | `['d7d6']` | **Prompt:** `White played a calm d3. Now it's totally safe to bring your second Knight out and clear the back rank for castling!` <br>**Hint:** `Develop your g8 Knight to its natural square on f6.`<br>**Best:** `Smooth as butter! Nf6 controls the center and opens the door to castle next move.`<br>**Blunder:** `Keep following Golden Principles—develop your Knight to f6 so your King can castle!` |
| 9 | `opponent` | `b1c3` | — | *(Auto-played: `5. Nc3`)* |
| 10 | `player` | `['e8g8']` | `['d7d6', 'a7a6']` | **Prompt:** `Your pieces are out and the coast is clear. Tuck your King safely into the corner!` <br>**Hint:** `Castle kingside to keep your King safe and bring your Rook into the fight.`<br>**Best:** `Rock-solid! Your King is safe, your Rook is awake, and Fried Liver never stood a chance!` <br>**Blunder:** `Don't leave your King sitting in the center—castle kingside with O-O now!` |
| 11 | `opponent` | `e1g1` | — | *(Auto-played: `6. O-O`)* |
| 12 | `player` | `['d7d6']` | `['a7a6', 'h7h6']` | **Prompt:** `One last classy move: cement your e5 pawn and open the diagonal for your light-squared Bishop!` <br>**Hint:** `Push your d-pawn one square to d6 so your c8 Bishop can join the game.`<br>**Best:** `Picture-perfect Italian defense! Zero traps, castled King, and every piece ready to roll!` <br>**Blunder:** `Free your last minor piece—push d6 to back up e5 and wake up your c8 Bishop!` |

---

## Tier 2 — `1000_to_1400`: Club Repertoire Builder

---

### 5. `london_system` — The London System
- **Tier:** `1000_to_1400` | **Side:** `white` | **Elo Range:** `1000–1400` | **ECO:** `D02`
- **Title (`openings.items.london_system.title`):** `The London System`
- **Tagline (`openings.items.london_system.tagline`):** `A rock-solid pyramid for White—learn how to crush Black's two nastiest tests: ...c5 and ...Qb6.`

#### Line 5.1: `london_pyramid_vs_c5` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.london_pyramid_vs_c5.name`):** `Build the Full London Pyramid vs. c5`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `player` | `['d2d4']` | `[]` | **Prompt:** `Kick off the London System! Claim the d4 anchor square right on move 1.`<br>**Hint:** `Push your queen's pawn two squares to d4!` <br>**Best:** `Solid start! 1. d4 lays the cornerstone of the London System.`<br>**Blunder:** `Start your London System right—push 1. d4 to claim the center!` |
| 2 | `opponent` | `d7d5` | — | *(Auto-played: `1...d5`)* |
| 3 | `player` | `['c1f4']` | `['g1f3']` | **Prompt:** `Bring your dark-squared Bishop OUTSIDE your pawn chain BEFORE you ever push e3!` <br>**Hint:** `Slide your c1 Bishop out to f4 so it never gets trapped behind your own pawns.`<br>**Best:** `Signature London! Bf4 grabs a strong diagonal before you build your pyramid.`<br>**Blunder:** `Don't trap your c1 Bishop behind e3—bring it out to f4 first!` |
| 4 | `opponent` | `g8f6` | — | *(Auto-played: `2...Nf6`)* |
| 5 | `player` | `['e2e3']` | `['g1f3']` | **Prompt:** `Your Bishop is safely outside! Now build the first wall of your pyramid and open the diagonal for your light-squared Bishop.`<br>**Hint:** `Push your e-pawn one square to e3 to back up d4.`<br>**Best:** `Cozy and strong! e3 cements d4 and prepares Bd3.`<br>**Blunder:** `Build your London structure cleanly—support d4 with e3!` |
| 6 | `opponent` | `c7c5` | — | *(Auto-played: `3...c5` — the #1 critical reply!)* |
| 7 | `player` | `['c2c3']` | `['g1f3', 'b1d2']` | **Prompt:** `Black hit your center with c5! Reinforce d4 and complete the classic London pawn pyramid.`<br>**Hint:** `Don't trade dxc5 and don't block your c-pawn with Nc3—push c3 to lock down d4!` <br>**Best:** `Rock-solid! c3 finishes the c3-d4-e3 triangle. If Black captures cxd4, you recapture exd4 with total control.`<br>**Blunder:** `Hold your center! Trading dxc5 develops Black's Bishop for free, and Nc3 blocks your c-pawn. Play c3!` |
| 8 | `opponent` | `b8c6` | — | *(Auto-played: `4...Nc6`)* |
| 9 | `player` | `['b1d2']` | `['g1f3', 'f1d3']` | **Prompt:** `Bring your queenside Knight into the game on its signature London square—supporting your center without blocking c3!` <br>**Hint:** `Tuck your b1 Knight neatly onto d2 behind your c3 pawn.`<br>**Best:** `Classic London harmony! Nd2 supports the center, backs up your other Knight, and keeps c3 free.`<br>**Blunder:** `Keep your London pieces coordinated—develop your b1 Knight smoothly to d2!` |
| 10 | `opponent` | `e7e6` | — | *(Auto-played: `5...e6`)* |
| 11 | `player` | `['g1f3']` | `['f1d3']` | **Prompt:** `Finish your core London setup! Develop your kingside Knight to dominate the crucial e5 outpost and prepare Bd3 + O-O.`<br>**Hint:** `Bring your g1 Knight out to f3—it controls e5 and clears the path for castling.`<br>**Best:** `Picture-perfect London! Your pyramid is unbreakable, your Knights are active, and Bd3 + O-O are next.`<br>**Blunder:** `Finish your kingside development cleanly—jump your Knight to f3 to own the e5 square!` |

#### Line 5.2: `london_shield_vs_qb6` (**5 Player Moves** — Branch After `4. c3`)
- **Name (`openings.lines.london_shield_vs_qb6.name`):** `Meet ...Qb6 & Own the Open a-File`
- **`startFen`:** `r1bqkbnr/pp2pppp/2n5/2pp4/3P1B2/2P1P3/PP3PPP/RN1QKBNR b KQkq - 0 4`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d8b6` | — | *(Auto-played: `4...Qb6` — targeting b2!)* |
| 2 | `player` | `['d1b3']` | `['d1c2', 'd1c1']` | **Prompt:** `Your dark-squared Bishop left b2 undefended, and Black's Queen just pounced! Defend b2 without creating pawn weaknesses.`<br>**Hint:** `Skip b3! Bring your own Queen out to b3 to guard b2 and challenge Black's Queen head-on.`<br>**Best:** `Grandmaster-approved! Qb3 protects b2 cleanly and dares Black to trade Queens on your terms.`<br>**Blunder:** `Careful! Leaving b2 hanging drops a pawn, and pushing b3 weakens your light squares. Answer with Qb3!` |
| 3 | `opponent` | `b6b3` | — | *(Auto-played: `5...Qxb3`)* |
| 4 | `player` | `['a2b3']` | `[]` | **Prompt:** `Black took the Queen trade! Recapture and watch your a1 Rook wake up on a wide-open highway.`<br>**Hint:** `Take back with your a-pawn—your Rook on a1 instantly owns the entire a-file!` <br>**Best:** `Chef's kiss! axb3 opens the a-file for your Rook for free—this is why London players LOVE seeing ...Qb6!` <br>**Blunder:** `Don't leave your opponent up a whole Queen! Recapture immediately with axb3!` |
| 5 | `opponent` | `c5d4` | — | *(Auto-played: `6...cxd4`)* |
| 6 | `player` | `['e3d4']` | `['c3d4']` | **Prompt:** `Black traded in the center! Recapture with your e-pawn to keep your queenside structure rock-solid and open the e-file.`<br>**Hint:** `Take back on d4 with your e-pawn—keeping your c3 pawn guarding b4!` <br>**Best:** `Clean structure! exd4 keeps b4 under lock and key and gives your Rook a second open file later.`<br>**Blunder:** `Don't drop a central pawn—recapture cleanly with exd4!` |
| 7 | `opponent` | `g8f6` | — | *(Auto-played: `7...Nf6`)* |
| 8 | `player` | `['b1d2']` | `['g1f3', 'b1a3']` | **Prompt:** `Now develop smoothly! Bring your queenside Knight to its natural London square.`<br>**Hint:** `Develop your b1 Knight to d2—solid, flexible, and ready to support the center.`<br>**Best:** `Smooth! Nd2 keeps your pieces harmonized with zero weaknesses.`<br>**Blunder:** `Keep developing your minor pieces—bring your Knight out to d2!` |
| 9 | `opponent` | `e7e6` | — | *(Auto-played: `8...e6`)* |
| 10 | `player` | `['g1f3']` | `['f1d3']` | **Prompt:** `Complete your Knight pair! Jump your kingside Knight to f3 to control e5 and prepare Bd3 + O-O.`<br>**Hint:** `Develop your g1 Knight to f3—owning the center and getting ready to castle.`<br>**Best:** `Textbook London endgame edge! Open a-file, zero weaknesses, and effortless development!` <br>**Blunder:** `Finish developing cleanly—bring your kingside Knight out to f3!` |

---

### 6. `caro_kann` — Caro-Kann Defense
- **Tier:** `1000_to_1400` | **Side:** `black` | **Elo Range:** `1000–1400` | **ECO:** `B12`
- **Title (`openings.items.caro_kann.title`):** `Caro-Kann Defense`
- **Tagline (`openings.items.caro_kann.tagline`):** `The ultimate anti-blunder weapon for Black vs. 1. e4—solid pawns, active Bishop, zero panic.`

#### Line 6.1: `caro_kann_advance_setup` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.caro_kann_advance_setup.name`):** `Beat the Advance (3. e5) From Move 1`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `e2e4` | — | *(Auto-played: `1. e4`)* |
| 2 | `player` | `['c7c6']` | `[]` | **Prompt:** `Launch the Caro-Kann Defense! Prepare a rock-solid central strike on d5.`<br>**Hint:** `Push your c-pawn one square to c6 to back up d5 next move!` <br>**Best:** `Calm and deadly! 1...c6 sets the stage for the Caro-Kann.`<br>**Blunder:** `Start the Caro-Kann cleanly—play 1...c6 to prepare 2...d5!` |
| 3 | `opponent` | `d2d4` | — | *(Auto-played: `2. d4`)* |
| 4 | `player` | `['d7d5']` | `[]` | **Prompt:** `Your c6 pawn is ready to back you up! Strike White's center immediately with d5.`<br>**Hint:** `Push your d-pawn two squares to d5—attacking White's e4 pawn!` <br>**Best:** `Textbook! 2...d5 challenges White's center while keeping your light-squared Bishop free.`<br>**Blunder:** `Don't stay passive after c6—strike the center immediately with 2...d5!` |
| 5 | `opponent` | `e4e5` | — | *(Auto-played: `3. e5` — Advance Variation)* |
| 6 | `player` | `['c8f5']` | `['c6c5']` | **Prompt:** `White pushed e5 to grab space! Before you ever play e6, get your light-squared Bishop OUTSIDE your pawn chain.`<br>**Hint:** `Slide your c8 Bishop out to f5 so it never gets trapped behind your own pawns!` <br>**Best:** `Real Caro-Kann energy! Bf5 frees your Bishop before you lock the center. Zero sad Bishops here!` <br>**Blunder:** `Trap alert! Playing e6 right away locks your c8 Bishop in prison for half the game. Play Bf5 first!` |
| 7 | `opponent` | `g1f3` | — | *(Auto-played: `4. Nf3`)* |
| 8 | `player` | `['e7e6']` | `['c6c5']` | **Prompt:** `Your light-squared Bishop is safely outside! NOW lock in your rock-solid pawn chain and open the door for your dark-squared Bishop.`<br>**Hint:** `Push your e-pawn one square to e6 to build an unbreakable fortress.`<br>**Best:** `Rock-solid! e6 cements d5, lets your f8 Bishop out, and leaves your f5 Bishop roaming free!` <br>**Blunder:** `Now that Bf5 is out, reinforce your d5 pawn cleanly with e6!` |
| 9 | `opponent` | `f1e2` | — | *(Auto-played: `5. Be2`)* |
| 10 | `player` | `['c6c5']` | `['b8d7', 'g8e7']` | **Prompt:** `White is quietly castling. Time for the signature Caro-Kann counterpunch—attack the base of White's d4 pawn chain!` <br>**Hint:** `Push your c-pawn forward to c5 to challenge White's center immediately!` <br>**Best:** `Boom! c5 strikes right at White's center and gives Black active, effortless play!` <br>**Blunder:** `Don't sit passively—challenge White's d4 pawn right on schedule with c5!` |
| 11 | `opponent` | `e1g1` | — | *(Auto-played: `6. O-O`)* |
| 12 | `player` | `['b8c6']` | `['c5d4', 'g8e7']` | **Prompt:** `Turn up the heat! Develop your queenside Knight to pile even more pressure onto White's d4 pawn.`<br>**Hint:** `Jump your b8 Knight out to c6—aiming straight at d4!` <br>**Best:** `Club-level Caro-Kann mastered! Active Bishop, huge pressure on d4, and zero weaknesses!` <br>**Blunder:** `Keep piling pressure on White's center—develop your Knight cleanly to c6!` |

#### Line 6.2: `caro_kann_smash_hillbilly` (**5 Player Moves** — Branch After `1...c6`)
- **Name (`openings.lines.caro_kann_smash_hillbilly.name`):** `Smash the Hillbilly Attack (2. Bc4) & Take Over`
- **`startFen`:** `rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `f1c4` | — | *(Auto-played: `2. Bc4` — Hillbilly Attack)* |
| 2 | `player` | `['d7d5']` | `[]` | **Prompt:** `White skipped d4 and threw their Bishop to c4! Strike the center and attack that Bishop with tempo right now.`<br>**Hint:** `Your c6 pawn is backing you up—push d5 to hit both the e4 pawn and the c4 Bishop!` <br>**Best:** `Smacked right back! d5 grabs the center and puts White's Bishop on the run immediately.`<br>**Blunder:** `Don't play shy! White's c4 Bishop is a juicy target—strike immediately with d5!` |
| 3 | `opponent` | `e4d5` | — | *(Auto-played: `3. exd5`)* |
| 4 | `player` | `['c6d5']` | `[]` | **Prompt:** `White traded pawns. Recapture with your c-pawn to build a monster center AND kick that Bishop a second time!` <br>**Hint:** `Take back with cxd5—you attack the c4 Bishop AGAIN for free!` <br>**Best:** `Dream Caro-Kann! cxd5 gives you a big center and forces White's Bishop to waste another move retreating!` <br>**Blunder:** `Recapture with your c-pawn (cxd5!) so you keep your Queen safe and kick the c4 Bishop with tempo!` |
| 5 | `opponent` | `c4b3` | — | *(Auto-played: `4. Bb3`)* |
| 6 | `player` | `['b8c6']` | `['g8f6']` | **Prompt:** `White's Bishop ran away to b3! Now develop your queenside Knight into the heart of the board.`<br>**Hint:** `Jump your b8 Knight to c6—controlling d4 and e5!` <br>**Best:** `Effortless! Nc6 develops with power while White's Bishop stares at a brick wall on d5.`<br>**Blunder:** `Keep developing fast—bring your b8 Knight out to c6!` |
| 7 | `opponent` | `g1f3` | — | *(Auto-played: `5. Nf3`)* |
| 8 | `player` | `['g8f6']` | `['c8g4', 'e7e5']` | **Prompt:** `Bring out your second Knight! Control e4, reinforce d5, and get ready to castle.`<br>**Hint:** `Develop your g8 Knight to its natural square on f6.`<br>**Best:** `Both Knights out, huge center, zero problems—now let's pin White's Knight!` <br>**Blunder:** `Don't waste moves—develop your kingside Knight smoothly to f6!` |
| 9 | `opponent` | `e1g1` | — | *(Auto-played: `6. O-O`)* |
| 10 | `player` | `['c8g4']` | `['e7e6', 'c8f5']` | **Prompt:** `Free your light-squared Bishop BEFORE playing e6—pin White's f3 Knight right to their Queen!` <br>**Hint:** `Slide your c8 Bishop to g4 to put an annoying pin on White's f3 Knight!` <br>**Best:** `Hillbilly crushed! Bg4 pins the Knight, next up are ...e6, ...Be7/Bd6, and ...O-O with a dream game!` <br>**Blunder:** `Get your c8 Bishop active before e6—pin White's f3 Knight with Bg4!` |

---

### 7. `queens_gambit_slav` — Slav Defense vs. 1. d4
- **Tier:** `1000_to_1400` | **Side:** `black` | **Elo Range:** `1000–1400` | **ECO:** `D10`
- **Title (`openings.items.queens_gambit_slav.title`):** `Slav Defense vs. 1. d4`
- **Tagline (`openings.items.queens_gambit_slav.tagline`):** `The Caro-Kann's twin against 1. d4—defend d5 with c6, keep your Bishop free, and never panic.`

#### Line 7.1: `slav_solid_triangle` (**6 Player Moves** — From Move 1)
- **Name (`openings.lines.slav_solid_triangle.name`):** `Build the Full Semi-Slav Fortress`
- **`startFen`:** `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `d2d4` | — | *(Auto-played: `1. d4`)* |
| 2 | `player` | `['d7d5']` | `[]` | **Prompt:** `White opened with 1. d4! Stake your flag right in the center with d5.`<br>**Hint:** `Push your queen's pawn two squares to d5!` <br>**Best:** `Solid! 1...d5 stops White from playing e4 for free.`<br>**Blunder:** `Claim your share of the center right away with 1...d5!` |
| 3 | `opponent` | `c2c4` | — | *(Auto-played: `2. c4` — Queen's Gambit)* |
| 4 | `player` | `['c7c6']` | `['e7e6']` | **Prompt:** `White offered the Queen's Gambit! Support your d5 pawn solidly WITHOUT blocking your light-squared Bishop.`<br>**Hint:** `Push your c-pawn one square to c6—just like the Caro-Kann, it backs up d5 cleanly!` <br>**Best:** `Solid as oak! c6 defends d5 and keeps your c8 Bishop's diagonal wide open.`<br>**Blunder:** `Don't grab c4 blindly without a plan—reinforce your d5 pawn cleanly with c6!` |
| 5 | `opponent` | `b1c3` | — | *(Auto-played: `3. Nc3`)* |
| 6 | `player` | `['g8f6']` | `['e7e6']` | **Prompt:** `White added pressure to d5 with Nc3. Develop your kingside Knight to defend d5 and stop White from playing e4!` <br>**Hint:** `Jump your g8 Knight to f6—it reinforces your center and controls e4.`<br>**Best:** `Textbook Slav! Nf6 develops actively, backs up d5, and keeps White's center under control.`<br>**Blunder:** `Bring out your Knight to f6 to reinforce d5 and stop White from taking over the center!` |
| 7 | `opponent` | `g1f3` | — | *(Auto-played: `4. Nf3`)* |
| 8 | `player` | `['e7e6']` | `['d5c4']` | **Prompt:** `White is fully developed. Complete your rock-solid Semi-Slav triangle so you can develop your f8 Bishop and castle next!` <br>**Hint:** `Push e6 to form the sturdy c6-d5-e6 triangle and open your dark-squared Bishop's diagonal.`<br>**Best:** `Unbreakable! You've built the famous Semi-Slav triangle—zero weaknesses!` <br>**Blunder:** `Don't hang b7 or overextend—complete your solid triangle cleanly with e6!` |
| 9 | `opponent` | `e2e3` | — | *(Auto-played: `5. e3`)* |
| 10 | `player` | `['b8d7']` | `['f8e7', 'f8d6']` | **Prompt:** `Now develop your queenside Knight behind your c6 pawn—backing up f6 and preparing to break open the center later!` <br>**Hint:** `Tuck your b8 Knight onto d7—never blocking your c-pawn!` <br>**Best:** `Grandmaster harmony! Nbd7 supports ...e5 or ...c5 breaks and keeps your position flexible.`<br>**Blunder:** `Keep your Semi-Slav pieces coordinated—develop your queenside Knight smoothly to d7!` |
| 11 | `opponent` | `f1d3` | — | *(Auto-played: `6. Bd3`)* |
| 12 | `player` | `['f8d6']` | `['f8e7', 'd5c4']` | **Prompt:** `Mirror White's active Bishop! Aim straight at White's kingside and clear the path to castle next move.`<br>**Hint:** `Slide your f8 Bishop out to d6—active, proud, and ready for O-O!` <br>**Best:** `Full Semi-Slav mastered! Next up is O-O, and you have a rock-solid, counterattacking club weapon!` <br>**Blunder:** `Activate your dark-squared Bishop to d6 so you can castle safely next move!` |

#### Line 7.2: `slav_exchange_bishop_free` (**5 Player Moves** — Branch After `2...c6`)
- **Name (`openings.lines.slav_exchange_bishop_free.name`):** `Free Development vs. Exchange Slav (3. cxd5)`
- **`startFen`:** `rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3`

| Step | Actor | Move / `bestMoves` | `safeAlts` | Coach Squirrel Copy (`prompt` / `hint` / `best` / `blunder`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `opponent` | `c4d5` | — | *(Auto-played: `3. cxd5` — Exchange Slav)* |
| 2 | `player` | `['c6d5']` | `[]` | **Prompt:** `White traded on d5! Recapture with your pawn to keep a symmetrical center and open the c-file for your Rook.`<br>**Hint:** `Take back with cxd5—never bring your Queen out early when a pawn recapture is waiting!` <br>**Best:** `Clean and balanced! cxd5 keeps your center rock-solid and gives your c8 Bishop and a8 Rook open highways.`<br>**Blunder:** `Don't drop your d5 pawn or pull your Queen out early—recapture cleanly with cxd5!` |
| 3 | `opponent` | `b1c3` | — | *(Auto-played: `4. Nc3`)* |
| 4 | `player` | `['g8f6']` | `['b8c6']` | **Prompt:** `Develop smoothly! Bring your kingside Knight out first to control the center and prepare castling.`<br>**Hint:** `Develop your g8 Knight to f6.`<br>**Best:** `Natural and strong! Nf6 controls e4 and keeps your development humming.`<br>**Blunder:** `Keep it simple and principled—develop your Knight to f6 first!` |
| 5 | `opponent` | `g1f3` | — | *(Auto-played: `5. Nf3`)* |
| 6 | `player` | `['b8c6']` | `['c8f5']` | **Prompt:** `Now that your c-pawn traded off, your c6 square is wide open! Bring out your queenside Knight right to its best square.`<br>**Hint:** `Jump your b8 Knight out to c6—controlling d4 and e5!` <br>**Best:** `Both Knights out in record time! Now let's free your light-squared Bishop!` <br>**Blunder:** `Use that newly opened c6 square—develop your Knight to c6!` |
| 7 | `opponent` | `c1f4` | — | *(Auto-played: `6. Bf4`)* |
| 8 | `player` | `['c8f5']` | `['e7e6']` | **Prompt:** `Just like the Caro-Kann: get your light-squared Bishop OUTSIDE your pawn chain BEFORE playing e6!` <br>**Hint:** `Slide your c8 Bishop out to f5—active and proud!` <br>**Best:** `Textbook! Bf5 grabs a great diagonal so you never get stuck with a passive Bishop!` <br>**Blunder:** `Don't lock your c8 Bishop in behind e6—bring it out to f5 first!` |
| 9 | `opponent` | `e2e3` | — | *(Auto-played: `7. e3`)* |
| 10 | `player` | `['e7e6']` | `['a7a6']` | **Prompt:** `Now seal your center with e6 so your dark-squared Bishop can step out and your King can castle next!` <br>**Hint:** `Push your e-pawn one square to e6—completing a rock-solid Exchange Slav setup.`<br>**Best:** `Effortless equality! Both Knights out, Bf5 active, e6 solid—next up are Bd6/Be7 and O-O!` <br>**Blunder:** `Reinforce d5 and free your f8 Bishop cleanly with e6!` |

---

## Verification Summary (For Dev `tests/openingLibrary.test.js`)

- **Openings:** `7` (`4` `under_1000` [2 White, 2 Black], `3` `1000_to_1400` [1 White, 2 Black]).
- **Lines:** `14` total (`2` per opening), **`77` interactive player moves** (`7` Move-1 Core lines × `6` moves + `7` Branch-Point lines × `5` moves).
- **Automated Checks Passed (`src/chess/boardController.js`):**
  - `ok: true`, `totalLines: 14`, `totalPlayerSteps: 77`.
  - Every `startFen`, `opponent.move`, `player.bestMoves[0]`, and `safeAlt` is **100% legal in exact sequence**.
  - **0 `safeAlts`** allow opponent checkmate in 1.
