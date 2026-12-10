import { A4_HZ, A4_MIDI, SEMITONES, SONIFY } from './config.js';

export function midiToHz(midi) {
  return A4_HZ * 2 ** ((midi - A4_MIDI) / SEMITONES);
}

function snapToScale(midiFloat) {
  const rounded = Math.round(midiFloat);
  for (let offset = 0; offset < SEMITONES; offset += 1) {
    for (const candidate of [rounded - offset, rounded + offset]) {
      if (SONIFY.scale.includes(((candidate % SEMITONES) + SEMITONES) % SEMITONES))
        return candidate;
    }
  }
  return rounded;
}

function indexOfExtreme(values, better) {
  let best = 0;
  for (let i = 1; i < values.length; i += 1) if (better(values[i], values[best])) best = i;
  return best;
}

export function noteLengthMs(count) {
  const even = Math.floor(SONIFY.melodyBudgetMs / count);
  return Math.max(SONIFY.minNoteMs, Math.min(SONIFY.maxNoteMs, even));
}

const MAX_NOTES = Math.floor(SONIFY.melodyBudgetMs / SONIFY.minNoteMs);

export function downsample(points, maxCount = MAX_NOTES) {
  if (points.length <= maxCount) return points;
  const size = Math.ceil(points.length / maxCount);
  const buckets = [];
  for (let i = 0; i < points.length; i += size) {
    const bucket = points.slice(i, i + size);
    buckets.push({
      t: bucket[0].t,
      o: bucket[0].o,
      h: Math.max(...bucket.map((p) => p.h)),
      l: Math.min(...bucket.map((p) => p.l)),
      c: bucket.at(-1).c,
    });
  }
  return buckets;
}

export function sonify(input) {
  const points = downsample(input);
  const logs = points.map((p) => Math.log(p.c));
  const low = Math.min(...logs);
  const span = Math.max(...logs) - low;
  const noteMs = noteLengthMs(points.length);
  const pitchSpan = SONIFY.maxMidi - SONIFY.minMidi;
  const tones = logs.map((value, i) => ({
    kind: 'tone',
    startMs: i * noteMs,
    durationMs: noteMs,
    midi: snapToScale(
      SONIFY.minMidi + (span === 0 ? pitchSpan / 2 : ((value - low) / span) * pitchSpan),
    ),
  }));
  const highIndex = indexOfExtreme(
    points.map((p) => p.h),
    (a, b) => a > b,
  );
  const lowIndex = indexOfExtreme(
    points.map((p) => p.l),
    (a, b) => a < b,
  );
  const dings = [
    {
      kind: 'ding-high',
      startMs: highIndex * noteMs,
      durationMs: SONIFY.dingMs,
      midi: SONIFY.highDingMidi,
    },
    {
      kind: 'ding-low',
      startMs: lowIndex * noteMs,
      durationMs: SONIFY.dingMs,
      midi: SONIFY.lowDingMidi,
    },
  ];
  const notes = [...tones, ...dings].sort(
    (a, b) => a.startMs - b.startMs || (a.kind < b.kind ? -1 : 1),
  );
  const totalMs = Math.max(...notes.map((n) => n.startMs + n.durationMs));
  return { notes, totalMs, highIndex, lowIndex };
}
