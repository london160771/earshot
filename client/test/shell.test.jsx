import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { NAV_ROUTES } from '../src/routing/routes.js';

const SERIOUS = new Set(['critical', 'serious']);

async function seriousViolations() {
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.filter((v) => SERIOUS.has(v.impact)).map((v) => v.id);
}

function renderAt(path) {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

describe('app shell', () => {
  it.each(NAV_ROUTES.map((r) => [r.path, r.title]))(
    '%s has a heading, attribution and no serious axe issues',
    async (path, title) => {
      renderAt(path);
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
      expect(screen.getByRole('contentinfo').textContent).toContain('Data by CoinGecko API');
      expect(await seriousViolations()).toEqual([]);
    },
  );

  it('shows the real banner outside try-it mode', () => {
    renderAt('/');
    expect(screen.getByText('REAL · SOLANA MAINNET')).toBeTruthy();
  });

  it('shows the try-it banner on /try', () => {
    renderAt('/try');
    expect(screen.getByText('TRY IT · READ-ONLY')).toBeTruthy();
    expect(screen.queryByText('REAL · SOLANA MAINNET')).toBeNull();
  });

  it('puts the skip link first in tab order and it targets main', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(document.activeElement).toBe(skip);
    expect(skip.getAttribute('href')).toBe('#main');
    expect(document.getElementById('main')).toBeTruthy();
  });

  it('opens help with ?, announces the shortcuts, and closes with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.keyboard('?');
    const help = screen.getByRole('region', { name: 'Keyboard shortcuts' });
    expect(within(help).getByText('Hear your wallet')).toBeTruthy();
    expect(document.activeElement).toBe(within(help).getByRole('heading'));
    await act(() => new Promise((r) => setTimeout(r, 80)));
    expect(screen.getByTestId('live-polite').textContent).toContain('Shortcuts.');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Keyboard shortcuts' })).toBeNull();
  });

  it('announces honestly when a feature is not built yet', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.keyboard('b');
    await act(() => new Promise((r) => setTimeout(r, 80)));
    expect(screen.getByTestId('live-polite').textContent).toBe(
      'Play the Morning Earful is not built yet.',
    );
  });

  it('navigates by the main menu and moves focus to the new heading', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('link', { name: 'Settings and help' }));
    const heading = screen.getByRole('heading', { level: 1, name: 'Settings and help' });
    expect(document.activeElement).toBe(heading);
    expect(window.location.pathname).toBe('/settings');
    expect(document.title).toBe('Settings and help · Earshot');
  });

  it('saves the speech mode choice in the browser', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    const voice = screen.getByRole('radio', { name: 'Built-in voice mode' });
    expect(screen.getByRole('radio', { name: 'Screen reader mode' }).checked).toBe(true);
    await user.click(voice);
    expect(voice.checked).toBe(true);
    expect(window.localStorage.getItem('earshot.speechMode')).toBe('voice');
  });

  it('every interactive element is reachable by keyboard (no positive tabindex)', () => {
    renderAt('/settings');
    const positive = [...document.querySelectorAll('[tabindex]')].filter((el) => el.tabIndex > 0);
    expect(positive).toEqual([]);
  });
});
