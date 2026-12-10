import { useApp } from '../appContext.js';
import { CommandBar } from '../components/CommandBar.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { SwapPanel } from '../components/SwapPanel.jsx';

export function TradeScreen() {
  const { auth } = useApp();
  return (
    <>
      <ScreenHeading>Trade</ScreenHeading>
      <p>Nothing leaves your wallet until you have heard the full deal and said yes twice.</p>
      {!auth.session && (
        <p className="status-note">
          Sign in with your wallet to swap (press K). Or open Try it to hear a read-only quote.
        </p>
      )}
      <CommandBar />
      <SwapPanel />
      <p className="status-note">Limit orders are not built yet.</p>
    </>
  );
}
