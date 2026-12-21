# Casino Yessir Addiction (offline roguelike test build)

A play-money casino in one HTML file (`index.html`). **This is the offline test build of 99G1C** with the new **Rogue Run**, a roguelike mode inside the Slots game. There is no network code at all: no accounts, no leaderboards, no Firebase. Every game is included, and the admin-only Mega machine has a lobby tile so it can be tested.

Play money only. Nothing here is real gambling.

## Language and settings
- The whole game is **Russian by default**. Settings > Display > **Language** switches Russian / English at any time (the choice is saved).
- **Rogue Run is OFF by default.** Turn it on in Settings > Play > **Rogue Run**; until then its button and the NEW badge are hidden.

## What is new: Rogue Run
Open **Slots**, then press **ROGUE RUN**. A skeuomorphic cabinet (chrome and lacquer, seven segment displays, lit arcade buttons, dot matrix strip, coin slot and tray) hosts a roguelike climb:

- Buy in (14 x your bet unit), then climb floors. Each floor gives you spins and a **rent** to beat. Pay it, bank the surplus, draft one of three **perks**, then cash out or push your luck. Fail the rent and you keep only 25% of the bank.
- Every 4th floor is a **boss** (Taxman, Ice Queen, Vault Guard, Slot Dragon) with a rule of its own and an HP bar.
- 243 ways to win. Hold, nudge, mulligan, and a red or black gamble after wins.
- Bonus screens: **Free Spins** (sticky wilds, climbing multiplier), **Hold & Spin** (lock coins, 3 respins, Mini / Minor / Major / Grand), **Treasure Pick**, **Lucky Trail** (3D dice board), **Lucky Wheel**, **Lucky Drop** (plinko), **Gamble ladder**.
- 25 perks in three rarities.

The maths is tuned by simulation (`tests/rg_sim.js`): a bot cashing out after 2 floors returns about 108% of the buy-in and about 148% after 3 floors, and most deep runs end in eviction.

## Layout
- `index.html` is the built page. `src/` holds the sources, `src/build.py` assembles them (`OFFLINE=1 python3 build.py`).
- `src/rogue_core.js` pure rules (no DOM). `src/rogue.js` cabinet and run loop. `src/rogue_mini.js` bonus screens. `src/rogue.css` styling.
- `src/offline.js` replaces the online and admin modules with stubs.
- `tests/rg_*.js` Playwright and simulation scripts.
