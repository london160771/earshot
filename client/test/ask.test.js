import { describe, expect, it } from 'vitest';
import {
  ASK_HELP,
  answerLargest,
  answerRanking,
  answerSwaps,
  dayMoves,
  dayRange,
  weekCandidates,
  weekMoves,
} from '../src/core/ask/answers.js';

const holding = (symbol, valueUsd, change24hPct, uiAmount = '1') => ({
  mint: `${symbol}mint`,
  symbol,
  valueUsd,
  change24hPct,
  uiAmount,
});
const chart = (open, close) => ({
  points: [
    { o: open, c: open },
    { o: close, c: close },
  ],
});

describe('F12 ask your wallet', () => {
  it('names the best and worst token today from 24 h changes', () => {
    const moves = dayMoves([
      holding('SOL', 10, -2),
      holding('JUP', 5, 7.25),
      holding('X', 1, null),
    ]);
    expect(answerRanking(moves, 'best', 'day')).toBe(
      'Your best token today is JUP, up 7.3 percent. 1 of your tokens had no price data.',
    );
    expect(answerRanking(moves, 'worst', 'day')).toMatch(
      /^Your worst token today is SOL, down 2 percent\./,
    );
  });

  it('ranks the week from real chart changes of the biggest priced holdings', () => {
    const holdings = [holding('A', 1, 0), holding('B', 9, 0), holding('C', null, 0)];
    const candidates = weekCandidates(holdings);
    expect(candidates.map((h) => h.symbol)).toEqual(['B', 'A']);
    const moves = weekMoves(candidates, [chart(100, 90), chart(100, 150)]);
    expect(answerRanking(moves, 'best', 'week')).toBe(
      'Your best token this week is A, up 50 percent.',
    );
  });

  it('fails closed when no change is known', () => {
    expect(answerRanking(weekMoves([holding('A', 1, 0)], [null]), 'best', 'week')).toBe(
      'I have no price changes for your tokens this week. Price unavailable.',
    );
  });

  it('names the biggest holding by value', () => {
    expect(answerLargest([holding('SOL', 3.5, 0, '0.02'), holding('BONK', 12, 0, '1500000')])).toBe(
      'Your biggest holding is 1,500,000 BONK, worth about $12.00.',
    );
    expect(answerLargest([holding('X', null, null)])).toMatch(/Price unavailable/);
  });

  it('reads swaps made through Earshot and says when there are none', () => {
    const swap = {
      mintIn: 'So11111111111111111111111111111111111111112',
      symbolIn: 'SOL',
      decimalsIn: 9,
      amountIn: '100000000',
      mintOut: 'usdc',
      symbolOut: 'USDC',
      decimalsOut: 6,
      amountOut: '15000000',
    };
    expect(answerSwaps([swap], 'yesterday')).toBe(
      'Yesterday you made one swap through Earshot: 0.1 SOL for 15 USDC.',
    );
    expect(answerSwaps([swap, swap, swap, swap], 'today')).toMatch(
      /^Today you made 4 swaps.*And 1 more\.$/,
    );
    expect(answerSwaps([], 'today')).toBe(
      'You made no swaps through Earshot today. I only know swaps made in Earshot.',
    );
  });

  it('builds local day ranges for today and yesterday', () => {
    const now = new Date(2027, 0, 15, 9, 30).getTime();
    const today = dayRange('today', now);
    const yesterday = dayRange('yesterday', now);
    expect(new Date(today.from).getDate()).toBe(15);
    expect(new Date(today.from).getHours()).toBe(0);
    expect(yesterday.to).toBe(today.from);
  });

  it('lists the questions it can answer', () => {
    expect(ASK_HELP).toMatch(/best token.*worst token.*biggest holding.*swap/);
  });
});
