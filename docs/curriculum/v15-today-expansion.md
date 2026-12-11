# ChessNuts V1.5 Today & Train Drill Expansion (+10 Verified Drills)

**Author:** Chess Pedagogy & Curriculum Consultant  
**Task:** V1.5 Sprint 8 (`CN-029`) — Eliminate Daily Workout Repetition  
**Verification:** **100% programmatically verified** via `src/chess/boardController.js` (`10/10` drills legal, exact `preFen + opponentMove === fen`, `0` `safeAlts` allowing checkmate in 1)  
**Target Audience:** Practical `600–1300 Elo` bottlenecks  
**Status:** Ready for Dev & Marketing Implementation

---

## Summary Table (+10 Brand-New Drills)

| # | Drill ID | Type | Track | Elo | Orientation | Focus |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- |
| 1 | `cct_pin_win_knight` | `cct` | `blunder_radar` | 800 | `white` | Absolute Rook pin winning an undefended Knight |
| 2 | `cct_skewer_rook` | `cct` | `blunder_radar` | 850 | `white` | Bishop skewer winning a corner Rook |
| 3 | `cct_discovered_attack` | `cct` | `blunder_radar` | 950 | `white` | Discovered check winning an undefended Queen |
| 4 | `cct_cluttered_free_knight` | `cct` | `blunder_radar` | 750 | `white` | Spotting a hanging Knight in a noisy middlegame |
| 5 | `reflex_hanging_queen` | `reflex` | `blunder_radar` | 700 | `white` | 5s Reflex: opponent drops Queen onto `g5` |
| 6 | `reflex_back_rank_drop` | `reflex` | `blunder_radar` | 800 | `white` | 5s Reflex: opponent abandons back-rank defense |
| 7 | `reflex_free_knight` | `reflex` | `blunder_radar` | 650 | `white` | 5s Reflex: opponent jumps Knight into `h3` pawn |
| 8 | `endgame_kq_mate` | `endgame` | `skills_lab` | 650 | `white` | King + Queen checkmate in 1 (`Qa8#`) |
| 9 | `endgame_king_escort` | `endgame` | `skills_lab` | 850 | `white` | Lead with your King in front of the pawn (`Kf6`/`Kd6`) |
| 10 | `endgame_avoid_stalemate` | `endgame` | `skills_lab` | 800 | `white` | Deliver `Qg7#` instead of stalemating with `Qg6??` |

---

## Part A — +4 C.C.T. Tactical Scans (`type: 'cct'`, `track: 'blunder_radar'`)

### 1. `cct_pin_win_knight`
- **Elo Band:** `800` | **Orientation:** `white`
- **`fen`:** `4k3/ppp3pp/8/4n3/8/8/PPP3PP/3R2K1 w - - 0 1`
- **`bestMoves`:** `['d1e1']`
- **`safeAlts`:** `[]`
- **`dangerArrow`:** `{ from: 'd1', to: 'e1' }`
- **Copy (`drills.cct_pin_win_knight.*`):**
  - **Title:** `Pin & Win the Knight`
  - **Prompt:** `Scan Threats! Black's Knight is lined up right in front of their King—slide your Rook to pin it and win it for free!`
  - **Hint:** `Move your Rook onto the e-file! The Knight is frozen to its King and has zero defenders.`
  - **Explain Best:** `Frozen solid! Re1 pins the Knight straight to the King—Black can't move it AND can't defend it. Free piece!`
  - **Explain Blunder:** `Look at the e-file! Lining up your Rook with Black's Knight and King freezes the Knight in place—play Re1!`

### 2. `cct_skewer_rook`
- **Elo Band:** `850` | **Orientation:** `white`
- **`fen`:** `6r1/pp5p/4k3/8/8/3B4/PP4PP/6K1 w - - 0 1`
- **`bestMoves`:** `['d3c4']`
- **`safeAlts`:** `[]`
- **`dangerArrow`:** `{ from: 'd3', to: 'c4' }`
- **Copy (`drills.cct_skewer_rook.*`):**
  - **Title:** `The Royal Bishop Skewer`
  - **Prompt:** `Scan Checks first! Black's King and Rook are lined up on a light-squared diagonal—skewer them both!`
  - **Hint:** `Slide your Bishop to c4 to check the King AND X-ray the Rook hiding behind it on g8!`
  - **Explain Best:** `Kabobbed! Bc4+ forces the King to step aside, leaving Black's g8 Rook completely free for your winter stash!`
  - **Explain Blunder:** `Always scan Checks first! Bc4+ skewers the King right onto the g8 Rook and wins a whole Rook!`

