import { createContext, useContext } from 'react';

const UiContext = createContext(null);

export function UiProvider({ value, children }) {
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi must be used inside UiProvider');
  return ctx;
}
