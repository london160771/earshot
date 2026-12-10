import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { NAV_ROUTES } from '../src/routing/routes.js';

const CONTROLS = 'button, a[href], input, select, textarea, [role="button"]';
const SECRET_WORDS = /seed|mnemonic|private key|recovery phrase|secret/i;

function renderAt(path) {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

function accessibleName(element) {
  const labelledBy = element.getAttribute('aria-labelledby');
  const labelText = labelledBy
    ? labelledBy
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ')
    : '';
  const labels = [...(element.labels ?? [])].map((l) => l.textContent).join(' ');
  return [element.getAttribute('aria-label'), labelText, labels, element.textContent]
    .filter(Boolean)
    .join(' ')
    .trim();
}

describe.each([...NAV_ROUTES.map((r) => r.path), '/try'])('screen %s', (path) => {
  it('INV-7: every control is named and keyboard reachable', () => {
    renderAt(path);
    const controls = [...document.querySelectorAll(CONTROLS)];
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      expect(accessibleName(control), control.outerHTML).not.toBe('');
      expect(
        Number(control.getAttribute('tabindex') ?? 0),
        control.outerHTML,
      ).toBeGreaterThanOrEqual(0);
    }
  });

  it('INV-8: never asks for a password, key or seed phrase', () => {
    renderAt(path);
    expect(document.querySelector('input[type="password"]')).toBeNull();
    for (const field of document.querySelectorAll('input, textarea')) {
      expect(accessibleName(field)).not.toMatch(SECRET_WORDS);
    }
  });
});
