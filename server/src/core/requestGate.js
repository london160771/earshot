import { EarshotError } from '../errors.js';

export function createRequestGate({ minIntervalMs, maxWaitMs, now = Date.now, sleep }) {
  const wait = sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  let nextSlot = 0;

  return async function throughGate(task) {
    const current = now();
    const slot = Math.max(current, nextSlot);
    if (slot - current > maxWaitMs) throw new EarshotError('provider_busy');
    nextSlot = slot + minIntervalMs;
    if (slot > current) await wait(slot - current);
    return task();
  };
}
