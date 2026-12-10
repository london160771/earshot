const WAVES = Object.freeze(['sine', 'triangle', 'square', 'sawtooth']);
const BASE_MIDIS = Object.freeze([60, 64, 67, 72]);

export const SOUND_IDENTITIES = Object.freeze(
  BASE_MIDIS.flatMap((midi) => WAVES.map((wave) => Object.freeze({ wave, midi }))),
);

export function soundIdentity(soundId) {
  return SOUND_IDENTITIES[soundId % SOUND_IDENTITIES.length];
}

export function nextFreeSoundId(usedIds) {
  const used = new Set(usedIds);
  const free = SOUND_IDENTITIES.findIndex((_, id) => !used.has(id));
  return free === -1 ? null : free;
}
