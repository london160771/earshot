import { useApp } from '../appContext.js';
import { CommandBar } from '../components/CommandBar.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { OrdersPanel } from '../components/OrdersPanel.jsx';
import { TradePanel } from '../components/TradePanel.jsx';

export function TradeScreen() {
  const { auth } = useApp();
  return (
    <>
      <div className="screen-intro">
        <ScreenHeading>Trade</ScreenHeading>
        <p className="lead">
          Nothing leaves your wallet until you have heard the full deal and said yes twice.
        </p>
        {!auth.session && (
          <p className="status-note">
            Sign in with your wallet to swap (press K). Or open Try it to hear a read-only quote.
          </p>
        )}
      </div>
      <CommandBar />
      <div className="deck deck-trade">
        <TradePanel />
        <OrdersPanel />
      </div>
    </>
  );
}
