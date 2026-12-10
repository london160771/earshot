import { midiToHz } from '../sonify/sonify.js';
import { NOTE_ENVELOPE, VOICES } from '../sonify/voices.js';
import { SHARE } from './config.js';

const MS_PER_SECOND = 1000;
const TWO_PI = 2 * Math.PI;

function wave(type, phase) {
  if (type === 'sine') return Math.sin(TWO_PI * phase);
  const cycle = phase - Math.floor(phase);
  return 1 - 4 * Math.abs(cycle - 0.5);
}

function envelope(t, length, volume) {
  const { attackS, silent } = NOTE_ENVELOPE;
  if (t < attackS) return silent + ((volume - silent) * t) / attackS;
  const decay = Math.max(length - attackS, attackS);
  return volume * (silent / volume) ** Math.min((t - attackS) / decay, 1);
}

export function renderMelody({ notes, totalMs }, sampleRate = SHARE.sampleRate) {
  const tailS = SHARE.tailMs / MS_PER_SECOND;
  const samples = new Float32Array(Math.ceil((totalMs / MS_PER_SECOND + tailS) * sampleRate));
  for (const note of notes) {
    const voice = VOICES[note.kind];
    const hz = midiToHz(note.midi);
    const lengthS = note.durationMs / MS_PER_SECOND;
    const first = Math.floor((note.startMs / MS_PER_SECOND) * sampleRate);
    const count = Math.min(Math.ceil(lengthS * sampleRate), samples.length - first);
    for (let i = 0; i < count; i += 1) {
      const t = i / sampleRate;
      samples[first + i] += wave(voice.type, hz * t) * envelope(t, lengthS, voice.volume);
    }
  }
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.max(-1, Math.min(1, samples[i]));
  return samples;
}
