import { useApp } from '../appContext.js';
import { exactAmounts, buildReadBack } from '../core/trade/readBack.js';
import { TRADE_STATES } from '../core/trade/stateMachine.js';

const SOLSCAN_TX = 'https://solscan.io/tx/';
const STATUS_TEXT = Object.freeze({
  [TRADE_STATES.PARSED]: 'Getting a quote…',
  [TRADE_STATES.QUOTED]: 'Getting a new quote…',
  [TRADE_STATES.READ_BACK]: 'Heard the deal. Confirm 2 times to go ahead.',
  [TRADE_STATES.CONFIRM_1]: 'Confirmed once. Confirm once more to go ahead.',
  [TRADE_STATES.CONFIRM_2]: 'Confirmed twice.',
  [TRADE_STATES.SIGNING]: 'Waiting for your wallet…',
  [TRADE_STATES.SUBMITTED]: 'Sent to Solana. Waiting for confirmation…',
  [TRADE_STATES.DONE]: 'Swap done.',
  [TRADE_STATES.FAILED]: 'Stopped.',
  [TRADE_STATES.CANCELLED]: 'Cancelled. Nothing was sent.',
});

function QuoteDetails({ quote }) {
  const exact = exactAmounts(quote);
  return (
    <>
      <p className="read-back">{buildReadBack(quote)}</p>
      <dl className="quote-details">
        <dt>You send</dt>
        <dd>{exact.amountIn}</dd>
        <dt>You get about</dt>
        <dd>{exact.amountOut}</dd>
        <dt>You get at least</dt>
        <dd>{exact.minAmountOut}</dd>
      </dl>
    </>
  );
}

export function SwapPanel() {
  const { swap } = useApp();
  const { trade, choice, resultText } = swap;
  const state = trade?.state ?? null;
  const confirmLabel =
    trade?.quote?.highPriceImpact && state === TRADE_STATES.CONFIRM_2
      ? 'Confirm high price impact'
      : `Confirm (${Math.min((trade?.confirmations ?? 0) + 1, 2)} of 2)`;

  return (
    <section aria-labelledby="swap-heading" className="panel">
      <h2 id="swap-heading">Swap</h2>
      {!trade && (
        <p>
          Say or type a swap, like &quot;swap 1 SOL to USDC&quot; or &quot;buy 10 dollars of
          WIF&quot;. You hear the full deal, then confirm twice.
        </p>
      )}
      {state && <p className="status-note">{STATUS_TEXT[state]}</p>}
      {trade?.error?.message && <p className="error-text">{trade.error.message}</p>}
      {choice && (
        <ol className="choices">
          {choice.candidates.map((c, i) => (
            <li key={c.mint}>
              <button type="button" onClick={() => swap.choose(i + 1)}>
                {c.name ?? c.symbol} ({c.mint.slice(0, 4)}…{c.mint.slice(-4)})
              </button>
            </li>
          ))}
        </ol>
      )}
      {trade?.quote && <QuoteDetails quote={trade.quote} />}
      {swap.awaitingConfirm && (
        <div className="button-row">
          <button type="button" onClick={swap.confirm} aria-keyshortcuts="Enter">
            {confirmLabel}
          </button>
          <button type="button" onClick={swap.cancel} aria-keyshortcuts="Escape">
            Cancel (Escape)
          </button>
        </div>
      )}
      {resultText && (
        <>
          <p>{resultText}</p>
          <p>
            <a href={`${SOLSCAN_TX}${trade.result.signature}`} target="_blank" rel="noreferrer">
              View transaction {trade.result.signature} on Solscan
            </a>
          </p>
        </>
      )}
    </section>
  );
}
