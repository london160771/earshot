import { midiToHz } from '../sonify/sonify.js';
import { soundIdentity } from '../sound/identities.js';

export const RADIO = Object.freeze({
  fullIntensityPct: 10,
  baseGain: 0.04,
  extraGain: 0.08,
  calmLfoHz: 0.15,
  extraLfoHz: 6,
  maxDetuneCents: 60,
  octaveDown: -12,
});

export function intensity(changePct) {
  if (changePct === null || !Number.isFinite(changePct)) return 0;
  return Math.min(1, Math.abs(changePct) / RADIO.fullIntensityPct);
}

export function radioMix(tokens) {
  return tokens.map(({ key, soundId, changePct }) => {
    const level = intensity(changePct);
    const identity = soundIdentity(soundId);
    const sign = changePct > 0 ? 1 : changePct < 0 ? -1 : 0;
    return {
      key,
      wave: identity.wave,
      freqHz: midiToHz(identity.midi + RADIO.octaveDown),
      gain: RADIO.baseGain + level * RADIO.extraGain,
      lfoHz: RADIO.calmLfoHz + level * RADIO.extraLfoHz,
      detuneCents: sign * level * RADIO.maxDetuneCents,
    };
  });
}

export function overallIntensity(tokens) {
  if (tokens.length === 0) return 0;
  return tokens.reduce((sum, t) => sum + intensity(t.changePct), 0) / tokens.length;
}
