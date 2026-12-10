import { speakMove, speakPrice, speakUsd, tokenName } from '../core/summary/speakable.js';
import { TokenIcon } from './TokenIcon.jsx';

function priceCell(h) {
  return h.priceUsd === null ? 'Price unavailable' : speakPrice(h.priceUsd);
}

export function HoldingsTable({ wallet }) {
  return (
    <div className="table-scroll" role="region" aria-label="Holdings table" tabIndex={0}>
      <table className="holdings">
        <caption>
          Holdings{wallet.isDemo ? ' of the demo wallet' : ''}, as of{' '}
          {new Date(wallet.asOf).toLocaleTimeString()}
        </caption>
        <thead>
          <tr>
            <th scope="col">Token</th>
            <th scope="col">Amount</th>
            <th scope="col">Price</th>
            <th scope="col">Value</th>
            <th scope="col">24 hours</th>
          </tr>
        </thead>
        <tbody>
          {wallet.holdings.map((h) => (
            <tr key={`${h.mint}-${h.native}`}>
              <th scope="row">
                <span className="token-cell">
                  <TokenIcon token={h} />
                  {tokenName(h)}
                </span>
              </th>
              <td>{h.uiAmount}</td>
              <td>{priceCell(h)}</td>
              <td>{h.valueUsd === null ? '—' : speakUsd(h.valueUsd)}</td>
              <td>{h.change24hPct === null ? '—' : speakMove(h.change24hPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
