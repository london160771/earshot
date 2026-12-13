import { useEffect, useState } from 'react';
import { useApp } from '../appContext.js';
import { RWA_TEXT, gapText, liquidityText, marketNote, priceText } from '../core/rwa/rwaText.js';
import { TokenIcon } from './TokenIcon.jsx';

const DEFAULT_BUY_USD = '5';
const BUY_AMOUNT = /^\d+(\.\d+)?$/;

function AssetRows({ data, onHear, onBuy }) {
  return (
    <div
      className="table-scroll"
      role="region"
      aria-label="Stocks and real-world assets table"
      tabIndex={0}
    >
      <table className="holdings rwa-table">
        <caption>Solana tokens, as of {new Date(data.asOf).toLocaleTimeString()}</caption>
        <thead>
          <tr>
            <th scope="col">Asset</th>
            <th scope="col">Price</th>
            <th scope="col">Against average</th>
            <th scope="col">Liquidity</th>
            <th scope="col">Details</th>
            <th scope="col">Trade</th>
          </tr>
        </thead>
        <tbody>
          {data.assets.map((a) => (
            <tr key={a.mint} role="row">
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
              <td>
                <button type="button" onClick={() => onBuy(a)}>
                  Buy {a.name}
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
  const { rwa, runCommand, announce } = useApp();
  const { refresh } = rwa;
  const [amount, setAmount] = useState(DEFAULT_BUY_USD);
  const buy = (asset) => {
    const dollars = amount.trim();
    if (!BUY_AMOUNT.test(dollars) || Number(dollars) <= 0)
      return announce('Type an amount in dollars first, for example 5.');
    runCommand(`buy ${dollars} dollars of ${asset.symbol}`);
  };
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
      <div className="chart-form">
        <label htmlFor="rwa-buy-amount">Amount to buy, in dollars</label>
        <input
          id="rwa-buy-amount"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <p className="hint">
          Buy reads the full deal back first. Nothing is sent until you confirm twice.
        </p>
      </div>
      {note && <p className="status-note">{note}</p>}
      {rwa.data ? (
        <AssetRows data={rwa.data} onHear={rwa.hearMint} onBuy={buy} />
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
