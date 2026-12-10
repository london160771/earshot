import { EarshotError } from '../errors.js';

function fail() {
  return Promise.reject(new EarshotError('storage_unavailable'));
}

const section = {
  create: fail,
  consume: fail,
  find: fail,
  remove: fail,
  touch: fail,
  get: fail,
  put: fail,
  list: fail,
  add: fail,
  updateStatus: fail,
  record: fail,
  recent: fail,
  between: fail,
};

export function createUnavailableStore() {
  return {
    init: fail,
    ping: fail,
    challenges: section,
    sessions: section,
    users: section,
    profiles: section,
    watchlists: section,
    orders: section,
    briefs: section,
    swaps: section,
  };
}
