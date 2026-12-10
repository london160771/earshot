import { ScreenHeading } from '../components/ScreenHeading.jsx';

export function TradeScreen() {
  return (
    <>
      <ScreenHeading>Trade</ScreenHeading>
      <p>Nothing leaves your wallet until you have heard the full deal and said yes twice.</p>
      <p className="status-note">Swaps and limit orders are not built yet.</p>
    </>
  );
}
