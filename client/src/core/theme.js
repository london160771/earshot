export const THEMES = Object.freeze({ SYSTEM: 'system', LIGHT: 'light', DARK: 'dark' });

const KNOWN = new Set(Object.values(THEMES));

export function normalizeTheme(value) {
  return KNOWN.has(value) ? value : THEMES.SYSTEM;
}

export function resolveTheme(preference, systemPrefersLight) {
  const theme = normalizeTheme(preference);
  if (theme !== THEMES.SYSTEM) return theme;
  return systemPrefersLight ? THEMES.LIGHT : THEMES.DARK;
}
