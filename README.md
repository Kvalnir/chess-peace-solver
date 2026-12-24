# Chess Peace Solver

A mobile-first Progressive Web App (PWA) for solving [Chess Peace](https://chesspeace.app/) puzzles — place every chess piece so that none can capture another.

**Live app → [kvalnir.github.io/chess-peace-solver](https://kvalnir.github.io/chess-peace-solver/)**

---

## Features

- **The board is an island** — blocked squares are water, raked in rings around the coast like the gravel in a Japanese dry garden. It is also a reminder of the rules: rooks, bishops and queens stop at the shore, and knights jump the gap
- **Hand-drawn pieces and icons** — the same on every device, and sharp at any size
- **All five puzzle modes** — Classic, Multiples, Two-Colour, Islands, Presets
- **Board-first layout** — the controls are packed into four compact rows (five while placing pieces) so the board takes everything left over; on a phone it ends up limited by the width of the screen rather than by the chrome around it
- **Fits any window** — the whole UI sizes to the viewport without scrolling, and rebalances on resize or orientation change. Only a window too small for the minimum cell size, or too short for the controls, scrolls
- **Side-by-side in landscape** — in a window wider than it is tall, the controls move beside the board so it can use the full height
- **Day & night themes** — follows your OS appearance by default; tap the header icon to cycle Dark (moon) → Light (sun) → System (half disc). Your choice is remembered, and the PWA status-bar colour matches the active theme
- **Tap-to-place & drag-paint** — touch-optimised board interaction
- **Keyboard & screen reader support** — `Tab` to the board, move with the arrow keys, and press `Enter` or `Space` to use the active tool. Each square announces what is on it
- **Undo & redo** — steps back through board edits, tray changes, board size, mode switches and Reset; a whole drag-painted run is a single step
- **One coastline per island** — each group of open squares has its own inked coast, and islands that only touch at a corner stay visibly separate. A dot in every blocked square keeps them countable
- **Non-square boards** — 4 to 6 columns and rows. Choosing the columns sets the rows to match, so set the rows second
- **Smart staging tray** — auto-populated with one of each piece in Classic/Islands/Presets modes; placing a piece takes it out of the tray, and removing it puts it back
- **Preset squares** — mark positions with a stone in Presets mode; every marked square must be occupied in the solution, but pieces may be placed anywhere on the board
- **WebWorker solver** — runs off the main thread so the UI never freezes; the Solve button doubles as **Cancel** while a search is running, and any board edit mid-solve discards the stale search automatically
- **Solve time display** — the result and compute time share one space with the mode hint, so nothing on the page moves when a solve finishes. If pieces you placed already attack each other, it says so
- **Animated reveal** — solution pieces land on the board one by one, each sending out a ring in the sand (honours your OS reduced-motion setting)
- **Offline capable** — works without an internet connection after the first visit, fonts included
- **iOS PWA** — install via Safari → Share → Add to Home Screen

---

## How to Use

### Recommended workflow

1. **Set board size** — match your puzzle (Cols × Rows)
2. **Select mode** — choose the puzzle type
3. **Block tool is active by default** — tap squares to mark them blocked
4. **Switch to Preset tool** *(Presets mode only)* — mark squares where pieces must go
5. **Switch to Place tool** — fix any pieces at known positions
6. **Check the staging tray** — adjust counts if needed
7. **Tap Solve** — the solver's pieces land on the board, standing in raked sand; the ones you placed have a red seal. Tap again mid-search to cancel

### Board tools

| Tool | Action |
|---|---|
| **Place** | Tap empty square to place selected piece · Tap piece again to remove |
| **Block** | Tap to mark a square inaccessible · Tap again to unblock |
| **Preset** | *(Presets mode only)* Tap to mark a position that must contain a piece · Tap again to unmark · A piece you place on a marker stands on its stone; a block hides it until the block is removed |
| **Erase** | Tap anything to remove it · A marker hidden underneath comes back; tap again to remove that too |

**Drag-paint:** Hold and drag across squares to apply the same action to multiple squares at once. The first square decides the action, so a drag that starts by blocking only blocks. In Classic, Islands and Presets modes, dragging with Place stops when the tray has no more of that piece.

**Piece picker:** The row of piece buttons appears while the **Place** tool is active — it only affects what that tool puts down. In Two-Colour mode a White/Black toggle appears beside it.

**Undo / redo:** The curved arrows at the end of the tool row step through your edits — board squares, tray changes, board size, mode switches and Reset. A drag-painted run of squares undoes as one step. On a keyboard: `Ctrl`/`Cmd` + `Z` to undo, `Ctrl`/`Cmd` + `Shift` + `Z` or `Ctrl`/`Cmd` + `Y` to redo. History holds the last 50 edits.

### Puzzle modes

| Mode | Description |
|---|---|
| **Classic** | One of each piece type — tray auto-fills with all six |
| **Multiples** | Some pieces appear more than once — set how many of each in the tray |
| **Two-Colour** | White and black share the board, and only opposite colours threaten each other — the tray gets a row for each. Leaving this mode removes the black pieces (undo brings them back) |
| **Islands** | Blocked squares split the board into separate regions — tray auto-fills with all six |
| **Presets** | Mark the squares that must hold a piece — tray auto-fills with all six. Leaving this mode removes the markers (undo brings them back) |

### Rules the solver follows

No piece may be able to capture another. Pieces attack as they do in chess:

- **Rooks, bishops and queens** stop at a blocked square, and at the first piece in their way. This matters in Two-Colour mode: with a white rook, a white knight and a black pawn in a row, the knight shields the pawn from the rook.
- **Knights** jump over blocked squares and pieces.
- **Kings and pawns** reach adjacent squares, including ones that only touch at a corner. White pawns attack up the board and black pawns attack down.
- **Islands** follow the same rules, so pieces *can* threaten each other across a gap: a knight by jumping it, others where two islands touch at a corner.

These were checked against [chesspeace.app](https://chesspeace.app/) in December 2026. The site describes Islands as "Pieces only threaten others on their island", but its web game's rules, its screenshots and its puzzles all allow threats across the gap. "Islands 6×6 Hard #1", for example, has the single solution the site promises only when they do.

### Staging tray

The tray holds pieces for the solver to auto-place.

- **`+` mode** — tap a piece icon to queue one copy
- **`−` mode** — tap a piece icon to remove one copy
- **Bin** — empties the tray in one tap, leaving the board and tools untouched
- In Classic / Islands / Presets modes, the tray starts with one of each piece and stays in sync with fixed pieces placed on the board
- Pieces you add to the board beyond what the tray holds are allowed, but they don't go into the tray when removed
- A faded piece means none of that kind is queued. In Two-Colour mode each side has its own shelf

### Reset

Clears the board, refills the staging tray (or empties it in Multiples and Two-Colour modes) and switches to the **Block** tool. The board size and mode stay as they are.

---

## Reading the Board

| What you see | What it means |
|---|---|
| Sand | A square a piece can stand on |
| Water with a dot | A blocked square |
| Grey stone | A preset: this square must hold a piece |
| Piece in raked sand rings | The solver placed it |
| Piece with a red seal | You placed it |
| Solid dark tile (pale at night) | The selected mode, size or tool · also a message that needs attention, such as "No valid arrangement exists." |

Red is kept for the Solve button, the seal and the logo. The colours are the `light-dark(day, night)` tokens at the top of `src/index.css`.

---

## Project Structure

```
chess-peace-solver/
├── .github/
│   ├── workflows/deploy.yml       # GitHub Actions — check, build & deploy
│   ├── workflows/ci.yml           # Audit, tests + build check (also weekly)
│   └── dependabot.yml             # Monthly dependency-update PRs
├── public/
│   ├── icons/                     # PWA icons, browser-tab icon and page logo
│   └── generate-icons.html        # The master icon drawing; open in a browser to export it
├── src/
│   ├── solver/
│   │   ├── engine.js              # Attack rules + backtracking solver
│   │   └── worker.js              # WebWorker wrapper
│   ├── state/
│   │   └── puzzle.js              # Board, tray & undo history rules (pure reducer)
│   ├── art/
│   │   ├── coast.js               # Coastlines and shore as SVG paths (pure functions)
│   │   ├── Sea.jsx                # The page behind everything: raked water + mainland
│   │   ├── BoardArt.jsx           # The island, stones and pieces under the squares
│   │   ├── Pieces.jsx             # The piece set
│   │   └── Icon.jsx               # Interface icons
│   ├── components/
│   │   ├── Board.jsx              # Interactive grid: drag-paint + keyboard
│   │   ├── Controls.jsx           # Board size, tools, piece picker, undo/redo
│   │   ├── StagingTray.jsx        # Piece queue for the solver
│   │   ├── ModeTabs.jsx           # Game mode buttons
│   │   └── StatusLine.jsx         # Mode hint, or the result of a solve
│   ├── App.jsx                    # Root component, solver lifecycle & theme
│   ├── main.jsx                   # React entry point + fonts
│   └── index.css                  # Layout, day + night themes (light-dark() tokens)
├── test/                          # Solver, puzzle-state and coastline tests (npm test)
├── index.html                     # iOS PWA meta tags
├── vite.config.js                 # Vite + PWA plugin config
├── package.json
└── package-lock.json              # Exact dependency versions (npm ci installs these)
```

---

## Tech Stack

| | |
|---|---|
| Framework | React 19 |
| Bundler | Vite 8 |
| PWA | vite-plugin-pwa (Workbox) |
| Styling | Plain CSS custom properties, inline SVG artwork |
| Fonts | Zen Antique (title), Zen Kaku Gothic New (everything else) — self-hosted via Fontsource |
| Solver | Pure JS backtracking, runs in a WebWorker |
| Hosting | GitHub Pages (free) |
| Bundle size | ~85 KB gzipped (~78 KB of it the React/app chunk), plus ~45 KB of fonts |

---

## Local Development

Requires [Node.js](https://nodejs.org/) 20.19 or newer, or 22.12 or newer on version 22 (Vite 8's minimum; CI builds on Node 24).

```bash
npm ci           # install the exact versions recorded in package-lock.json
npm run dev      # start the Vite dev server with hot reload
npm test         # run the tests
npm run build    # produce the production bundle in dist/
npm run preview  # serve the built bundle locally to verify it
```

---

## Deploying Changes

This repo uses GitHub Actions (`.github/workflows/deploy.yml`). Every push to `main` automatically runs the checks, then rebuilds and redeploys — no local tools needed. If a check fails, the live site stays as it was.

To update the live app:
1. Commit a change to `main` (edit locally and push, or edit a file directly on GitHub via the pencil icon)
2. Wait a minute or two for the Actions workflow to check, build and deploy
3. The live URL updates automatically

### Dependency security

`package-lock.json` pins every package to an exact version, and both workflows install from it with `npm ci`, so the live site ships exactly the versions that were checked. The CI workflow (`.github/workflows/ci.yml`) audits the dependencies, runs the tests and does a test build on every pull request, before every deploy, and again every Monday. A known vulnerability in a package that ships to visitors fails the check; one in a build tool only shows a warning, because Dependabot already opens a PR for it. Dependabot opens monthly PRs to bump dependencies; CI checks each one, so merge them when green.

If you edit `package.json` by hand, run `npx npm@11 install` once to update `package-lock.json`, and commit both files together. npm 10 and older drop the `libc` entries from the lockfile, which tell Linux which build of a package to install.

---

## Solver Algorithm

The engine began as a JavaScript port of a Python notebook. Its attack rules have since been corrected to match the game (see [Rules the solver follows](#rules-the-solver-follows)).

- **Backtracking search** with early constraint pruning
- **Heuristic ordering** — heavier pieces placed first (Q → R → B → K → N → P) to fail fast
- **Symmetry breaking** — identical pieces (same kind and colour) are forced into increasing board order, pruning the redundant permutations of *k* copies down to one — a large speedup in Multiples mode
- **Precomputed lines** — for every pair of squares joined by an open straight or diagonal line, the squares in between are listed once at board initialisation, so the search never re-walks the board
- **Two-Colour shields** — same-colour pieces never threaten each other, but they can stand in the way of an attack. The solver first looks for an arrangement that needs no such shield, then searches with shields allowed. An ordinary six-piece puzzle solves in milliseconds; a very crowded Two-Colour board, such as 12 pieces on 4×4, can take several seconds. More pieces than open squares is rejected at once
- **Preset square constraint** — in Presets mode, pieces may be placed on any accessible square, but every marked square must be occupied in the final solution; preset squares are tried first and branches are pruned early when remaining empty presets exceed pieces left to place

The tests in `test/` solve six puzzles shown on chesspeace.app, compare the solver with a separate brute-force search on random boards, check the tray, drag and undo rules, and check that the drawn coasts enclose exactly the open squares.

---

## Credits

Original solver logic — Python notebook  
PWA port — built with Claude (Anthropic)
