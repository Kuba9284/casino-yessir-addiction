# Architecture

One closure, one HTML file. `build.py` concatenates `gilded-sevens.html` (markup + sprite), the CSS files, and the JS files (`v3.js` with the marker `/*@@BJ@@*/` replaced by the game modules and `/*@@ONLINE@@*/` replaced by `offline.js`).

## Rogue Run
- `rogue_core.js` is deterministic apart from `RG_R` (replaceable RNG) and has no DOM, so a bot can play thousands of runs. Everything is counted in units (one unit = the bet chosen at buy-in).
- A run is a plain JSON object stored in `ui.rg.run`. It is **untrusted input on load**: `rgSane()` checks types, ranges, symbol names, perk ids and caps bank, score and piggy by floor before it is used.
- Flow: `rgSpin` (grid) -> optional nudge -> `rgSettle` (score, streak, tokens, boss rules) -> `rgPresent` (animation) -> features via `rgMini[kind]` -> `rgFloorEnd` (rent, draft or eviction).
- The cabinet is built at a fixed 360x760 and scaled to fit (`rgFit`). Money is only moved by buy-in (before the run starts) and `rgFinish` (cash out or eviction).
- Economy knobs are in `RG_K`, `RG_Q0`, `RG_QG`, `RG_SPINS`, `RG_BUYIN`. Re-run `node tests/rg_sim.js 5000` after changing them.
