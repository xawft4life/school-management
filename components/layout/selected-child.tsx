'use client';

import { createContext, useContext, useEffect, useState } from 'react';

interface SelectedChildValue {
  childId: string | null;
  setChildId: (id: string | null) => void;
}

const SelectedChildContext = createContext<SelectedChildValue>({ childId: null, setChildId: () => {} });

export function SelectedChildProvider({ children }: { children: React.ReactNode }) {
  const [childId, setChildId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = window.sessionStorage.getItem('sms.selectedChildId');
    if (stored) setChildId(stored);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (childId) window.sessionStorage.setItem('sms.selectedChildId', childId);
    else window.sessionStorage.removeItem('sms.selectedChildId');
  }, [childId]);

  return <SelectedChildContext.Provider value={{ childId, setChildId }}>{children}</SelectedChildContext.Provider>;
}

export function useSelectedChild() {
  return useContext(SelectedChildContext);
}
