# Architecture

One closure, one HTML file. `build.py` concatenates `gilded-sevens.html` (markup + sprite), the CSS files, and the JS files (`v3.js` with the marker `/*@@BJ@@*/` replaced by the game modules and `/*@@ONLINE@@*/` replaced by `offline.js`).

## Rogue Run
- `rogue_core.js` is deterministic apart from `RG_R` (replaceable RNG) and has no DOM, so a bot can play thousands of runs. Everything is counted in units (one unit = the bet chosen at buy-in).
- A run is a plain JSON object stored in `ui.rg.run`. It is **untrusted input on load**: `rgSane()` checks types, ranges, symbol names, perk ids and caps bank, score and piggy by floor before it is used.
- Flow: `rgSpin` (grid) -> optional nudge -> `rgSettle` (score, streak, tokens, boss rules) -> `rgPresent` (animation) -> features via `rgMini[kind]` -> `rgFloorEnd` (rent, draft or eviction).
- The cabinet is built at a fixed 360x760 and scaled to fit (`rgFit`). Money is only moved by buy-in (before the run starts) and `rgFinish` (cash out or eviction).
- Economy knobs are in `RG_K`, `RG_Q0`, `RG_QG`, `RG_SPINS`, `RG_BUYIN`. Re-run `node tests/rg_sim.js 5000` after changing them.

## Localisation
- `lang.js` is a DOM translator (TreeWalker + MutationObserver over text nodes and `title`, `aria-label`, `placeholder`, `alt`). Originals are remembered per node, so switching back to English restores the exact text.
- The dictionary is `lang_ru.tsv` (`English<TAB>Russian`). `{1} {2}` become capture groups, so one line covers every number or name; captures are translated recursively and ALL-CAPS text is matched case-insensitively and upper-cased. `build.py` embeds the file as `RU_PAIRS`.
- Text that the intro splits into per-word / per-letter spans is translated at the source with `trx()`; canvas or other non-DOM text should use `trx()` too.
- Strings left in English on purpose: the developer debug panel. New UI text: add a line to `lang_ru.tsv` and rebuild; `I18N.seen` lists whatever is still untranslated at runtime.
- Cyrillic: Barlow/Bodoni lack it, so the offline build adds Roboto / Roboto Condensed / Playfair Display to the font stacks (Google Fonts, needs internet).
- Rogue Run is gated by `ui.rgOn` (default off) via `rgApplyOn()` and the `body.rgOff` class.