### 3. `cct_discovered_attack`
- **Elo Band:** `950` | **Orientation:** `white`
- **`fen`:** `4k3/pp3ppp/8/q1p1B3/8/8/PP3PPP/4R1K1 w - - 0 1`
- **`bestMoves`:** `['e5c3']`
- **`safeAlts`:** `[]`
- **`dangerArrow`:** `{ from: 'e1', to: 'e8' }`
- **Copy (`drills.cct_discovered_attack.*`):**
  - **Title:** `Discovered Check Queen Snatch`
  - **Prompt:** `Your Rook is hiding behind your Bishop aiming at Black's King! Move the Bishop to unleash discovered check AND attack Black's Queen!`
  - **Hint:** `Pull your e5 Bishop back to c3—it attacks Black's a5 Queen while your e1 Rook screams CHECK!`
  - **Explain Best:** `Filthy tactic! Bc3+ unleashes a discovered check from your Rook so Black MUST move their King—and you scoop up the Queen!`
  - **Explain Blunder:** `Your Rook on e1 wants to check the King! Move your Bishop to c3 to attack Black's Queen with discovered check!`

### 4. `cct_cluttered_free_knight`
- **Elo Band:** `750` | **Orientation:** `white`
- **`fen`:** `r1bq1rk1/ppp2ppp/2npp3/2b5/2B1Pn2/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 8`
- **`bestMoves`:** `['c1f4']`
- **`safeAlts`:** `[]`
- **`dangerArrow`:** `{ from: 'c1', to: 'f4' }`
- **Copy (`drills.cct_cluttered_free_knight.*`):**
  - **Title:** `Middlegame Radar: Free Knight`
  - **Prompt:** `Don't get tunnel vision on a busy board! Run a quick Captures scan—Black just dropped a Knight right in front of your Bishop.`
  - **Hint:** `Look at your dark-squared Bishop on c1—there's an undefended Black Knight sitting right on its diagonal!`
  - **Explain Best:** `Eagle eyes! Bxf4 snags a completely free Knight in a busy middlegame. Never miss free pieces when the board gets noisy!`
  - **Explain Blunder:** `Slow down and check Captures! Black's Knight on f4 has zero defenders—snap it up with Bxf4!`

---

## Part B — +3 5-Second Blunder Reflex (`type: 'reflex'`, `track: 'blunder_radar'`)

### 5. `reflex_hanging_queen`
- **Elo Band:** `700` | **Orientation:** `white`
- **`preFen`:** `r1b2rk1/ppp2ppp/2np1q2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 8`
- **`opponentMove`:** `{ from: 'f6', to: 'g5' }`
- **`fen`:** `r1b2rk1/ppp2ppp/2np4/2b1p1q1/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 1 9`
- **`targetSquare`:** `'g5'`
- **`bestMoves`:** `['c1g5', 'f3g5']`
- **`safeAlts`:** `[]`
- **Copy (`drills.reflex_hanging_queen.*`):**
  - **Title:** `5s Reflex: Free Queen on g5!`
  - **Prompt:** `Quick! Tap the square where your opponent just threw their Queen away before the 5-second bar hits zero!`
  - **Hint:** `Black's Queen just landed on g5—right in the crosshairs of BOTH your c1 Bishop and f3 Knight!`
  - **Explain Best:** `Lightning paws! Both Bxg5 and Nxg5 win a free Queen—classic under-1000 blunder punished instantly!`
  - **Explain Blunder:** `Always check where the enemy Queen just landed! On g5, it's attacked by both your Bishop and Knight!`

### 6. `reflex_back_rank_drop`
- **Elo Band:** `800` | **Orientation:** `white`
- **`preFen`:** `3r2k1/5ppp/8/8/8/8/5PPP/4R1K1 b - - 0 1`
- **`opponentMove`:** `{ from: 'd8', to: 'd3' }`
- **`fen`:** `6k1/5ppp/8/8/8/3r4/5PPP/4R1K1 w - - 1 2`
- **`targetSquare`:** `'e8'`
- **`bestMoves`:** `['e1e8']`
- **`safeAlts`:** `[]`
- **Copy (`drills.reflex_back_rank_drop.*`):**
  - **Title:** `5s Reflex: Abandoned Back Rank!`
  - **Prompt:** `Black's Rook just left the 8th rank undefended! Tap the instant checkmate square before time runs out!`
  - **Hint:** `Black's King is trapped behind its own pawns—tap the square where your Rook delivers back-rank mate!`
  - **Explain Best:** `Squirrel-speed checkmate! The second a defender leaves the back rank, slam Re8# on the board!`
  - **Explain Blunder:** `Watch the 8th rank! When Black's Rook stepped away to d3, e8 became instant checkmate!`

