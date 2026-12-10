import { EarshotError } from '../errors.js';

export async function fromStorage(promise) {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof EarshotError) throw err;
    throw new EarshotError('storage_unavailable');
  }
}
