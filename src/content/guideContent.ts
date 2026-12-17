/** Beginner-friendly copy for the Architecture & Schematic Guide. */

export interface Hotspot {
  id: string;
  title: string;
  body: string;
}

export const HOTSPOTS: Hotspot[] = [
  { id: 'files', title: '1 · Detailed Lean-VSM streams', body: 'Each team maps its own value stream step-by-step in Lean-VSM and exports a .vsm.json file. A single file can hold 20+ process steps, queues and yields — far too much detail for a factory-wide view.' },
  { id: 'rollup', title: '2 · Single-box roll-up', body: 'Importing a file does NOT explode its steps onto this map. The whole stream is condensed into ONE Macro Process Box + ONE Data Box: total lead time, execution lead time, VA time, PCE, RTY, peak bottleneck and demand. Click the box to see the underlying steps, and press Re-Import / Refresh after the team updates their map.' },
  { id: 'tiers', title: '3 · Tiers & feeder streams', body: 'Boxes are arranged left → right by product structure: high-volume child parts (6,000/yr, under a day) feed sub-components (hours to 2 weeks), sub-assemblies (20 days) and major modules (40 days). Feeder streams converge into end items — 1,000/yr runner assemblies and 1/yr bespoke systems taking 6–12 months.' },
  { id: 'store', title: '4 · Stores & supermarkets (コ)', body: 'A store on a link holds a little stock so the downstream stream does not wait for the whole upstream lead time. It is sized live (cycle stock, safety buffer, min / max / reorder trigger) and turns red if it will starve or amber if it is bloated.' },
  { id: 'conwip', title: '5 · Strategic CONWIP trolleys', body: 'A dashed cyan loop around a runner line or project bay means a fixed number of trolleys circulate. Work starts only when a trolley returns, so WIP is capped and lead time is locked by Little\'s Law: lead time = trolleys × units ÷ daily demand.' },
  { id: 'polca', title: '6 · Tactical POLCA cards', body: 'Shared cells (monuments) sit in the band under the map. Pink dashed arcs are POLCA card loops: a cell may only start a job for its partner when a card says the partner has room. This stops shared cells flooding each other.' },
  { id: 'ladder', title: '7 · The sawtooth ladder', body: 'At the bottom, every end item gets a timeline. Grey = critical-path total (everything made from scratch). Green = decoupled execution, which restarts after the last healthy supermarket. The gap between them is the lead time your stores are buying you.' },
];

export interface LegendItem {
  symbol: string;
  name: string;
  meaning: string;
  action: string;
  tone: 'slate' | 'violet' | 'cyan' | 'pink' | 'red' | 'amber' | 'green';
}

export const LEGEND: LegendItem[] = [
  { symbol: '▭', name: 'Macro Process + Data Box', meaning: 'One whole value stream (could be 20+ steps) rolled up.', action: 'Click it to inspect, edit links, add a CONWIP loop or refresh the .vsm.json.', tone: 'slate' },
  { symbol: '- - ▸', name: 'Striped push arrow', meaning: 'Upstream pushes work with no control — its full lead time adds to the downstream wait.', action: 'Consider a supermarket (コ) or FIFO lane on this link.', tone: 'slate' },
  { symbol: 'コ', name: 'Supermarket / store', meaning: 'Controlled stock decoupling two streams. Caption shows live days of cover.', action: 'Click to see sizing; keep it green.', tone: 'violet' },
  { symbol: '⚠️ Starvation Risk', name: 'Red store badge', meaning: 'Cover is below replenishment lead time + safety, or a trolley release needs more than is there.', action: 'Raise stock, shorten upstream lead time, or reduce trolleys.', tone: 'red' },
  { symbol: '⚠️ Excess WIP', name: 'Amber store badge', meaning: 'Cover is more than 2.5× the recommended maximum.', action: 'Cut the stock target — free cash and floor space.', tone: 'amber' },
  { symbol: '🛒 CONWIP', name: 'Dashed cyan loop', meaning: 'Trolley-capped WIP; execution lead time locked by Little\'s Law (🔒 on the data box).', action: 'Add or remove trolleys and watch lead time and store checks ripple.', tone: 'cyan' },
  { symbol: 'POLCA ▭', name: 'Pink dashed arc', meaning: 'Card loop between two shared cells.', action: 'Match the deck to the recommended card count.', tone: 'pink' },
  { symbol: '85% / 100%', name: 'Cell load bar', meaning: 'Amber above 85% (Caution), red above 100% (Overload). Congestion delay is added to every routed stream.', action: 'SMED, add a shift, or re-route a runner to a dedicated cell.', tone: 'amber' },
  { symbol: '+n d queue', name: 'Red chip on a box', meaning: 'Extra delay this stream suffers from overloaded shared cells.', action: 'Relieve the cell it routes through.', tone: 'red' },
  { symbol: '▬ / ▬', name: 'Sawtooth ladder lines', meaning: 'Grey critical path vs green decoupled execution for each end item.', action: 'Decouple the tier that adds the most grey.', tone: 'green' },
];

export const COACHING: { title: string; body: string }[] = [
  { title: 'Read the Current State', body: 'Start in Current State. Open the Conflicts menu: red items (starvation, overload) first. Notice how the 5-axis monument overload adds queue days to four streams at once.' },
  { title: 'Follow the ladder', body: 'Scroll to the sawtooth ladder. In the current state grey and green lines are identical — nothing is decoupled, so the bespoke system waits on every tier (~12 months).' },
  { title: 'Switch to Future State', body: 'Supermarkets (コ) now decouple child parts, sub-components and modules. The green decoupled line restarts after each healthy store, so customers wait far less than the critical path.' },
  { title: 'Play with a CONWIP loop', body: 'Click the Runner Line CONWIP badge and add trolleys. Lead time grows by Little\'s Law — and at 8 trolleys the child-parts supermarket can no longer fill them: ⚠️ Starvation Risk.' },
  { title: 'Tune a POLCA loop', body: 'In the cell band, click a POLCA arc. Compare the deck with the recommended card count and watch the load colours as you add a shift to a cell.' },
  { title: 'Import your own stream', body: 'Use + Add ▾ → Import Lean-VSM .vsm.json (Templates ▾ offers a 20-step sample). It lands as ONE box; tick "Feeds into" links, add stores, and the whole map recalculates.' },
  { title: 'Compare with Split Diff', body: 'Split Diff stacks Current above Future with green / red Δ chips on every box. Open the Executive Macro Delta drawer for the benefit summary.' },
  { title: 'Save to a shared folder', body: 'File ▾ → Save writes a .macro-vsm.json. If a colleague changed the file since you opened it you will be asked "Overwrite or Save Copy As?" — nothing is silently lost.' },
];
