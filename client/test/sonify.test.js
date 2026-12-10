import { describe, expect, it } from 'vitest';
import { SONIFY } from '../src/core/sonify/config.js';
import {
  buildChartSummary,
  buildComparison,
  chartChangePct,
} from '../src/core/sonify/chartSummary.js';
import { midiToHz, noteLengthMs, sonify } from '../src/core/sonify/sonify.js';
import expectedNotes from './fixtures/ohlcv-week.expected-notes.json';
import fixture from './fixtures/ohlcv-week.json';

describe('sonify — fixtures/ohlcv-week.json (PRD §19)', () => {
  it('produces the exact locked note sequence', () => {
    expect(sonify(fixture.points).notes).toEqual(expectedNotes);
  });

  it('is deterministic for the same data', () => {
    expect(sonify(fixture.points)).toEqual(sonify(structuredClone(fixture.points)));
  });

  it('marks the highest and lowest points with distinct dings', () => {
    const { notes, highIndex, lowIndex } = sonify(fixture.points);
    const noteMs = noteLengthMs(fixture.points.length);
    const high = notes.filter((n) => n.kind === 'ding-high');
    const low = notes.filter((n) => n.kind === 'ding-low');
    expect(high).toEqual([
      {
        kind: 'ding-high',
        startMs: highIndex * noteMs,
        durationMs: SONIFY.dingMs,
        midi: SONIFY.highDingMidi,
      },
    ]);
    expect(low).toEqual([
      {
        kind: 'ding-low',
        startMs: lowIndex * noteMs,
        durationMs: SONIFY.dingMs,
        midi: SONIFY.lowDingMidi,
      },
    ]);
    expect(new Date(fixture.points[highIndex].t * 1000).getUTCDay()).toBe(5);
    expect(new Date(fixture.points[lowIndex].t * 1000).getUTCDay()).toBe(2);
  });

  it('plays in 8 seconds or less', () => {
    expect(sonify(fixture.points).totalMs).toBeLessThanOrEqual(SONIFY.maxTotalMs);
    const long = Array.from({ length: 500 }, (_, i) => ({
      t: i,
      o: 1,
      h: 2,
      l: 0.5,
      c: 1 + (i % 7),
    }));
    expect(sonify(long).totalMs).toBeLessThanOrEqual(SONIFY.maxTotalMs);
  });

  it('makes pitch follow price', () => {
    const rising = [1, 2, 4, 8].map((c, i) => ({ t: i, o: c, h: c, l: c, c }));
    const midis = sonify(rising)
      .notes.filter((n) => n.kind === 'tone')
      .map((n) => n.midi);
    expect(midis).toEqual([...midis].sort((a, b) => a - b));
    expect(midis[0]).toBe(SONIFY.minMidi);
    expect(midis.at(-1)).toBe(SONIFY.maxMidi);
  });

  it('keeps a flat chart on one middle note', () => {
    const flat = [1, 1, 1].map((c, i) => ({ t: i, o: c, h: c, l: c, c }));
    const midis = new Set(
      sonify(flat)
        .notes.filter((n) => n.kind === 'tone')
        .map((n) => n.midi),
    );
    expect(midis.size).toBe(1);
  });

  it('converts MIDI to Hz', () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(81)).toBe(880);
  });
});

describe('chart summary (FR-CHT-002)', () => {
  it('matches the fixture expectation exactly', () => {
    expect(buildChartSummary(fixture.points, 'week', { timeZone: 'UTC' })).toBe(
      'Up 12.4% this week. Highest on Friday. Lowest on Tuesday.',
    );
  });

  it('adds high and low prices when asked', () => {
    expect(
      buildChartSummary(fixture.points, 'week', { timeZone: 'UTC', includePrices: true }),
    ).toBe('Up 12.4% this week. Highest on Friday. Lowest on Tuesday. High $126.25, low $87.12.');
  });

  it('speaks day and month ranges with times and dates', () => {
    const pts = [
      { t: Date.UTC(2026, 11, 4, 9) / 1000, o: 2, h: 2.1, l: 1.5, c: 1.6 },
      { t: Date.UTC(2026, 11, 5, 15) / 1000, o: 1.6, h: 2.5, l: 1.6, c: 1.8 },
    ];
    expect(buildChartSummary(pts, 'day', { timeZone: 'UTC' })).toBe(
      'Down 10% in the last day. Highest at 3 PM. Lowest at 9 AM.',
    );
    expect(buildChartSummary(pts, 'month', { timeZone: 'UTC' })).toBe(
      'Down 10% this month. Highest on December 5. Lowest on December 4.',
    );
  });

  it('says flat for tiny moves', () => {
    const pts = [
      { t: 0, o: 100, h: 101, l: 99, c: 100 },
      { t: 86400, o: 100, h: 101, l: 99, c: 100.01 },
    ];
    expect(buildChartSummary(pts, 'week', { timeZone: 'UTC' })).toMatch(/^Flat this week\./);
  });

  it('compares two tokens', () => {
    expect(chartChangePct(fixture.points)).toBeCloseTo(12.4, 6);
    expect(buildComparison({ name: 'SOL', changePct: -3 }, { name: 'JUP', changePct: 5 })).toBe(
      'JUP did better by 8 percentage points.',
    );
    expect(buildComparison({ name: 'SOL', changePct: 2 }, { name: 'JUP', changePct: 2.01 })).toBe(
      'SOL and JUP moved the same.',
    );
  });
});
