import { AddressForm } from '../components/AddressForm.jsx';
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
import { TradePanel } from '../components/TradePanel.jsx';

export function TryScreen() {
  return (
    <>
      <div className="screen-intro has-hero">
        <div className="intro-copy">
          <ScreenHeading>Try it</ScreenHeading>
          <p className="lead">
            Hear and check tokenized stocks, gold and treasuries, and listen to any wallet, without
            signing up. Read-only: nothing can be signed or sent here. Swaps give a real quote and
            read-back only. The demo wallet is ready. Press W to hear it, or paste any Solana wallet
            address.
          </p>
          <AddressForm />
        </div>
        <HeroImage />
      </div>
      <CommandBar />
      <div className="deck">
        <RwaPanel />
        <WalletPanel />
        <BriefPanel />
        <ChartPanel />
        <WatchlistPanel />
        <RadioPanel />
        <NewPoolPanel />
        <TradePanel />
      </div>
    </>
  );
}
