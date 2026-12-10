import { useState } from 'react';
import { useApp } from '../appContext.js';
import { speakUsd, tokenName } from '../core/summary/speakable.js';
import { ChartTrace } from './ChartTrace.jsx';
import { TokenIcon } from './TokenIcon.jsx';

const RANGES = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export function ChartPanel() {
  const { chart, listening } = useApp();
  const [tokenText, setTokenText] = useState('');
  const [compareText, setCompareText] = useState('');
  const [range, setRange] = useState('week');
  const holdings = listening.wallet?.holdings ?? [];

  const submit = (event) => {
    event.preventDefault();
    chart.play({ tokenText, compareText, range });
  };

  return (
    <section aria-labelledby="chart-heading" className="panel">
      <h2 id="chart-heading">Hear a chart</h2>
      <form className="chart-form" onSubmit={submit} noValidate>
        <label htmlFor="chart-token">Token (name or mint address)</label>
        <input
          id="chart-token"
          type="text"
          autoComplete="off"
          spellCheck="false"
          aria-keyshortcuts="c"
          value={tokenText}
          onChange={(event) => setTokenText(event.target.value)}
        />
        {holdings.length > 0 && (
          <div className="button-row" role="group" aria-label="Your tokens">
            {holdings.slice(0, 8).map((h) => (
              <button
                key={`${h.mint}-${h.native}`}
                type="button"
                className="chip"
                onClick={() => setTokenText(tokenName(h))}
              >
                <TokenIcon token={h} size="sm" />
                {tokenName(h)}
              </button>
            ))}
          </div>
        )}
        <fieldset className="range-fieldset">
          <legend>Time range</legend>
          {RANGES.map((r) => (
            <label key={r.value} className="inline-radio">
              <input
                type="radio"
                name="chart-range"
                value={r.value}
                checked={range === r.value}
                onChange={() => setRange(r.value)}
              />
              {r.label}
            </label>
          ))}
        </fieldset>
        <label htmlFor="chart-compare">Compare with (optional)</label>
        <input
          id="chart-compare"
          type="text"
          autoComplete="off"
          spellCheck="false"
          value={compareText}
          onChange={(event) => setCompareText(event.target.value)}
        />
        <div className="button-row">
          <button type="submit">Play chart</button>
          {chart.status === 'playing' && (
            <button type="button" onClick={chart.stop}>
              Stop
            </button>
          )}
        </div>
      </form>
      {chart.status === 'playing' && <p>Playing…</p>}
      {chart.status === 'idle' && chart.shareable && <ChartTrace points={chart.shareable.points} />}
      {chart.status === 'idle' && chart.summary && <p className="read-back">{chart.summary}</p>}
      {chart.status === 'idle' && chart.shareable && (
        <div
          className="button-row"
          role="group"
          aria-label={`Share the ${chart.shareable.name} sound`}
        >
          <button type="button" onClick={chart.saveSound}>
            Save sound (WAV)
          </button>
          <button type="button" onClick={chart.saveCover}>
            Save cover card (PNG)
          </button>
        </div>
      )}
      {chart.status === 'error' && chart.error && (
        <p className="error-text">{chart.error.message}</p>
      )}
      {chart.status === 'choosing' && chart.choices && (
        <div role="group" aria-labelledby="choices-label">
          <p id="choices-label">Several tokens are called {chart.choices.query}. Choose one:</p>
          <ul className="button-row">
            {chart.choices.candidates.map((c) => (
              <li key={c.mint}>
                <button type="button" onClick={() => chart.choose(c)}>
                  <TokenIcon token={c} size="sm" />
                  {c.name ?? tokenName(c)} ({c.mint.slice(0, 4)}…{c.mint.slice(-4)}),{' '}
                  {speakUsd(c.liquidityUsd ?? 0)} in pools
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
