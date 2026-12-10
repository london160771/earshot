import { midiToHz } from '../core/sonify/sonify.js';
import { soundIdentity } from '../core/sound/identities.js';

const SILENT = 0.0001;
const ATTACK_S = 0.01;
const IDENTITY_S = 0.25;
const CHIME_GAP_S = 0.12;
const CHIME_S = 0.35;
const THUD_S = 0.5;
const CHIME_INTERVALS = Object.freeze([7, 12]);
const THUD_MIDI = 36;
const LEVEL = Object.freeze({ identity: 0.25, chime: 0.3, thud: 0.6 });

function blip(context, { wave, hz, start, duration, level, slideToHz }) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(hz, start);
  if (slideToHz) osc.frequency.exponentialRampToValueAtTime(slideToHz, start + duration);
  gain.gain.setValueAtTime(SILENT, start);
  gain.gain.linearRampToValueAtTime(level, start + ATTACK_S);
  gain.gain.exponentialRampToValueAtTime(SILENT, start + duration);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playIdentity(context, soundId, start = context.currentTime) {
  const { wave, midi } = soundIdentity(soundId);
  blip(context, { wave, hz: midiToHz(midi), start, duration: IDENTITY_S, level: LEVEL.identity });
  return midi;
}

export function playAlert(context, soundId, direction) {
  const start = context.currentTime;
  const midi = playIdentity(context, soundId, start);
  const after = start + IDENTITY_S + CHIME_GAP_S;
  if (direction === 'up') {
    CHIME_INTERVALS.forEach((interval, i) =>
      blip(context, {
        wave: 'sine',
        hz: midiToHz(midi + interval),
        start: after + i * CHIME_GAP_S,
        duration: CHIME_S,
        level: LEVEL.chime,
      }),
    );
    return;
  }
  blip(context, {
    wave: 'sine',
    hz: midiToHz(THUD_MIDI + 12),
    slideToHz: midiToHz(THUD_MIDI),
    start: after,
    duration: THUD_S,
    level: LEVEL.thud,
  });
}
