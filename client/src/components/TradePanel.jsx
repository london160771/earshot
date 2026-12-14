import { Fragment } from 'react';
import { assetDetails, needsExtraConfirm } from '../core/trade/assetCheck.js';
import { useApp } from '../appContext.js';
import { exactAmounts, shortSignature } from '../core/trade/readBack.js';
import { TRADE_STATES } from '../core/trade/stateMachine.js';
import { TokenIcon } from './TokenIcon.jsx';

const SOLSCAN_TX = 'https://solscan.io/tx/';
const STATUS_TEXT = Object.freeze({
  [TRADE_STATES.PARSED]: 'Getting a quote…',
  [TRADE_STATES.QUOTED]: 'Getting a new quote…',
  [TRADE_STATES.READ_BACK]: 'Heard the deal. Confirm 2 times to go ahead.',
  [TRADE_STATES.CONFIRM_1]: 'Confirmed once. Confirm once more to go ahead.',
  [TRADE_STATES.CONFIRM_2]: 'Confirmed twice.',
  [TRADE_STATES.SIGNING]: 'Waiting for your wallet…',
  [TRADE_STATES.SUBMITTED]: 'Sent to Solana. Waiting for confirmation…',
  [TRADE_STATES.DONE]: 'Done.',
  [TRADE_STATES.FAILED]: 'Stopped.',
  [TRADE_STATES.CANCELLED]: 'Cancelled. Nothing was sent.',
});

function QuoteDetails({ quote }) {
  const exact = exactAmounts(quote);
  return (
    <>
      <dl className="quote-details">
        <dt>You send</dt>
        <dd>{exact.amountIn}</dd>
        <dt>You get about</dt>
        <dd>{exact.amountOut}</dd>
        <dt>You get at least</dt>
        <dd>{exact.minAmountOut}</dd>
        <dt>Network fee</dt>
        <dd>{exact.networkFee}</dd>
        {assetDetails(quote.rwa).map(([label, value]) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </>
  );
}

export function TradePanel() {
  const { trade: flow } = useApp();
  const { trade, choice, resultText, resultLink, readBackText } = flow;
  const state = trade?.state ?? null;
  const confirmLabel =
    needsExtraConfirm(trade?.quote) && state === TRADE_STATES.CONFIRM_2
      ? trade.quote.highPriceImpact
        ? 'Confirm high price impact'
        : 'Confirm despite the warning'
      : `Confirm (${Math.min((trade?.confirmations ?? 0) + 1, 2)} of 2)`;

  return (
    <section aria-labelledby="trade-heading" className="panel">
      <h2 id="trade-heading">Swap or limit order</h2>
      {!trade && (
        <p>
          Say or type a swap, like &quot;swap 1 SOL to USDC&quot;, or a limit order, like &quot;sell
          my WIF if it hits 3 dollars&quot;. You hear the full deal, then confirm twice.
        </p>
      )}
      {state && <p className="status-note">{STATUS_TEXT[state]}</p>}
      {trade?.error?.message && <p className="error-text">{trade.error.message}</p>}
      {choice && (
        <ol className="choices">
          {choice.candidates.map((c, i) => (
            <li key={c.mint}>
              <button type="button" onClick={() => flow.choose(i + 1)}>
                <TokenIcon token={c} size="sm" />
                {c.name ?? c.symbol} ({c.mint.slice(0, 4)}…{c.mint.slice(-4)})
              </button>
            </li>
          ))}
        </ol>
      )}
      {readBackText && <p className="read-back">{readBackText}</p>}
      {trade?.kind === 'swap' && trade.quote && <QuoteDetails quote={trade.quote} />}
      {flow.awaitingConfirm && (
        <div className="button-row">
          <button
            type="button"
            className="primary"
            onClick={flow.confirm}
            aria-keyshortcuts="Enter"
          >
            {confirmLabel}
          </button>
          <button type="button" onClick={flow.cancel} aria-keyshortcuts="Escape">
            Cancel (Escape)
          </button>
        </div>
      )}
      {resultText && (
        <>
          <p>{resultText}</p>
          {resultLink && (
            <p>
              <a
                href={`${SOLSCAN_TX}${resultLink}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`View on Solscan: transaction ${shortSignature(resultLink)}, opens in a new tab`}
              >
                View on Solscan
              </a>
            </p>
          )}
        </>
      )}
    </section>
  );
}
