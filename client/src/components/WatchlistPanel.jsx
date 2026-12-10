import { useState } from 'react';
import { useApp } from '../appContext.js';
import { tokenName } from '../core/summary/speakable.js';
import { describeChoices } from '../core/tokens.js';
import { resolveToken } from '../hooks/resolveToken.js';
import { spokenError } from '../core/errorEnvelope.js';
import { TokenIcon } from './TokenIcon.jsx';

export function WatchlistPanel() {
  const { watchlist, alerts, thresholdPct, listening, announce, previewSound } = useApp();
  const [text, setText] = useState('');
  const [choices, setChoices] = useState(null);

  const addToken = async (token) => {
    setChoices(null);
    setText('');
    await watchlist.add(token);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) return announce('Type a token name or mint address first.');
    try {
      const result = await resolveToken(text, listening.wallet?.holdings ?? []);
      if (result.status === 'one') return addToken(result.token);
      setChoices(result);
      announce(describeChoices(result.query, result.candidates));
    } catch (err) {
      announce(spokenError(err.envelope), { assertive: true });
    }
  };

  return (
    <section aria-labelledby="watch-heading" className="panel">
      <h2 id="watch-heading">Watchlist and alerts</h2>
      <form className="chart-form" onSubmit={submit} noValidate>
        <label htmlFor="watch-token">Watch a token (name or mint address)</label>
        <input
          id="watch-token"
          type="text"
          autoComplete="off"
          spellCheck="false"
          aria-keyshortcuts="a"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="button-row">
          <button type="submit">Watch</button>
        </div>
      </form>
      {choices && (
        <ul className="button-row" aria-label={`Tokens called ${choices.query}`}>
          {choices.candidates.map((c) => (
            <li key={c.mint}>
              <button
                type="button"
                onClick={() =>
                  addToken({ mint: c.mint, name: tokenName(c), imageUrl: c.imageUrl ?? null })
                }
              >
                <TokenIcon token={c} size="sm" />
                {c.name ?? tokenName(c)} ({c.mint.slice(0, 4)}…{c.mint.slice(-4)})
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="radio-row">
        <input
          type="checkbox"
          id="alerts-on"
          checked={alerts.enabled}
          onChange={(event) => alerts.toggle(event.target.checked)}
          aria-describedby="alerts-hint"
        />
        <label htmlFor="alerts-on">Sound alerts</label>
        <p id="alerts-hint" className="hint">
          Rising chime or low thud when a watched token moves {thresholdPct}% within 15 minutes.
          Keep this tab open.
        </p>
      </div>
      {watchlist.items.length === 0 ? (
        <p>You are not watching any tokens yet.</p>
      ) : (
        <ul className="watch-list">
          {watchlist.items.map((item) => {
            const name = tokenName(item);
            return (
              <li key={item.mint}>
                <span className="watch-name">
                  <TokenIcon token={item} />
                  {name}
                </span>
                <button type="button" className="chip" onClick={() => previewSound(item.soundId)}>
                  Hear {name}&apos;s sound
                </button>
                <button type="button" className="chip" onClick={() => watchlist.remove(item, name)}>
                  Stop watching {name}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
