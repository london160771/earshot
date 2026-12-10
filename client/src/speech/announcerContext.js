import { createContext, useContext } from 'react';

export const AnnouncerContext = createContext(null);

export function useAnnouncer() {
  const value = useContext(AnnouncerContext);
  if (!value) throw new Error('useAnnouncer must be used inside AnnouncerProvider');
  return value;
}
