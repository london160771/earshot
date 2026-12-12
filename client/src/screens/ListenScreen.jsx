import { AccountControls } from '../components/AccountControls.jsx';
import { HeroImage } from '../components/HeroImage.jsx';
import { CommandBar } from '../components/CommandBar.jsx';
import { BriefPanel } from '../components/BriefPanel.jsx';
import { ChartPanel } from '../components/ChartPanel.jsx';
import { NewPoolPanel } from '../components/NewPoolPanel.jsx';
import { RadioPanel } from '../components/RadioPanel.jsx';
import { RwaPanel } from '../components/RwaPanel.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { WatchlistPanel } from '../components/WatchlistPanel.jsx';
import { WalletPanel } from '../components/WalletPanel.jsx';

export function ListenScreen() {
  return (
    <>
      <div className="screen-intro has-hero">
        <div className="intro-copy">
          <ScreenHeading>Listen</ScreenHeading>
          <p className="lead">
            Hear your wallet, charts and market moves. Press question mark to hear the shortcuts.
          </p>
          <AccountControls />
        </div>
        <HeroImage />
      </div>
      <CommandBar />
      <div className="deck">
        <WalletPanel />
        <BriefPanel />
        <ChartPanel />
        <RwaPanel />
        <WatchlistPanel />
        <RadioPanel />
        <NewPoolPanel />
      </div>
    </>
  );
}
