import { useApp } from '../appContext.js';
import { Key } from './Key.jsx';

const MODES = [
  { value: 'wallet', label: 'My wallet and watchlist' },
  { value: 'market', label: 'Solana market (trending tokens)' },
];
const VOLUME_STEP = 0.05;

export function RadioPanel() {
  const { radio } = useApp();
  return (
    <section aria-labelledby="radio-heading" className="panel">
      <h2 id="radio-heading">Market Radio</h2>
      <p className="hint">Calm sound when prices are flat, busier when they move.</p>
      <button type="button" onClick={radio.toggle} aria-pressed={radio.on} aria-keyshortcuts="r">
        Market Radio <Key>R</Key>
      </button>
      <fieldset className="range-fieldset">
        <legend>Radio follows</legend>
        {MODES.map((m) => (
          <label key={m.value} className="inline-radio">
            <input
              type="radio"
              name="radio-mode"
              value={m.value}
              checked={radio.mode === m.value}
              onChange={() => radio.setMode(m.value)}
            />
            {m.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor="radio-volume" className="block-label">
        Radio volume
      </label>
      <input
        id="radio-volume"
        type="range"
        min="0"
        max="1"
        step={VOLUME_STEP}
        value={radio.volume}
        onChange={(event) => radio.setVolume(Number(event.target.value))}
        aria-valuetext={`${Math.round(radio.volume * 100)} percent`}
      />
      {radio.on && radio.mood && <p>The radio sounds {radio.mood}.</p>}
    </section>
  );
}
