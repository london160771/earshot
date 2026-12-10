export const SOUND_IDENTITY_COUNT = 16;
export const MAX_WATCHLIST = SOUND_IDENTITY_COUNT;

export function assignSoundId(usedIds) {
  const used = new Set(usedIds);
  for (let id = 0; id < SOUND_IDENTITY_COUNT; id += 1) if (!used.has(id)) return id;
  return null;
}
