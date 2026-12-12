import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { parseCommand } from '../src/core/parser/parseCommand.js';
import { SHORTCUTS, spokenKey } from '../src/core/shortcuts.js';
import { VOICE_EXAMPLE_GROUPS } from '../src/core/voiceExamples.js';

const EXAMPLES = VOICE_EXAMPLE_GROUPS.flatMap((g) => g.examples.map((e) => [e.say, e.intent]));

function renderDocs() {
  window.history.replaceState(null, '', '/docs');
  return render(<App />);
}

describe('docs page', () => {
  it.each(EXAMPLES)('voice example "%s" parses to %s', (say, intent) => {
    const result = parseCommand(say);
    expect(result.status).toBe('ok');
    expect(result.intent).toBe(intent);
  });

  it('is linked from the main menu', () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe('/docs');
  });

  it('has both guides as level 2 headings reachable from the guide links', () => {
    renderDocs();
    const toc = screen.getByRole('navigation', { name: 'Guides' });
    for (const [name, id] of [
      ['Guide for blind and screen reader users', 'blind-guide'],
      ['Guide for sighted users', 'sighted-guide'],
    ]) {
      expect(within(toc).getByRole('link', { name }).getAttribute('href')).toBe(`#${id}`);
      expect(screen.getByRole('heading', { level: 2, name }).id).toBe(id);
    }
  });

  it('lists every shortcut and every voice example in the blind guide', () => {
    renderDocs();
    const guide = screen.getByRole('region', { name: 'Guide for blind and screen reader users' });
    for (const s of SHORTCUTS)
      expect(within(guide).getAllByText(spokenKey(s.key)).length).toBeGreaterThan(0);
    for (const [say] of EXAMPLES) expect(within(guide).getByText(`“${say}”`)).toBeTruthy();
  });

  it('explains stocks and real-world assets honestly in both guides (F14)', () => {
    renderDocs();
    expect(
      screen.getByRole('heading', { name: 'Stocks and real-world assets', level: 3 }),
    ).toBeTruthy();
    expect(screen.getAllByText(/not the stock exchange price/).length).toBe(2);
  });

  it('states plainly that it is not yet tested with blind users', () => {
    renderDocs();
    expect(screen.getByText(/Not yet tested with blind users\./)).toBeTruthy();
  });
});
