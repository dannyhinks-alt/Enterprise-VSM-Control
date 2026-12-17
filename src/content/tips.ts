/** Plain-English hover coaching for every metric, symbol, slicer and control. */

export const TIP = {
  // Macro box
  processBox: 'Macro Process Box — ONE whole value stream (e.g. a 22-step Lean-VSM map) rolled up into one box. Click to inspect its steps.',
  sourceBadge: 'This box was rolled up from a Lean-VSM .vsm.json file. Every underlying micro-step is summarised here; open the Inspector to see them or refresh the file.',
  totalLead: 'Total Lead Time — how long one unit takes to travel through this whole stream, queues included (working days).',
  execLead: 'Decoupled Execution Lead Time — the lead time after the stream\'s own supermarket / pacemaker (or CONWIP loop): what an order actually waits once it is released.',
  va: 'Value-Added Touch Time — hands-on work per unit that the customer would pay for.',
  pce: 'Process Cycle Efficiency — VA touch time ÷ total lead time. World-class flow is often > 25%; most job shops are < 5%.',
  rty: 'Rolled Throughput Yield — chance a unit passes every step right first time (product of every step\'s first-pass yield).',
  bottleneck: 'Peak Bottleneck — the step with the highest load vs takt. Above 85% queues grow fast; above 100% the stream cannot keep up.',
  demand: 'Annual & daily demand — the drumbeat every store, trolley loop and cell is sized against.',
  congestion: 'Cell congestion — extra queue delay added because a shared cell this stream uses is loaded above the 85% knee.',
  // Symbols
  store: 'Store / Supermarket (コ) — a controlled stock point that decouples the downstream stream from the upstream lead time. Green = healthy, red = starving, amber = bloated.',
  starvation: '⚠️ Starvation Risk — stock on hand will run out before the next replenishment arrives (cover < replenishment lead time + safety), or a CONWIP release needs more than is in the store.',
  excess: '⚠️ Excess WIP — the store holds more than 2.5× its recommended maximum. Cash, space and lead time are tied up.',
  conwip: 'Strategic CONWIP Trolley Loop — a fixed number of trolleys circulate; a new job starts only when a trolley comes back empty. WIP is capped, so lead time is locked by Little\'s Law.',
  polca: 'Tactical POLCA Card Loop — a card authorises Cell A to start a job only when paired Cell B has capacity for it. Stops shared cells drowning each other in WIP.',
  cell: 'Shared Multi-Route Cell (monument) — equipment several streams queue for. Load = Σ demand × run time + changeovers. > 85% Caution, > 100% Overload.',
  pushArrow: 'Push link — the upstream stream pushes work to the next stream with no WIP control; its full lead time adds to the downstream wait.',
  pullLink: 'Pull link through a store — the downstream stream withdraws from the store, so it only waits for the store, not for the upstream stream.',
  // Ladder
  ladderCritical: 'Critical-Path Total Lead Time — the longest chain of lead times to this end item if nothing were held in stock (everything made to order from scratch).',
  ladderDecoupled: 'Decoupled Execution Lead Time — what the customer actually waits: lead time from the nearest healthy store to the end item. Starving stores break the decoupling.',
  // Store sizing
  cycleStock: 'Cycle Stock — the replenishment lot that arrives each time the store is topped up.',
  safetyStock: 'Safety / Variability Buffer — protection against demand and supply variation: safety days × demand + z × CV × demand × √LT.',
  reorder: 'Reorder Trigger — when stock falls to this level, signal replenishment (lead-time demand + safety).',
  minMax: 'Recommended Min / Max — min = safety buffer, max = reorder trigger + cycle stock.',
  cover: 'Live Days of Cover — stock on hand ÷ daily consumption. Recalculates live as demand, trolleys or upstream lead time change.',
  replenLead: 'Replenishment Lead Time — how long the upstream stream takes to refill the store. "Auto" follows the upstream stream\'s live execution lead time.',
  // CONWIP / POLCA
  trolleys: 'Trolley Count (WIP Cap) — the number of trolleys in the loop. More trolleys = more WIP = longer lead time (Little\'s Law).',
  unitsPerTrolley: 'Units per Trolley — how many units ride on one trolley / occupy one bay.',
  controlledLead: 'Controlled Execution Lead Time = (trolleys × units per trolley) ÷ daily demand.',
  criticalWip: 'Critical WIP W₀ = bottleneck rate × raw process time. Below it, the loop starves itself and throughput falls short of demand.',
  cards: 'POLCA Card Deck — cards circulating between the paired cells. Too few starve the pair; too many let WIP pile up.',
  recommendedCards: 'Recommended cards (Suri) = (flow time of Cell A + Cell B) × jobs per day travelling A → B.',
  // Chrome
  viewCurrent: 'Show the Current State macro map — how the enterprise flows today.',
  viewFuture: 'Show the Future State macro map — the redesigned flow with supermarkets, CONWIP and POLCA.',
  viewSplit: 'Split Diff — Current above Future, with Δ chips showing what each change buys you.',
  zoomIn: 'Zoom in (10% steps, up to 150%).',
  zoomOut: 'Zoom out (10% steps, down to 25%).',
  undo: 'Undo the last change (Ctrl/⌘+Z).',
  redo: 'Redo (Ctrl/⌘+Shift+Z).',
  guide: 'Architecture & Schematic Guide — a beginner-friendly picture of how Lean-VSM streams roll up into this macro map and what every symbol means.',
  kpiGuide: 'KPI & Control Guide — every metric with what it is, its formula, when to use it, common traps and citations.',
  conflicts: 'Live conflict count — red = starvation / overload, amber = excess WIP / caution. Click a badge on the map to jump to it.',
  drawer: 'Open or close this analytics drawer. Drawers stay collapsed so the map keeps 85%+ of the screen.',
} as const;

export type TipKey = keyof typeof TIP;
