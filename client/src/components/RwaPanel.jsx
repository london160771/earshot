import { useEffect } from 'react';
import { useApp } from '../appContext.js';
import { RWA_TEXT, gapText, liquidityText, marketNote, priceText } from '../core/rwa/rwaText.js';
import { TokenIcon } from './TokenIcon.jsx';

function AssetRows({ data, onHear }) {
  return (
    <div
      className="table-scroll"
      role="region"
      aria-label="Stocks and real-world assets table"
      tabIndex={0}
    >
      <table className="holdings">
        <caption>Solana tokens, as of {new Date(data.asOf).toLocaleTimeString()}</caption>
        <thead>
          <tr>
            <th scope="col">Asset</th>
            <th scope="col">Price</th>
            <th scope="col">Against average</th>
            <th scope="col">Liquidity</th>
            <th scope="col">Details</th>
          </tr>
        </thead>
        <tbody>
          {data.assets.map((a) => (
            <tr key={a.mint}>
              <th scope="row">
                <span className="token-cell">
                  <TokenIcon token={a} />
                  {a.name}
                  <span className="hint">
                    {' '}
                    {a.symbol} by {a.issuer}
                  </span>
                </span>
              </th>
              <td>{priceText(a)}</td>
              <td className={a.gapWarning ? 'error-text' : undefined}>{gapText(a)}</td>
              <td>{liquidityText(a)}</td>
              <td>
                <button type="button" onClick={() => onHear(a.mint)}>
                  Hear {a.name}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RwaPanel() {
  const { rwa } = useApp();
  const { refresh } = rwa;
  useEffect(() => {
    refresh();
  }, [refresh]);
  const note = rwa.data ? marketNote(rwa.data) : '';

  return (
    <section aria-labelledby="rwa-heading" className="panel" id="rwa-panel">
      <h2 id="rwa-heading">Stocks and real-world assets</h2>
      <p className="hint">
        Tokenized stocks, funds, gold and treasuries on Solana. Hear each one&apos;s price against
        its average tokenized price, and its liquidity, before you trade. Say &quot;buy 5 dollars of
        NVIDIA&quot; to trade with the usual two confirmations.
      </p>
      <div className="button-row">
        <button type="button" onClick={rwa.hearAll}>
          Hear the list
        </button>
      </div>
      {note && <p className="status-note">{note}</p>}
      {rwa.data ? (
        <AssetRows data={rwa.data} onHear={rwa.hearMint} />
      ) : (
        <p>
          {rwa.status === 'error' ? 'Could not load the list. Try Hear the list.' : RWA_TEXT.empty}
        </p>
      )}
      <p className="hint">
        {RWA_TEXT.reference} {RWA_TEXT.disclosure}
      </p>
    </section>
  );
}
