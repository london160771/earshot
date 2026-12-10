import { chartChangePct } from '../sonify/chartSummary.js';
import { speakAmount, speakMove, speakUsd, tokenName } from '../summary/speakable.js';
import { formatUnits } from '../trade/units.js';
import { ASK } from './config.js';

const PERIOD_WORDS = Object.freeze({ day: 'today', week: 'this week' });
const DAY_WORDS = Object.freeze({ today: 'today', yesterday: 'yesterday' });

export const ASK_HELP =
  "I can answer: what's my best token today or this week, what's my worst token, " +
  "what's my biggest holding, and what did I swap today or yesterday.";

export function weekCandidates(holdings) {
  return holdings
    .filter((h) => h.valueUsd !== null)
    .sort((a, b) => b.valueUsd - a.valueUsd)
    .slice(0, ASK.maxWeekCharts);
}

export function weekMoves(holdings, charts) {
  return holdings.map((h, i) => ({
    holding: h,
    changePct: charts[i]?.points?.length > 1 ? chartChangePct(charts[i].points) : null,
  }));
}

export function dayMoves(holdings) {
  return holdings.map((h) => ({ holding: h, changePct: h.change24hPct ?? null }));
}

export function answerRanking(moves, which, period) {
  const known = moves.filter((m) => m.changePct !== null && Number.isFinite(m.changePct));
  if (known.length === 0)
    return `I have no price changes for your tokens ${PERIOD_WORDS[period]}. Price unavailable.`;
  const pick = known.reduce((a, b) =>
    which === 'best' ? (b.changePct > a.changePct ? b : a) : b.changePct < a.changePct ? b : a,
  );
  const skipped = moves.length - known.length;
  const note = skipped > 0 ? ` ${skipped} of your tokens had no price data.` : '';
  return `Your ${which} token ${PERIOD_WORDS[period]} is ${tokenName(pick.holding)}, ${speakMove(pick.changePct)}.${note}`;
}

export function answerLargest(holdings) {
  const priced = holdings.filter((h) => h.valueUsd !== null);
  if (priced.length === 0) return 'None of your tokens has a price right now. Price unavailable.';
  const top = priced.reduce((a, b) => (b.valueUsd > a.valueUsd ? b : a));
  return `Your biggest holding is ${speakAmount(top.uiAmount)} ${tokenName(top)}, worth about ${speakUsd(top.valueUsd)}.`;
}

function swapSentence(swap) {
  const amount = (value, decimals) =>
    Number.isInteger(decimals) && /^\d+$/.test(value ?? '')
      ? speakAmount(formatUnits(BigInt(value), decimals))
      : 'some';
  const symbol = (mint, s) => tokenName({ mint, symbol: s });
  return `${amount(swap.amountIn, swap.decimalsIn)} ${symbol(swap.mintIn, swap.symbolIn)} for ${amount(swap.amountOut, swap.decimalsOut)} ${symbol(swap.mintOut, swap.symbolOut)}`;
}

export function answerSwaps(swaps, day) {
  const when = DAY_WORDS[day];
  if (swaps.length === 0)
    return `You made no swaps through Earshot ${when}. I only know swaps made in Earshot.`;
  const shown = swaps.slice(0, ASK.maxSwapsSpoken).map(swapSentence);
  const more = swaps.length > shown.length ? ` And ${swaps.length - shown.length} more.` : '';
  const count = swaps.length === 1 ? 'one swap' : `${swaps.length} swaps`;
  return `${when[0].toUpperCase()}${when.slice(1)} you made ${count} through Earshot: ${shown.join('; ')}.${more}`;
}

export function dayRange(day, now) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (day === 'yesterday') start.setDate(start.getDate() - 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}
