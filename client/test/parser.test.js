import { describe, expect, it } from 'vitest';
import {
  CONFIDENCE_THRESHOLD,
  lowConfidencePrompt,
  parseCommand,
} from '../src/core/parser/parseCommand.js';
import { normalizeCommand } from '../src/core/parser/normalize.js';
import { parseNumberWords } from '../src/core/parser/numbers.js';
import fixture from './fixtures/parser-cases.json';

describe('parser — fixtures/parser-cases.json (PRD §19)', () => {
  it.each(fixture.cases.map((c) => [c.text, c]))('%j', (text, c) => {
    const result = parseCommand(text, { confidence: c.confidence ?? 1 });
    if (c.expect.status === 'ask') {
      expect(result).toMatchObject(c.expect);
      expect(result.prompt.length).toBeGreaterThan(0);
    } else {
      expect(result).toEqual(c.expect);
    }
  });

  it('uses the PRD confidence threshold of 0.75', () => {
    expect(CONFIDENCE_THRESHOLD).toBe(0.75);
    expect(parseCommand('swap 1 sol to usdc', { confidence: 0.75 }).status).toBe('ok');
    expect(parseCommand('swap 1 sol to usdc', { confidence: 0.74 }).status).toBe('low_confidence');
  });

  it('is deterministic', () => {
    for (const c of fixture.cases) {
      expect(parseCommand(c.text, { confidence: c.confidence ?? 1 })).toEqual(
        parseCommand(c.text, { confidence: c.confidence ?? 1 }),
      );
    }
  });
});

describe('low-confidence prompt (Journey B)', () => {
  it('repeats what it heard and asks again', () => {
    expect(lowConfidencePrompt('swap fifteen SOL to USDC')).toBe(
      "I heard 15 SOL. I'm not sure. Please say the amount again.",
    );
    expect(lowConfidencePrompt('sell my WIF if it hits 3 dollars')).toBe(
      "I heard sell WIF at 3 dollars. I'm not sure. Please say the price again.",
    );
  });
});

describe('numbers and normalisation', () => {
  it.each([
    [['fifteen'], '15'],
    [['one', 'point', 'five'], '1.5'],
    [['point', 'five'], '0.5'],
    [['two', 'hundred', 'and', 'fifty'], '250'],
    [['three', 'thousand'], '3000'],
    [['1.25'], '1.25'],
    [['one', 'point'], null],
  ])('%j → %s', (words, value) => expect(parseNumberWords(words)).toBe(value));

  it('keeps mint addresses exact and cleans speech', () => {
    expect(normalizeCommand('Play DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 week')).toEqual([
      'play',
      'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      'week',
    ]);
    expect(normalizeCommand('Swap $1,500 of USD C!')).toEqual([
      'swap',
      '1500',
      'dollars',
      'of',
      'usdc',
    ]);
  });
});
