import { SHARE } from '../core/share/config.js';

const COLORS = Object.freeze({
  background: '#0b1020',
  line: '#7dd3fc',
  text: '#f8fafc',
  muted: '#cbd5e1',
});
const MARGIN = 64;
const CHART_TOP = 210;
const CHART_HEIGHT = 200;
const LINE_WIDTH = 6;
const FONT = 'system-ui, sans-serif';
const TEXT_ROWS = Object.freeze({ title: 110, subtitle: 165, summary: 470, summaryStep: 40 });

function drawPath(context, path) {
  const width = SHARE.cardWidth - MARGIN * 2;
  context.strokeStyle = COLORS.line;
  context.lineWidth = LINE_WIDTH;
  context.lineJoin = 'round';
  context.beginPath();
  path.forEach((p, i) => {
    const x = MARGIN + p.x * width;
    const y = CHART_TOP + (1 - p.y) * CHART_HEIGHT;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
}

export function drawCoverCard(card) {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE.cardWidth;
  canvas.height = SHARE.cardHeight;
  const context = canvas.getContext?.('2d');
  if (!context || !canvas.toBlob) return Promise.resolve(null);
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, SHARE.cardWidth, SHARE.cardHeight);
  context.fillStyle = COLORS.text;
  context.font = `bold 64px ${FONT}`;
  context.fillText(card.title, MARGIN, TEXT_ROWS.title);
  context.fillStyle = COLORS.muted;
  context.font = `32px ${FONT}`;
  context.fillText(card.subtitle, MARGIN, TEXT_ROWS.subtitle);
  drawPath(context, card.path);
  context.fillStyle = COLORS.text;
  context.font = `30px ${FONT}`;
  card.lines.forEach((line, i) => {
    context.fillText(line, MARGIN, TEXT_ROWS.summary + i * TEXT_ROWS.summaryStep);
  });
  context.fillStyle = COLORS.muted;
  context.font = `24px ${FONT}`;
  context.fillText(`${card.brand}  ${card.attribution}`, MARGIN, SHARE.cardHeight - MARGIN / 2);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
