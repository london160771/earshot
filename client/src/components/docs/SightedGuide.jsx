import { GuideSection } from './GuideSection.jsx';

export function SightedGuide() {
  return (
    <section aria-labelledby="sighted-guide" className="guide">
      <h2 id="sighted-guide" tabIndex={-1}>
        Guide for sighted users
      </h2>
      <p>
        Earshot lets you follow your wallet and the market by ear, so you can look away from charts.
        Everything has a button, and every button has a keyboard shortcut.
      </p>

      <GuideSection id="sighted-start" title="Get started">
        <ol>
          <li>Open Try it to explore with a read-only demo wallet, or paste any wallet address.</li>
          <li>
            In Settings and help, switch to Built-in voice mode so Earshot speaks out loud. Screen
            reader mode is silent unless you use a screen reader.
          </li>
          <li>Pick light or dark theme from the menu or in Settings and help.</li>
        </ol>
      </GuideSection>

      <GuideSection id="sighted-connect" title="Connect your wallet">
        <ol>
          <li>Install a Solana wallet such as Phantom, Solflare or Backpack.</li>
          <li>Press Sign in with your wallet, or press K.</li>
          <li>Pick your wallet and approve one message. It is free and sends no transaction.</li>
        </ol>
        <p>Your watchlist, alert level and speech settings are then saved to your wallet.</p>
        <p>On a phone:</p>
        <ul>
          <li>
            Android: press Sign in, choose your wallet app, approve, come back to Earshot and press
            Sign the message.
          </li>
          <li>
            iPhone: press Sign in, then Open in Phantom, Solflare or Backpack. Earshot reopens
            inside that wallet, where you sign in as above.
          </li>
          <li>
            To install Earshot as an app, use Install app in Chrome, or Share then Add to Home
            Screen in Safari.
          </li>
        </ul>
      </GuideSection>

      <GuideSection id="sighted-listen" title="Listen">
        <ul>
          <li>Hear your wallet: a spoken summary of holdings and how they moved today.</li>
          <li>
            Play a chart: a token&apos;s day, week or month as a short melody, plus a summary.
          </li>
          <li>Watchlist and alerts: each watched token has its own sound when it moves.</li>
          <li>Market Radio: a soft stream of sounds for your wallet or the market.</li>
          <li>Morning Earful: wallet, watchlist and top Solana movers in under a minute.</li>
          <li>
            Stocks and real-world assets: tokenized NVIDIA, Tesla, Apple, Alphabet, S&amp;P 500 and
            Nasdaq 100 funds, gold and treasuries, with price against the average tokenized price
            and liquidity, on the Markets page with a Buy button per row. Press T or say
            &ldquo;check NVIDIA&rdquo;.
          </li>
          <li>New pool radar: hear new Solana pools as they appear.</li>
          <li>Share: save a chart&apos;s melody as a sound file and a cover image.</li>
        </ul>
      </GuideSection>

      <GuideSection id="sighted-trade" title="Trade">
        <p>
          On the Trade page, type or say a swap such as &ldquo;swap 1 SOL to USDC&rdquo; or a limit
          order such as &ldquo;sell my WIF if it hits 3 dollars&rdquo;. Earshot reads the full deal
          back. Confirm twice and only then does your wallet open. Cancel at any time.
        </p>
        <p>
          Stock and real-world asset tokens trade the same way, for example &ldquo;buy 5 dollars of
          NVIDIA&rdquo;. The read-back names the issuer and, when every check passes, says
          &ldquo;fair price, enough liquidity&rdquo;; the gap to the average tokenized price,
          liquidity and your share of the biggest pool are shown on screen and read in full whenever
          one of them is a problem. Thin or off-price tokens need a third confirmation. Another
          issuer&apos;s version of a listed asset always needs a third confirmation, and Earshot
          names the version it lists instead. The average tokenized price is not the stock exchange
          price, and the US market is closed at night and on weekends, so prices can drift then.
        </p>
      </GuideSection>

      <GuideSection id="sighted-car" title="Car and gym mode">
        <p>
          One big button. Tap it and speak, for example &ldquo;read my wallet&rdquo; or &ldquo;play
          SOL day&rdquo;. Press M or say &ldquo;exit car mode&rdquo; to leave.
        </p>
      </GuideSection>

      <GuideSection id="sighted-keys" title="Learn the keys">
        <p>
          Press Question mark for the shortcut list. The guide above for screen reader users has the
          full list of keys and voice commands.
        </p>
      </GuideSection>
    </section>
  );
}
