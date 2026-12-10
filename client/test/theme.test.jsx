import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { THEMES, normalizeTheme, resolveTheme } from '../src/core/theme.js';
import { setThemePreference } from '../src/theme/themeStore.js';

describe('theme core', () => {
  it('follows the system only when the choice is system', () => {
    expect(resolveTheme(THEMES.SYSTEM, true)).toBe('light');
    expect(resolveTheme(THEMES.SYSTEM, false)).toBe('dark');
    expect(resolveTheme(THEMES.LIGHT, false)).toBe('light');
    expect(resolveTheme(THEMES.DARK, true)).toBe('dark');
  });

  it('treats anything unknown as system', () => {
    expect(normalizeTheme('sepia')).toBe('system');
    expect(normalizeTheme(null)).toBe('system');
  });
});

describe('theme switch', () => {
  afterEach(() => setThemePreference(THEMES.SYSTEM));

  it('switches the page theme from the sidebar and remembers it', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/');
    render(<App />);
    const group = screen.getByRole('group', { name: 'Theme' });
    await user.click(within(group).getByRole('radio', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(JSON.parse(window.localStorage.getItem('earshot.theme'))).toBe('light');
    await user.click(within(group).getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(within(group).getByRole('radio', { name: 'Dark' }).checked).toBe(true);
  });

  it('keeps the sidebar and settings switches in step', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    const [sidebar, settings] = screen.getAllByRole('group', { name: 'Theme' });
    await user.click(within(settings).getByRole('radio', { name: 'Light' }));
    expect(within(sidebar).getByRole('radio', { name: 'Light' }).checked).toBe(true);
  });
});
