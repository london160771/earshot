import { THEME_STORAGE_KEY } from '../config.js';
import { THEMES, normalizeTheme, resolveTheme } from '../core/theme.js';
import { readLocal, writeLocal } from '../storage/localStore.js';

const LIGHT_QUERY = '(prefers-color-scheme: light)';
const listeners = new Set();
let preference = null;

function systemQuery() {
  return typeof window.matchMedia === 'function' ? window.matchMedia(LIGHT_QUERY) : null;
}

export function getThemePreference() {
  if (preference === null) preference = normalizeTheme(readLocal(THEME_STORAGE_KEY, THEMES.SYSTEM));
  return preference;
}

export function applyTheme() {
  const prefersLight = systemQuery()?.matches ?? false;
  document.documentElement.dataset.theme = resolveTheme(getThemePreference(), prefersLight);
}

export function setThemePreference(value) {
  preference = normalizeTheme(value);
  writeLocal(THEME_STORAGE_KEY, preference);
  applyTheme();
  listeners.forEach((listener) => listener());
}

export function subscribeTheme(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function startThemeSync() {
  applyTheme();
  systemQuery()?.addEventListener('change', applyTheme);
}
