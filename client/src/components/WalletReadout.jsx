import { allocation, displayPct, displayUsd } from '../core/summary/display.js';

export function WalletReadout({ wallet }) {
  const shares = allocation(wallet.holdings);
  const priced = wallet.pricing !== 'unavailable';
  return (
    <div className="readout">
      <p className="readout-total">
        <span className="readout-label">Total value</span>
        <span className="figure">{priced ? displayUsd(wallet.totalUsd) : 'Price unavailable'}</span>
      </p>
      {shares.length > 0 && (
        <>
          <div className="meter" aria-hidden="true">
            {shares.map((s) => (
              <span key={s.name} className="meter-segment" style={{ flexGrow: s.pct }} />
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
