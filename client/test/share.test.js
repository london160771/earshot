import { describe, expect, it } from 'vitest';
import { buildCoverCard, chartPath, shareFileName, wrapText } from '../src/core/share/coverCard.js';
import { renderMelody } from '../src/core/share/renderMelody.js';
import { encodeWav } from '../src/core/share/wav.js';
import { sonify } from '../src/core/sonify/sonify.js';
import week from './fixtures/ohlcv-week.json';

const RATE = 8000;
const ascii = (bytes, start, length) => String.fromCharCode(...bytes.slice(start, start + length));

describe('F11 share the sound', () => {
  it('renders the same melody to the same samples every time', () => {
    const melody = sonify(week.points);
    const a = renderMelody(melody, RATE);
    const b = renderMelody(melody, RATE);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(Math.floor((melody.totalMs / 1000) * RATE));
    expect(Math.max(...a.map(Math.abs))).toBeGreaterThan(0.1);
    expect(a.every((x) => x >= -1 && x <= 1)).toBe(true);
  });

  it('encodes a valid 16-bit mono WAV', () => {
    const bytes = encodeWav(new Float32Array([0, 1, -1, 0.5]), RATE);
    const view = new DataView(bytes.buffer);
    expect(ascii(bytes, 0, 4)).toBe('RIFF');
    expect(ascii(bytes, 8, 4)).toBe('WAVE');
    expect(ascii(bytes, 36, 4)).toBe('data');
    expect(view.getUint32(24, true)).toBe(RATE);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(40, true)).toBe(8);
    expect(bytes.length).toBe(44 + 8);
    expect(view.getInt16(46, true)).toBe(32767);
    expect(view.getInt16(48, true)).toBe(-32767);
  });

  it('builds a cover card from the real chart and keeps the attribution', () => {
    const card = buildCoverCard({
      name: 'JUP',
      range: 'week',
      summary: 'Up 12.4% this week. Highest on Friday. Lowest on Tuesday.',
      points: week.points,
    });
    expect(card.title).toBe('JUP');
    expect(card.subtitle).toBe('Past week');
    expect(card.attribution).toBe('Data by CoinGecko API');
    expect(card.path).toHaveLength(week.points.length);
    expect(Math.min(...card.path.map((p) => p.y))).toBe(0);
    expect(Math.max(...card.path.map((p) => p.y))).toBe(1);
  });

  it('draws a flat chart in the middle', () => {
    const flat = [1, 2, 3].map((t) => ({ t, o: 1, h: 1, l: 1, c: 1 }));
    expect(chartPath(flat).map((p) => p.y)).toEqual([0.5, 0.5, 0.5]);
  });

  it('wraps long summaries and marks the cut', () => {
    const lines = wrapText('word '.repeat(60), 20, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
    expect(lines.every((l) => l.length <= 21)).toBe(true);
  });

  it('makes safe file names', () => {
    expect(shareFileName('$WIF / dogwifhat', 'day', 'wav')).toBe('earshot-wif-dogwifhat-day.wav');
    expect(shareFileName('???', 'week', 'png')).toBe('earshot-token-week.png');
  });
});
