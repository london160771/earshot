import { midiToHz } from '../core/sonify/sonify.js';

const MS_PER_SECOND = 1000;
const ATTACK_S = 0.01;
const SILENT = 0.0001;
const STOP_PADDING_S = 0.05;
const LEAD_IN_S = 0.05;
const VOICES = Object.freeze({
  tone: { type: 'sine', volume: 0.25 },
  'ding-high': { type: 'triangle', volume: 0.35 },
  'ding-low': { type: 'triangle', volume: 0.45 },
});

export function playMelody(context, { notes, totalMs }, { volume = 1 } = {}) {
  const startAt = context.currentTime + LEAD_IN_S;
  const oscillators = notes.map((note) => {
    const voice = VOICES[note.kind];
    const t0 = startAt + note.startMs / MS_PER_SECOND;
    const t1 = t0 + note.durationMs / MS_PER_SECOND;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = voice.type;
    osc.frequency.setValueAtTime(midiToHz(note.midi), t0);
    gain.gain.setValueAtTime(SILENT, t0);
    gain.gain.linearRampToValueAtTime(voice.volume * volume, t0 + ATTACK_S);
    gain.gain.exponentialRampToValueAtTime(SILENT, t1);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(t0);
    osc.stop(t1 + STOP_PADDING_S);
    return osc;
  });

  let finish;
  const done = new Promise((resolve) => {
    finish = resolve;
  });
  const timer = setTimeout(() => finish('ended'), totalMs + LEAD_IN_S * MS_PER_SECOND);

  return {
    done,
    stop() {
      clearTimeout(timer);
      for (const osc of oscillators) {
        try {
          osc.stop();
        } catch {
          continue;
        }
      }
      finish('stopped');
    },
  };
}
