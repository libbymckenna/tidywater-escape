# Drip: Escape from Plant Nine

A mystery puzzle game that teaches the [tidywater](https://github.com/BrownandCaldwell-Public/tidywater) R package and
the drinking water chemistry underneath it.

**Play it:** https://01a237bb-1690-3bb9-25d7-b9902fcabbf5.share.connect.posit.cloud/

You wake up as **Drip**, a droplet and the last retained sample in a sealed treatment plant. The previous Operator
vanished after "the Incident" and left a note: *"Don't trust my numbers."* Explore each wing of the plant, solve its
puzzles, collect its Seal, and find out what really happened before the Distribution Gate will open.

## What's in the box

| Wing | Mystery | tidywater functions | Concepts |
|---|---|---|---|
| 0. The Ghost in the Ledger | Why was the Operator's pH wrong? | `define_water`, `calculate_activity`, `correct_k`, `balance_ions` | ionic strength, activity coefficients (Davies), corrected K, electroneutrality |
| 1. The Carbonate Crypt | Three sarcophagi, three disguises of carbon | `chemdose_ph`, `solvedose_ph`, `decarbonate_ph` | Bjerrum plot, pH vs alkalinity, CO₂ stripping, chemical dosing |
| 2. The Floc Affair | Who is stealing the alkalinity? | `chemdose_toc`, `chemdose_ph`, `regulate_toc` | Edwards coagulation model, alum consuming alkalinity, Stage 1 DBP TOC-removal table |
| 3. The Carbon Vault | When does the carbon break through? | `gacrun_toc`, `gac_toc`, `gacbv_toc` | breakthrough curves, bed volumes, EBCT, model applicability |
| The Distribution Gate | Reconstruct the Incident | all of the above | an ideal-water dose in a real-water plant |
| 4-6 (sealed, not built yet) | Chlorine, Corrosion, Blending | `solvect_chlorine`, `calculate_corrosion`, `dissolve_pb`, `blend_waters`, ... | see Roadmap |

Puzzle types: **sims** (sliders, live gauges, charts, optional code lock), **consoles** (edit the arguments of a mock R
call, run it, read tidywater-style output including its warnings), and **deductions** (case-file detective work).
Every solved puzzle adds a Field Guide entry and a runnable R snippet to the in-game Script Book. Hints cost stars; stars
set your clarity rank (Murky Droplet to Crystal Clear). Progress is saved in `localStorage`.

## Run it

Requires Node 20+.

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # chemistry engine vs tidywater + puzzle solvability
npm run build      # static site in dist/
```

## Deployment

Hosted on [Posit Connect Cloud](https://connect.posit.cloud). On every push to `main`, the
[Build and publish](.github/workflows/deploy.yml) workflow runs the tests, builds the site and force-pushes `dist/` to
the `deploy` branch. Connect Cloud publishes that branch as a **Static Document** (primary file `index.html`) and
auto-republishes when it changes.

## How the chemistry stays honest

`src/chem/` is a TypeScript port of the tidywater equations the game teaches (`define_water`, `correct_k`,
`calculate_activity`, `chemdose_ph`, `solvedose_ph`, `decarbonate_ph`, `chemdose_toc` (Edwards), `regulate_toc`'s table,
`gacrun_toc`, `gac_toc`, `gacbv_toc`). It covers the carbonate system only (no phosphate, ammonia, silicate, etc.).

`scripts/make_reference.R` runs the real package and writes `tests/fixtures/tidywater_reference.json`;
`tests/chem.test.ts` checks the port against it (ionic strength, corrected K, carbonate species, post-dose pH and
alkalinity, solved doses, TOC and UV254 after coagulation, GAC curves). The fixture was generated with **tidywater
0.11.0**. If tidywater changes a model, re-run the script and the tests will show exactly what moved. Puzzle answers are
never hard-coded: each code lock calls the engine.

`tests/puzzles.test.ts` checks that every puzzle is solvable and is not already solved at its default settings.

## Adding a wing

Content is plain data, so a new wing needs no UI work:

1. If it needs new chemistry, add it to `src/chem/` and a case to `scripts/make_reference.R` + `tests/chem.test.ts`.
2. Create `src/cases/caseN.ts` exporting a `Case` (see `case0.ts`): an intro and outro conversation, hotspots (notes,
   puzzles, an exit door) and puzzles (`sim`, `console` or `deduce`; types in `src/game/types.ts`).
3. Register it in `src/cases/index.ts` (move it out of `SEALED`) and add a trophy in `ACHIEVEMENTS`.
4. `npm test`: the puzzle tests will tell you if the puzzle can't be solved or is solved by default.

Puzzles unlock each other through flags (`requires: ["puzzle:0a"]`), the Nancy Drew way: you find the key in one object
and use it on the next.

## Layout

```
src/chem/      tidywater port (core.ts: water, ionic strength, K; treatment.ts: dosing, coagulation, GAC)
src/cases/     one file per wing, story text, puzzles
src/game/      data types and save state
src/ui/        puzzle runner, notebook, dialogue, scenes (SVG art), screens
tests/         engine vs R, puzzle solvability
scripts/       make_reference.R
```

## Roadmap

- **Wings 4-6**: Chlorine Chamber (`solvect_chlorine`, `chemdose_chlordecay`, `chemdose_chloramine`, `chemdose_dbp`),
  Corrosion Cellar (`calculate_corrosion`, `dissolve_pb`, `dissolve_cu`, LSI/CCPP), Blend Basin (`blend_waters`,
  `balance_ions`, `ozonate_bromate`, `pac_toc`). Each needs the port of the model plus a reference fixture.
- **Desktop app**: wrap the `dist/` build with [Tauri](https://tauri.app) (small installers) or Electron.
- **Mobile app**: wrap the same build with [Capacitor](https://capacitorjs.com) for iOS and Android. The UI is already
  responsive and touch-sized (48 px targets, no hover-only controls, safe-area insets), and it has no server
  dependency. Needs app icons and a splash screen.
- Sound and music, a "lab bench" free-play mode with randomized waters after each wing, a daily challenge, and a
  shareable Script Book export.
