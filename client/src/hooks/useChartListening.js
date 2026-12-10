import { useCallback, useRef, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { playMelody } from '../audio/melodyPlayer.js';
import { spokenError } from '../core/errorEnvelope.js';
import { buildChartSummary, buildComparison, chartChangePct } from '../core/sonify/chartSummary.js';
import { sonify } from '../core/sonify/sonify.js';
import { tokenName } from '../core/summary/speakable.js';
import { describeChoices } from '../core/tokens.js';
import { resolveToken } from './resolveToken.js';
import { useShareSound } from './useShareSound.js';

const RANGE_WORD = Object.freeze({ day: 'day', week: 'week', month: 'month' });
const NO_AUDIO = 'Sound is not available in this browser, so here is the summary.';

export function useChartListening({ announce, engine, holdings }) {
  const [state, setState] = useState({ status: 'idle', choices: null, error: null });
  const handleRef = useRef(null);
  const pendingRef = useRef(null);

  const stop = useCallback(() => {
    handleRef.current?.stop();
    handleRef.current = null;
    setState((s) => ({ ...s, status: 'idle' }));
  }, []);

  const fail = useCallback(
    (err, fallback) => {
      const envelope = err instanceof ApiError ? err.envelope : null;
      setState({ status: 'error', choices: null, error: envelope });
      announce(envelope ? spokenError(envelope) : fallback, { assertive: true });
    },
    [announce],
  );

  const playOne = useCallback(async (context, token, range) => {
    const chart = await earshotApi.getChart(token.mint, range);
    const summary = buildChartSummary(chart.points, range, { includePrices: true });
    const result = {
      name: token.name,
      changePct: chartChangePct(chart.points),
      summary,
      points: chart.points,
    };
    if (!context) return { ...result, ended: true };
    handleRef.current = playMelody(context, sonify(chart.points));
    const ended = (await handleRef.current.done) === 'ended';
    return { ...result, ended };
  }, []);

  const run = useCallback(
    async (tokens, range) => {
      setState({ status: 'playing', choices: null, error: null });
      try {
        const context = await engine.context();
        const results = [];
        for (const token of tokens) {
          const result = await playOne(context, token, range);
          if (!result.ended) return;
          results.push(result);
        }
        const spoken = results.map((r) => `${r.name}, ${RANGE_WORD[range]}. ${r.summary}`);
        if (results.length === 2) spoken.push(buildComparison(results[0], results[1]));
        if (!context) spoken.unshift(NO_AUDIO);
        const summary = spoken.join(' ');
        announce(summary);
        const [first] = results;
        const shareable = { name: first.name, range, summary: first.summary, points: first.points };
        setState({ status: 'idle', choices: null, error: null, summary, shareable });
      } catch (err) {
        fail(err, 'The chart could not play. Try again.');
      }
    },
    [announce, engine, playOne, fail],
  );

  const continueWith = useCallback(
    async (resolved, texts, range) => {
      let tokens = resolved;
      try {
        for (let i = tokens.length; i < texts.length; i += 1) {
          const result = await resolveToken(texts[i], holdings);
          if (result.status === 'many') {
            pendingRef.current = { resolved: tokens, texts, range };
            setState({ status: 'choosing', choices: result, error: null });
            announce(describeChoices(result.query, result.candidates));
            return;
          }
          tokens = [...tokens, result.token];
        }
      } catch (err) {
        fail(err, 'Something went wrong. Try again.');
        return;
      }
      await run(tokens, range);
    },
    [announce, holdings, run, fail],
  );

  const play = useCallback(
    async ({ tokenText, compareText, range }) => {
      stop();
      const texts = [tokenText, compareText].filter((t) => t && t.trim());
      if (texts.length === 0) {
        announce('Type a token name or mint address first.');
        return;
      }
      await continueWith([], texts, range);
    },
    [announce, continueWith, stop],
  );

  const choose = useCallback(
    (candidate) => {
      const pending = pendingRef.current;
      if (!pending) return;
      pendingRef.current = null;
      const token = {
        mint: candidate.mint,
        name: tokenName(candidate),
        imageUrl: candidate.imageUrl ?? null,
      };
      continueWith([...pending.resolved, token], pending.texts, pending.range);
    },
    [continueWith],
  );

  const share = useShareSound({ shareable: state.shareable, announce });

  return { ...state, play, choose, stop, ...share };
}
