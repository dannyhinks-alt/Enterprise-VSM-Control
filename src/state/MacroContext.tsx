import { createContext, useContext, type ReactNode } from 'react';
import { useMacroStoreImpl, type MacroStore } from './useMacroStore';

const Ctx = createContext<MacroStore | null>(null);

export function MacroProvider({ children }: { children: ReactNode }) {
  const store = useMacroStoreImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useMacro(): MacroStore {
  const s = useContext(Ctx);
  if (!s) throw new Error('useMacro must be used inside <MacroProvider>');
  return s;
}
