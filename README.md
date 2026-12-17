# Enterprise-VSM-Control

**Macro Value Stream & Factory Control Map** — the top-level companion to [Lean-VSM](https://github.com/dannyhinks-alt/Lean-VSM).

Open `dist-offline/index.html` straight from disk (`file://`) in Chrome, Edge, Safari or a mobile browser — no server, no install, no network.

## What it does

- **Single-box roll-up of Lean-VSM streams.** Import one or many `.vsm.json` files (even 20+ step streams). Each file becomes **ONE Macro Process Box + ONE Macro Data Box** showing total and decoupled execution lead time, VA touch time and PCE, RTY, the peak bottleneck and its utilisation, and annual and daily demand. It also carries a `file.vsm.json · N steps rolled up` badge. The Current State box rolls up the file's `current` map and the Future State box rolls up its `future` map. Click a box to see the step breakdown and use **Re-Import / Refresh .vsm.json**.
- **Flagship training model (Current vs Future).** It covers the full high-mix range: 6,000/yr child parts (under 1 day) → 2,000/yr sub-components (hours to 2 weeks) → 80/yr sub-assemblies (20 d) → 20/yr major modules (40 d). Feeder streams converge on 1,000/yr runner assemblies and 1/yr bespoke systems (6–12 months).
- **Stores & Supermarkets (コ).** They show cycle stock, safety/variability buffer, recommended min/max/reorder trigger and live days of cover. Badges flag **⚠️ Starvation Risk** and **⚠️ Excess WIP**.
- **Strategic CONWIP trolley loops.** Little's Law locks the execution lead time. Loops also check critical WIP and whether the feeding store can supply them.
- **Tactical POLCA card loops** between shared multi-route cells. Load is flagged amber above 85% and red above 100%. Card counts are sized using Suri's method, and congestion delay is fed back into every routed stream.
- **Macro Sawtooth Ladder.** It compares Critical-Path Total Lead Time with Decoupled Post-Supermarket Execution Lead Time.
- **Architecture & Guide** (an interactive schematic, a plain-English legend and step-by-step coaching) and the **KPI & Control Guide**. The KPI guide shows each formula, when to use it, when not to use it (with common traps) and citations.
- **File: Open / Save** for `.macro-vsm.json`. Where the browser supports the File System Access API it saves in place and checks `lastModified`, so shared folders get an **Overwrite or Save Copy As?** prompt. Other browsers download the file instead. There is also a 4-option **Clear / Reset** menu with Undo / Redo.

## Develop

```bash
npm install
npm run dev            # Vite dev server
npm run verify         # all gates below
```

### Verification gates (run before every push)

1. `npx tsc --noEmit -p tsconfig.json`
2. `npm test`: roll-up ingestion, CONWIP ripple, store conflicts, cell/POLCA, `.macro-vsm.json` round-trip and NaN sweeps
3. `npm run check:structure`: every file must be 250 lines or fewer, and `src/engine/` must be pure and self-contained
4. `npm run build:offline && npm run smoke`: a headless Playwright run on `dist-offline/index.html` at 390×844 and 1440×900

## Architecture

```
src/engine/      pure TypeScript maths (no React / DOM / outside imports)
  vsmRollup.ts   Lean-VSM map → one macro box's KPIs
  vsmImport.ts   .vsm.json parsing, node creation, refresh
  cellEngine.ts  shared-cell load, VUT congestion, POLCA sizing
  storeEngine.ts supermarket sizing + starvation / excess conflicts
  conwipEngine.ts Little's Law WIP cap, critical WIP
  ladder.ts      critical-path vs decoupled chains
  macroEngine.ts the live ripple: one call recalculates everything
  flagship/      the Current vs Future training model + a 20-step sample stream
src/state/       undoable store, autosave, file I/O
src/components/  canvas, inspector, drawers, guides
src/utils/formatters.ts  the ONE shared formatter (95 → "95%")
```
