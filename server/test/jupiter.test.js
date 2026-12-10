import { describe, expect, it } from 'vitest';
import { createRequestGate } from '../src/core/requestGate.js';
import { createJupiterProvider } from '../src/providers/jupiter.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';

const config = { baseUrl: 'https://api.jup.ag', apiKey: 'key' };

describe('request gate', () => {
  it('spaces calls and refuses when the wait is too long', async () => {
    const clock = { now: 0 };
    const waits = [];
    const gate = createRequestGate({
      minIntervalMs: 1000,
      maxWaitMs: 2000,
      now: () => clock.now,
      sleep: async (ms) => waits.push(ms),
    });
    await gate(async () => 1);
    await gate(async () => 2);
    await gate(async () => 3);
    expect(waits).toEqual([1000, 2000]);
    await expect(gate(async () => 4)).rejects.toMatchObject({ code: 'provider_busy' });
  });
});

describe('Jupiter provider', () => {
  it('sends the key header and the taker only when given', async () => {
    const { fetchImpl, calls } = createFakeFetch(() => jsonResponse({ requestId: 'r' }));
    const jupiter = createJupiterProvider({ config, fetchImpl, sleep: async () => {} });
    await jupiter.order({ inputMint: 'a', outputMint: 'b', amount: '5', taker: null });
    expect(calls[0].url).toBe('https://api.jup.ag/swap/v2/order?inputMint=a&outputMint=b&amount=5');
    expect(calls[0].init.headers['x-api-key']).toBe('key');
    await jupiter.execute({ signedTransaction: 'tx', requestId: 'r' });
    expect(calls[1].url).toBe('https://api.jup.ag/swap/v2/execute');
    expect(JSON.parse(calls[1].init.body)).toEqual({ signedTransaction: 'tx', requestId: 'r' });
  });

  it('maps 429 to provider_busy and other failures to provider_unavailable', async () => {
    const busy = createJupiterProvider({
      config,
      fetchImpl: async () => jsonResponse({}, 429),
    });
    await expect(busy.execute({})).rejects.toMatchObject({ code: 'provider_busy' });
    const down = createJupiterProvider({
      config,
      fetchImpl: async () => {
        throw new Error('down');
      },
    });
    await expect(down.execute({})).rejects.toMatchObject({ code: 'provider_unavailable' });
    const noKey = createJupiterProvider({ config: { ...config, apiKey: '' } });
    await expect(noKey.execute({})).rejects.toMatchObject({ code: 'provider_unavailable' });
  });
});
