import { describe, expect, it } from 'vitest';
import { safeImageUrl } from '../src/core/tokenImage.js';

describe('token image URLs', () => {
  it('keeps https CoinGecko images only', () => {
    const jup = 'https://coin-images.coingecko.com/coins/images/34188/large/jup.png?1704266489';
    expect(safeImageUrl(jup)).toBe(jup);
    expect(safeImageUrl('http://coin-images.coingecko.com/x.png')).toBeNull();
    expect(safeImageUrl('https://ipfs.io/ipfs/abc')).toBeNull();
    expect(safeImageUrl('https://coin-images.coingecko.com.evil.example/x.png')).toBeNull();
    expect(safeImageUrl('https://assets.coingecko.com/coins/images/missing_large.png')).toBeNull();
    expect(safeImageUrl('javascript:alert(1)')).toBeNull();
    expect(safeImageUrl(null)).toBeNull();
  });
});
