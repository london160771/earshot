import { useApp } from '../appContext.js';
import { CommandBar } from '../components/CommandBar.jsx';
import { RwaPanel } from '../components/RwaPanel.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { TradePanel } from '../components/TradePanel.jsx';

export function MarketsScreen() {
  const { auth } = useApp();
  return (
    <>
      <div className="screen-intro">
        <ScreenHeading>Markets</ScreenHeading>
        <p className="lead">
          Hear and trade tokenized stocks, funds, gold and treasuries on Solana. Every deal is read
          back before you sign.
        </p>
        {!auth.session && (
          <p className="status-note">
            Sign in with your wallet to buy (press K). Or open Try it to hear a read-only quote.
          </p>
        )}
      </div>
      <CommandBar />
      <div className="deck deck-trade">
        <RwaPanel />
        <TradePanel />
      </div>
    </>
  );
}
