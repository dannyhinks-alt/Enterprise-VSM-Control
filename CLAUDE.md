# CLAUDE.md — Enterprise-VSM-Control Architectural & UX Constitution

## 1. Mission & `.vsm.json` Single-Box Roll-Up Contract
- **Purpose:** Top-level Macro Value Stream & Factory Control Map companion to `Lean-VSM`. Works immediately out-of-the-box with a pre-built multi-tier flagship model AND ingests individual `.vsm.json` stream files (even large 15–25 step detailed value streams), **rolling each imported stream up into ONE single Macro Process Box + ONE Macro Data Box** on the enterprise canvas—never exploding all underlying micro-steps onto the macro map.
- **Single-Box Roll-Up Data Contract:** Each imported `.vsm.json` file collapses into a single Macro Node displaying:
  - Stream Title, Tier/Feeder Role, & Source File Badge (`<filename>.vsm.json · N steps rolled up`)
  - Rolled-up `Total Lead Time` & `Decoupled Execution Lead Time`
  - Rolled-up `VA Touch Time` & `PCE %`
  - Rolled-up `RTY %` (Rolled Throughput Yield)
  - `Peak Bottleneck Step Name & Utilisation %`
  - `Annual & Daily Demand`
  - Clicking the Macro Box opens its Inspector showing a compact breakdown of the underlying steps from the imported file plus a 1-click **`Re-Import / Refresh .vsm.json`** button.
- **Zero-Server Single-File Delivery:** Must compile cleanly to a standalone, zero-dependency `dist-offline/index.html` (`vite-plugin-singlefile`) that runs directly via `file://` in Chrome, Edge, Safari, and mobile browsers. Always rebuild `dist-offline/index.html` and force-add it (`git add -f dist-offline/index.html`) before committing.

