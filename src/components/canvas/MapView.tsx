import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { MacroNodeBox } from './MacroNodeBox';
import { LinkLayer } from './LinkLayer';
import { CellBand } from './CellBand';
import { SawtoothLadder } from './SawtoothLadder';
import { mapGeometry } from './layout';

/** Height / width of one state's map, so the canvas can size its zoom wrapper. */
export function useMapSize(key: StateKey) {
  const { project, analysis } = useMacro();
  return mapGeometry(project[key], analysis[key].terminals.length);
}

/** One complete macro map (Current or Future) at 1:1 scale. */
export function MapView({ stateKey, diff }: { stateKey: StateKey; diff: boolean }) {
  const { project, analysis, selection, select } = useMacro();
  const state = project[stateKey];
  const a = analysis[stateKey];
  const geo = mapGeometry(state, a.terminals.length);
  const baseState = project.current;
  const baseA = analysis.current;
  const selCell = selection?.kind === 'cell' && selection.state === stateKey ? selection.id : null;

  return (
    <div className="relative" style={{ width: geo.width, height: geo.height }} data-testid={`map-${stateKey}`}>
      <LinkLayer state={state} a={a} stateKey={stateKey} width={geo.width} height={geo.height} selection={selection} onSelect={select} />
      {state.nodes.map((n) => {
        const bn = diff ? baseState.nodes.find((x) => x.id === n.id) : undefined;
        return (
          <MacroNodeBox
            key={n.id}
            node={n}
            m={a.nodes[n.id]}
            base={bn ? { node: bn, m: baseA.nodes[bn.id] } : undefined}
            selected={selection?.kind === 'node' && selection.id === n.id && selection.state === stateKey}
            highlighted={!!selCell && n.routings.some((r) => r.cellId === selCell)}
            locked={a.nodes[n.id].conwipId !== null}
            workingDays={state.workingDaysPerYear}
            onSelect={() => select({ kind: 'node', id: n.id, state: stateKey })}
          />
        );
      })}
      {state.nodes.length === 0 && (
        <div className="absolute left-12 top-16 max-w-md rounded-xl border border-dashed border-slate-300 bg-white/80 p-5 text-[13px] text-slate-600">
          <b className="text-slate-900">Empty enterprise map.</b> Use <b>+ Add ▾ → Import Lean-VSM .vsm.json</b> to roll each detailed stream into one macro box, or
          <b> Templates ▾ → Flagship Training Model</b> to explore a fully built example.
        </div>
      )}
      <CellBand state={state} a={a} stateKey={stateKey} y={geo.cellsY} width={geo.width} selection={selection} onSelect={select} />
      <SawtoothLadder terminals={a.terminals} y={geo.ladderY} width={geo.width} hoursPerDay={state.hoursPerDay} workingDays={state.workingDaysPerYear} />
    </div>
  );
}
