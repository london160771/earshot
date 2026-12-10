import { useApp } from '../appContext.js';
import { HoldingsTable } from './HoldingsTable.jsx';
import { Key } from './Key.jsx';
import { WalletReadout } from './WalletReadout.jsx';

export function WalletPanel() {
  const { listening, hearCurrent } = useApp();
  return (
    <section aria-labelledby="wallet-heading" className="panel">
      <h2 id="wallet-heading">Wallet</h2>
      <button type="button" className="primary" onClick={hearCurrent} aria-keyshortcuts="w">
        Hear wallet <Key>W</Key>
      </button>
      {listening.status === 'loading' && <p>Reading the wallet…</p>}
      {listening.status === 'error' && listening.error && (
        <p className="error-text">{listening.error.message}</p>
      )}
      {listening.status === 'ready' && listening.wallet && (
        <>
          {listening.wallet.pricing === 'unavailable' && (
            <p className="error-text">Prices are unavailable right now.</p>
          )}
          <WalletReadout wallet={listening.wallet} />
          <HoldingsTable wallet={listening.wallet} />
        </>
      )}
    </section>
  );
}
