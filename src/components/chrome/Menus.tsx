import { Dropdown, MenuItem, MenuSep } from '../ui/Dropdown';
import { useMacro } from '../../state/MacroContext';
import { importStreams } from '../../state/streamActions';
import { downloadSampleStream, openProject, saveProject, saveProjectAs } from '../../state/fileActions';
import { applyClear, CLEAR_OPS } from '../../engine/clearOps';
import { blankState, flagshipProject } from '../../engine/flagship';
import { addCell, addNode, freeRow } from '../../engine/ops';
import { uid } from '../../engine/math';

export function FileMenu({ onConflict }: { onConflict: () => void }) {
  const store = useMacro();
  return (
    <Dropdown label="File: Open / Save" tip="Open or save a .macro-vsm.json enterprise map (shared-folder safe)." testId="menu-file" width={300}>
      {(close) => (
        <>
          <MenuItem label="Open .macro-vsm.json…" kbd="Ctrl+O" hint="Load a saved enterprise map." onClick={() => (close(), openProject(store))} />
          <MenuItem
            label="Save"
            kbd="Ctrl+S"
            hint={store.fileName ? `Overwrite ${store.fileName} (checks for colleagues' edits first).` : 'Choose where to save the first time.'}
            onClick={async () => {
              close();
              if ((await saveProject(store)) === 'conflict') onConflict();
            }}
          />
          <MenuItem label="Save As…" hint="Save to a new .macro-vsm.json file (downloads where the browser cannot write files)." onClick={() => (close(), saveProjectAs(store))} />
          <MenuSep />
          <MenuItem label="Import Lean-VSM .vsm.json stream(s)…" hint="Each file rolls up into ONE macro box in both states." onClick={() => (close(), importStreams(store))} />
          <MenuItem label="Print wall chart" hint="Browser print dialog of the current map." onClick={() => (close(), window.print())} />
        </>
      )}
    </Dropdown>
  );
}

export function AddMenu() {
  const store = useMacro();
  const { editKey, commit, select } = store;
  return (
    <Dropdown label="+ Add" tip="Import a stream, add a macro box or a shared cell." testId="menu-add" width={300}>
      {(close) => (
        <>
          <MenuItem label="Import Lean-VSM .vsm.json stream(s)…" hint="Multi-select allowed — 20+ step streams collapse into one box each." onClick={() => (close(), importStreams(store))} />
          <MenuItem
            label="New macro box (manual)"
            hint={`Hand-built stream in the ${editKey} state.`}
            onClick={() => {
              close();
              const id = uid('stream');
              commit(editKey, (s) =>
                addNode(s, { id, title: 'New Macro Stream', tier: 'feeder', role: 'Hand-built macro stream', owner: 'Operations', col: 0, row: freeRow(s, 0), annualDemand: 500, totalLeadDays: 5, execLeadDays: 5, vaHours: 2, rtyPct: 98, bottleneckName: 'Bottleneck step', bottleneckUtilPct: 80, feedsInto: [], routings: [], notes: '' }),
              );
              select({ kind: 'node', id, state: editKey });
            }}
          />
          <MenuItem
            label="New shared cell / monument"
            hint="A resource several streams route through (POLCA-able)."
            onClick={() => {
              close();
              const id = uid('cell');
              commit(editKey, (s) => addCell(s, 'New Shared Cell', id).state);
              select({ kind: 'cell', id, state: editKey });
            }}
          />
          <MenuSep />
          <MenuItem label="Map settings (working days, hours/day)…" onClick={() => (close(), select({ kind: 'settings', id: 'settings', state: editKey }))} />
        </>
      )}
    </Dropdown>
  );
}

export function TemplatesMenu() {
  const { replaceProject, notify } = useMacro();
  return (
    <Dropdown label="Templates" tip="Load the flagship training model, a blank map, or a sample Lean-VSM stream to import." testId="menu-templates" width={310}>
      {(close) => (
        <>
          <MenuItem label="Flagship Training Model" hint="6,000/yr child parts → 1/yr bespoke systems, Current vs Future." onClick={() => (close(), replaceProject(flagshipProject()), notify('Flagship training model loaded.', 'good'))} />
          <MenuItem
            label="Blank enterprise map"
            hint="Start from nothing and import your Lean-VSM streams."
            onClick={() => (close(), replaceProject({ version: 1, kind: 'macro-vsm', current: blankState('Enterprise Map — Current State'), future: blankState('Enterprise Map — Future State') }))}
          />
          <MenuSep />
          <MenuItem label="Download sample 20-step .vsm.json" hint="A real Lean-VSM export to practise the single-box roll-up import." onClick={() => (close(), downloadSampleStream())} />
        </>
      )}
    </Dropdown>
  );
}

export function ClearMenu() {
  const { commitProject, select, notify } = useMacro();
  return (
    <Dropdown label="Clear / Reset" tip="Four clear / reset options — every one can be undone." testId="menu-clear" width={320}>
      {(close) => (
        <>
          {CLEAR_OPS.map((c) => (
            <MenuItem
              key={c.op}
              label={c.label}
              hint={c.hint}
              danger={c.danger}
              onClick={() => {
                close();
                commitProject((p) => applyClear(p, c.op));
                select(null);
                notify(`${c.label} — press Undo to revert.`, 'info');
              }}
            />
          ))}
        </>
      )}
    </Dropdown>
  );
}
