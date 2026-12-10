import { SHARE } from './config.js';

const RANGE_TITLE = Object.freeze({ day: 'Past day', week: 'Past week', month: 'Past month' });

export function wrapText(text, maxChars, maxLines) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1]}…`;
  return kept;
}

export function chartPath(points) {
  const closes = points.map((p) => p.c);
  const low = Math.min(...closes);
  const span = Math.max(...closes) - low;
  const last = Math.max(closes.length - 1, 1);
  return closes.map((c, i) => ({ x: i / last, y: span > 0 ? (c - low) / span : 0.5 }));
}

export function shareFileName(name, range, extension) {
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `earshot-${slug || 'token'}-${range}.${extension}`;
}

export function buildCoverCard({ name, range, summary, points }) {
  return {
    title: name,
    subtitle: RANGE_TITLE[range],
    lines: wrapText(summary, SHARE.summaryLineChars, SHARE.summaryMaxLines),
    path: chartPath(points),
    brand: SHARE.brand,
    attribution: SHARE.attribution,
  };
}
