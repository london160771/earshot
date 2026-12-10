import { allocation, displayPct, displayUsd } from '../core/summary/display.js';
import { useCountUp } from '../hooks/useCountUp.js';

export function WalletReadout({ wallet }) {
  const shares = allocation(wallet.holdings);
  const priced = wallet.pricing !== 'unavailable';
  const shown = useCountUp(priced ? wallet.totalUsd : 0);
  return (
    <div className="readout">
      <p className="readout-total">
        <span className="readout-label">Total value</span>
        {priced ? (
          <span className="figure">
            <span aria-hidden="true">{displayUsd(shown)}</span>
            <span className="visually-hidden">{displayUsd(wallet.totalUsd)}</span>
          </span>
        ) : (
          <span className="figure">Price unavailable</span>
        )}
      </p>
      {shares.length > 0 && (
        <>
          <div className="meter" aria-hidden="true">
            {shares.map((s, i) => (
              <span key={s.name} className="meter-segment" style={{ flexGrow: s.pct, '--i': i }} />
            ))}
          </div>
          <ul className="allocation" aria-label="Share of wallet value">
            {shares.map((s) => (
              <li key={s.name}>
                <span className="allocation-dot" aria-hidden="true" />
                {s.name} <span className="figure-small">{displayPct(s.pct)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
