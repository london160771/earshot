import { useSyncExternalStore } from 'react';
import { getThemePreference, setThemePreference, subscribeTheme } from './themeStore.js';

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getThemePreference);
  return [theme, setThemePreference];
}
