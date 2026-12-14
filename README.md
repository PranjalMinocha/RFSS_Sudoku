# RFSS Sudoku — Constraint Visualizer & Solver

**[Open the live demo](https://rfss-sudoku.vercel.app/)**

A browser-based project demo for editing Sudoku grids, inspecting constraints and replaying a solver's search. This completes the original prototype's input and solving flow while preserving the existing React source.

## Features

- Editable 9×9 grid, keyboard navigation, number buttons, clue locking and undo.
- Row, column and block duplicate detection, with blank cells ignored.
- Block summaries based on filled cells and duplicate checks, not sum alone.
- Text/file import and four examples: classic, harder, conflicting and empty.
- Actual minimum-remaining-values backtracking solver, checking for up to two solutions.
- Recorded placements/removals with a step slider and playback.
- Search-based one-cell hints, with their meaning disclosed.

All computation is local. No API key, backend, account, build step or sleeping server is required. No progress is saved between visits.

## Run locally

```sh
python -m http.server 8080 --directory web
```

Open http://localhost:8080. Use HTTP so the browser's local worker can load.

```sh
node --check web/app.js
node --test tests/solver.test.cjs
```

Tests cover input validation, index-zero duplicates, solution validity and clue preservation, uniqueness, multiple solutions, unsatisfiable grids, search limits and replay correctness. The original `src/`, `public/` and package files remain for reference; the standalone demo in `web/` does not use their dependencies.

## Deployment

Import this repository into Vercel. `vercel.json` disables framework detection and dependency installation, runs a dependency-free JavaScript syntax check instead of the legacy React build, and publishes `web` as static output. No environment variables are needed. GitHub pushes automatically redeploy once connected. Cloudflare Pages can also publish `web` without a build step.

## Method and limits

The new solver is a conventional MRV backtracking implementation; no undocumented RFSS research algorithm is claimed. It validates the input, searches the most constrained empty cell first, and stops after finding two solutions or visiting 250,000 search nodes. Browser execution has a ten-second timeout. Uniqueness is reported only when a complete search finds one solution; a cap or timeout leaves it unknown.

The trace records at most 12,000 actions up to the first solution. Capped traces are labeled and a full solution, if found, remains available separately. Timing includes the second-solution check and is a single local measurement. Hints use the first valid completion, not a human-style logical deduction. A partial grid without duplicates can still be unsatisfiable.

The original prototype's duplicate checks treated a previously seen index of zero as false, and its accuracy/progress display used incomplete or fixed data. The standalone demo uses explicit maps for duplicate positions and reports actual search results instead of an accuracy percentage. Original files are preserved rather than presented as a completed solver.
