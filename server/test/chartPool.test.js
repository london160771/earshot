import { describe, expect, it } from 'vitest';
import { chooseChartPool } from '../src/core/chartPool.js';

const NOW = Date.parse('2026-12-10T18:00:00Z');
const pool = (address, createdAt, volume) => ({
  attributes: { address, pool_created_at: createdAt, volume_usd: { h24: String(volume) } },
});
const POOLS = [
  pool('young-big', '2026-12-09T17:56:09Z', 3640581),
  pool('five-days', '2026-12-05T21:51:01Z', 3208757),
  pool('established', '2026-05-01T00:00:06Z', 81965262),
  pool('old-quiet', '2025-01-01T00:00:00Z', 1000),
];

describe('chart pool choice', () => {
  it('skips pools younger than the range and takes the busiest older one', () => {
    expect(chooseChartPool(POOLS, 'week', NOW)).toBe('established');
    expect(chooseChartPool(POOLS, 'month', NOW)).toBe('established');
    expect(chooseChartPool(POOLS.slice(0, 2), 'day', NOW)).toBe('young-big');
  });

  it('falls back to the oldest pool when none covers the range', () => {
    expect(chooseChartPool(POOLS.slice(0, 2), 'week', NOW)).toBe('five-days');
  });

  it('uses the first pool when no dates are known and nothing when there are no pools', () => {
    expect(chooseChartPool([{ attributes: { address: 'a' } }], 'week', NOW)).toBe('a');
    expect(chooseChartPool([], 'week', NOW)).toBeNull();
  });
});