## 2. Live Mathematical Ripple & Operational Conflict Rules (`src/engine/`)
- **Every Parameter Change Ripples Live:** Changing CONWIP Trolley counts, Store/Supermarket buffers, POLCA card decks, or re-importing an updated `.vsm.json` stream MUST immediately recalculate the entire Macro Value Stream and Sawtooth Ladder:
  1. **CONWIP Trolley Ripple (Little's Law):** Increasing `Trolley Count (WIP Cap)` proportionally increases `Controlled Execution Lead Time = (Trolleys × Units per Trolley) ÷ Daily Demand` and checks whether upstream Stores/Supermarkets hold enough stock to fill those trolleys without stalling.
  2. **Store / Supermarket Starvation & Bloat Conflicts:** Automatically flag red **`⚠️ Starvation Risk`** if a Store's `Live Days of Cover < Replenishment Lead Time + Safety Buffer` (or if a CONWIP trolley release exceeds available supermarket stock), and amber **`⚠️ Excess WIP`** if cover exceeds `2.5×` target max.
  3. **Shared Multi-Route Cell Overload Conflicts:** Sum demand + changeover (`C/O`) load across all streams routed through a shared cell/monument; flag **`> 85%` Caution** and **`> 100%` Overload**, feeding resulting queue congestion delay back into affected streams.
- **Shared-Folder File Save Conflict Protection:** Track `file.lastModified` on opened `.macro-vsm.json` files; if modified externally before saving, prompt **`Overwrite or Save Copy As?`** and execute the user's chosen write cleanly.
- **Pure Engine Isolation:** Everything in `src/engine/` MUST be 100% pure TypeScript with **zero** React, DOM, or UI imports, and **zero** imports reaching outside `src/engine/`. Guard all math against `NaN` and zero-demand edge cases.
- **Strict File Size Limit & Shared Formatters:** Every file in `src/` MUST be `<= 250 lines` (`npm run check:structure`). Use a single shared formatter (`src/utils/formatters.ts`) where values in `0–100` points format once as `95%` (never `9,500%`).

## 3. Beginner-Friendly Architecture Guide, KPI Guidance & Hover Coaching
- **Interactive `Architecture & Schematic Guide` Modal (`? How It Works`):** Written so someone who has never heard of a Value Stream Map, CONWIP trolley, or POLCA card understands the system immediately:
  - Visual interactive schematic showing how individual `.vsm.json` files from `Lean-VSM` roll up into tiered parent–child boxes and feeders, how Stores/Supermarkets (`コ`) decouple lead times, and how Strategic CONWIP + Tactical POLCA control material movement.
  - Plain-English *"What Is This Map Telling Me?"* legend decoding every symbol, Sawtooth Ladder line, and Starvation/Overload conflict badge.
- **World-Class `KPI & Control Guidance` Modal + Universal Hover Tooltips:** Every metric, slicer, store, trolley loop, and POLCA loop has a clear plain-English hover box, and clicking **`KPI & Control Guide`** opens structured cards with **What it is**, **Formula**, **When to use**, **When NOT to use (common traps)**, and authoritative citations (*Rother & Shook — Learning to See*, *Hopp & Spearman — Factory Physics*, *Suri — Quick Response Manufacturing / POLCA*, *Goldratt — Theory of Constraints*, *Little's Law*, *Reinertsen — Principles of Product Development Flow*).

## 4. Non-Negotiable UI, Layout & Slicer Rules (Zero Regression)
- **Full `100%` Width Canvas:** Never reserve empty screen width for a closed Inspector panel (`selectedItem === null`). On mobile/narrow viewports (`< 768px`), render the Inspector as a bottom sheet (`fixed inset-x-0 bottom-0 z-40 max-h-[75vh]`).
- **Smart Default Zoom & Persistence:** Default initial zoom is `65%` on narrow screens (`< 768px`) and `90%` on desktop (`>= 768px`), scrolled to the start. Zoom buttons step smoothly across `25%–150%` (`10%` increments). Switching `Current State` ↔ `Future State` ↔ `Split Diff` MUST preserve the user's current zoom and scroll position.
- **Unclipped Viewport Dropdowns:** All dropdown menus (`File: Open / Save ▾`, `Clear / Reset ▾`, `Templates ▾`) MUST use fixed viewport positioning so scrollable headers never clip them, and close cleanly on outside tap or `Escape`.
- **Slicers & Mobile Touch Targets:** Every slicer pill, filter button, and drawer toggle MUST have `>= 36px` touch height on coarse pointers, visible keyboard focus rings, `aria-pressed` states, and plain-English hover tooltips.
- **Sticky Modal Header & Mobile "← Back to Map" Footer (all modals — `KPI & Control Guide`, `Architecture & Guide`, dialogs):** Every modal MUST use the shared `src/components/ui/Modal.tsx` shell, where the dialog itself is the scroll container. Its header (title + a prominent **`← Back to Map` / `✕`** close button with a `>= 40px` touch target) MUST be **`sticky top-0 z-20 bg-white/95 backdrop-blur border-b`** so it NEVER scrolls off screen on mobile or desktop. On mobile (`sm:hidden`) a **`sticky bottom-0 z-20 bg-white/95 backdrop-blur border-t`** footer MUST hold a high-contrast full-width **`← Back to Map`** button so users can exit from anywhere in a long guide without scrolling back up. `Escape` and backdrop tap also close.
- **Canvas Dominance (`85%+`):** Keep secondary analytics (`Executive Macro Delta & Benefit Summary`, `Store & Supermarket Sizing Table`, `Shared Multi-Route Cell Load`, `Cross-Functional Swimlanes`) collapsed by default in the bottom bar.

## 5. Mandatory Verification Gate Before Every Push
Before committing and pushing any branch, you MUST run and pass all 4 gates:
1. `tsc --noEmit`
2. `npm test` (including multi-step `.vsm.json` single-box roll-up ingestion, CONWIP trolley ripple math, store starvation conflict detection, `.macro-vsm.json` round-trip persistence, and edge-case `NaN` sweeps)
3. `npm run check:structure` (`<= 250 lines` + pure `src/engine/`)
4. `npm run build:offline` + headless Playwright smoke test on `dist-offline/index.html` (`file://`) at both `390×844` (mobile) and `1440×900` (desktop) confirming zero console errors, zero clipped menus, zero header overflow, and that both guide modals keep their sticky header/close button on screen after scrolling to the bottom (plus the sticky mobile `← Back to Map` footer at `390×844`).
