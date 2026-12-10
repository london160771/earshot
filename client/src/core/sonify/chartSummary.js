import { speakPrice } from '../summary/speakable.js';

const FLAT_PCT = 0.05;
const MS_PER_SECOND = 1000;
const PERCENT = 100;

const PERIOD = Object.freeze({
  day: 'in the last day',
  week: 'this week',
  month: 'this month',
});

const WHEN_FORMAT = Object.freeze({
  day: { prefix: 'at', options: { hour: 'numeric' } },
  week: { prefix: 'on', options: { weekday: 'long' } },
  month: { prefix: 'on', options: { month: 'long', day: 'numeric' } },
});

function percentText(value) {
  return `${Number(Math.abs(value).toFixed(1))}%`;
}

function when(t, range, timeZone) {
  const { prefix, options } = WHEN_FORMAT[range];
  const text = new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(t * MS_PER_SECOND);
  return `${prefix} ${text}`;
}

export function chartChangePct(points) {
  const first = points[0].o;
  return ((points.at(-1).c - first) / first) * PERCENT;
}

export function buildChartSummary(points, range, { timeZone, includePrices = false } = {}) {
  const change = chartChangePct(points);
  const period = PERIOD[range];
  const move =
    Math.abs(change) < FLAT_PCT
      ? `Flat ${period}.`
      : `${change > 0 ? 'Up' : 'Down'} ${percentText(change)} ${period}.`;
  const high = points.reduce((best, p) => (p.h > best.h ? p : best));
  const low = points.reduce((best, p) => (p.l < best.l ? p : best));
  const sentences = [
    move,
    `Highest ${when(high.t, range, timeZone)}.`,
    `Lowest ${when(low.t, range, timeZone)}.`,
  ];
  if (includePrices) sentences.push(`High ${speakPrice(high.h)}, low ${speakPrice(low.l)}.`);
  return sentences.join(' ');
}

export function buildComparison(a, b) {
  const diff = Math.abs(a.changePct - b.changePct);
  if (diff < FLAT_PCT) return `${a.name} and ${b.name} moved the same.`;
  const better = a.changePct > b.changePct ? a : b;
  return `${better.name} did better by ${Number(diff.toFixed(1))} percentage points.`;
}
