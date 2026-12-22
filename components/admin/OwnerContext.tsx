'use client';

import { createContext, useContext } from 'react';
import type { Language, OwnerMe } from '@/types';

export interface OwnerState extends OwnerMe {
  lang: Language;
  /** Re-reads the pharmacy and stock counts after a change. */
  reload: () => void;
}

export const OwnerContext = createContext<OwnerState | null>(null);

export function useOwner(): OwnerState {
  const value = useContext(OwnerContext);
  if (!value) throw new Error('useOwner must be used inside the owner layout');
  return value;
}