### 7. `reflex_free_knight`
- **Elo Band:** `650` | **Orientation:** `white`
- **`preFen`:** `r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N1P/PPP2PP1/R1BQ1RK1 b kq - 0 7`
- **`opponentMove`:** `{ from: 'f6', to: 'g4' }`
- **`fen`:** `r1bqk2r/ppp2ppp/2np4/2b1p3/2B1P1n1/2NP1N1P/PPP2PP1/R1BQ1RK1 w kq - 1 8`
- **`targetSquare`:** `'g4'`
- **`bestMoves`:** `['h3g4']`
- **`safeAlts`:** `[]`
- **Copy (`drills.reflex_free_knight.*`):**
  - **Title:** `5s Reflex: Knight Into a Pawn!`
  - **Prompt:** `Your opponent forgot about your h3 pawn! Tap the free Knight they just jumped into danger!`
  - **Hint:** `Check your h3 pawn's diagonal—Black's Knight just landed right in front of it on g4!`
  - **Explain Best:** `Snap! hxg4 wins a free Knight! Under 1000 Elo, players jump into h3 pawns all day long.`
  - **Explain Blunder:** `Never miss a pawn capture! Your h3 pawn was guarding g4 the whole time—free Knight!`

---

## Part C — +3 Essential Endgames (`type: 'endgame'`, `track: 'skills_lab'`)

### 8. `endgame_kq_mate`
- **Elo Band:** `650` | **Orientation:** `white`
- **`fen`:** `4k3/8/4K3/8/8/8/Q7/8 w - - 0 1`
- **`bestMoves`:** `['a2a8']`
- **`safeAlts`:** `[]`
- **Copy (`drills.endgame_kq_mate.*`):**
  - **Title:** `King + Queen Knockout`
  - **Prompt:** `Your King already took away Black's escape squares! Slide your Queen to the back rank for checkmate in 1.`
  - **Hint:** `Your King on e6 guards d7, e7, and f7—deliver check along the 8th rank with your Queen!`
  - **Explain Best:** `Textbook King + Queen checkmate! Qa8# seals the entire 8th rank while your King blocks every escape!`
  - **Explain Blunder:** `Don't chase the King in circles—your King already guards the 7th rank, so Qa8# is checkmate right now!`

### 9. `endgame_king_escort`
- **Elo Band:** `850` | **Orientation:** `white`
- **`fen`:** `4k3/8/8/4K3/4P3/8/8/8 w - - 0 1`
- **`bestMoves`:** `['e5f6', 'e5d6']`
- **`safeAlts`:** `[]`
- **Copy (`drills.endgame_king_escort.*`):**
  - **Title:** `Lead With Your King!`
  - **Prompt:** `Golden Endgame Rule: march your King IN FRONT of your pawn onto the 6th rank to guarantee a brand-new Queen!`
  - **Hint:** `Don't push e5 yet (that lets Black draw!). Step your King diagonally up to f6 or d6 to clear the runway!`
  - **Explain Best:** `Grandmaster endgame skill! Stepping to f6 or d6 seizes the key squares in front of your pawn—promotion is now unstoppable!`
  - **Explain Blunder:** `Careful! Pushing e5 too early lets Black play Ke7 and hold a draw. Always lead with your King to f6 or d6 first!`

### 10. `endgame_avoid_stalemate`
- **Elo Band:** `800` | **Orientation:** `white`
- **`fen`:** `7k/8/5K2/8/6Q1/8/8/8 w - - 0 1`
- **`bestMoves`:** `['g4g7']`
- **`safeAlts`:** `[]`
- **Copy (`drills.endgame_avoid_stalemate.*`):**
  - **Title:** `No Stalemate! Deliver Mate!`
  - **Prompt:** `Danger of heartbreak! Black's King is trapped in the corner—deliver checkmate cleanly without accidentally stalemating!`
  - **Hint:** `Do NOT play Qg6 (that's stalemate!). Put your Queen right in front of the King on g7—protected by your King on f6!`
  - **Explain Best:** `Boom! Qg7# is checkmate! Bonus win: you dodged 1. Qg6?? which would have thrown away a won game to stalemate!`
  - **Explain Blunder:** `Watch out for stalemate! Moving to g6 leaves Black with zero legal moves (a draw!). End it cleanly with Qg7#!`
