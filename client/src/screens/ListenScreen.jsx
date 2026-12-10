import { AccountControls } from '../components/AccountControls.jsx';
import { ChartPanel } from '../components/ChartPanel.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { WalletPanel } from '../components/WalletPanel.jsx';

export function ListenScreen() {
  return (
    <>
      <ScreenHeading>Listen</ScreenHeading>
      <p>Hear your wallet, charts and market moves. Press question mark to hear the shortcuts.</p>
      <AccountControls />
      <WalletPanel />
      <ChartPanel />
    </>
  );
}
