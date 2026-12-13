import { ShortcutList } from '../ShortcutList.jsx';
import { GuideSection } from './GuideSection.jsx';
import { VoiceExampleList } from './VoiceExampleList.jsx';

export function BlindGuide() {
  return (
    <section aria-labelledby="blind-guide" className="guide">
      <h2 id="blind-guide" tabIndex={-1}>
        Guide for blind and screen reader users
      </h2>
      <p>
        Earshot works fully from the keyboard and by voice. You never need to see the screen. Every
        page starts with a level 1 heading, and the first Tab stop is a Skip to main content link.
      </p>

      <GuideSection id="blind-first-minute" title="Your first minute">
        <ol>
          <li>Open the Try it page from the main menu. A read-only demo wallet loads.</li>
          <li>Press W to hear the wallet.</li>
          <li>Press C, type a token such as SOL, choose week, then press Play chart.</li>
          <li>Press B to hear the Morning Earful, a short spoken brief.</li>
          <li>Press T to hear tokenized stocks, gold and treasuries.</li>
          <li>Press Question mark at any time to hear every shortcut. Press Escape to stop.</li>
        </ol>
      </GuideSection>

      <GuideSection id="blind-speech-modes" title="Screen reader mode or built-in voice mode">
        <p>Choose one in Settings and help. Earshot starts in screen reader mode.</p>
        <dl className="guide-terms">
          <dt>Screen reader mode</dt>
          <dd>
            Earshot never speaks with its own voice. Every message goes to a live region, so your
            screen reader (VoiceOver, NVDA, JAWS or TalkBack) reads it in your usual voice and
            speed. Use this if you already use a screen reader.
          </dd>
          <dt>Built-in voice mode</dt>
          <dd>
            Earshot speaks every message itself. Use this without a screen reader, for example in
            the car or at the gym. Say &ldquo;slower&rdquo; or &ldquo;faster&rdquo; to change its
            speed, and &ldquo;repeat&rdquo; to hear the last message again.
          </dd>
        </dl>
        <p>Chart melodies and alert sounds play in both modes.</p>
      </GuideSection>

      <GuideSection id="blind-keys" title="Keyboard shortcuts">
        <p>
          Single keys work anywhere except while you type in a text field. Escape works everywhere.
        </p>
        <ShortcutList />
      </GuideSection>

      <GuideSection id="blind-voice" title="Voice commands">
        <p>
          Press Speak a command, or go to Car and gym mode and press the big button, then speak. You
          can also type any of these into the command box and press Enter. Earshot uses fixed rules,
          not AI. If it is not sure, it asks again instead of guessing. Voice input works in Chrome,
          Edge and Safari, not Firefox or Brave.
        </p>
        <VoiceExampleList />
      </GuideSection>

      <GuideSection id="blind-stocks" title="Stocks and real-world assets">
        <p>
          Earshot lists 8 tokens on Solana that follow real-world assets: NVIDIA, Tesla, Apple,
          Alphabet, an S&amp;P 500 fund, a Nasdaq 100 fund, gold and USDY, a US treasury token. Each
          asset has one token, the one with the most trading money behind it.
        </p>
        <ol>
          <li>
            Press T, or say &ldquo;stocks&rdquo;, to open the Markets page and hear each one&apos;s
            price and how far it is from its average tokenized price. Each row has a Buy button that
            uses the dollar amount above the table.
          </li>
          <li>
            Say &ldquo;check NVIDIA&rdquo; to hear one asset in full: price, change today, the gap
            to its average, liquidity, 24-hour volume and its biggest pool.
          </li>
          <li>
            Say &ldquo;play Tesla week&rdquo; to hear its chart, or &ldquo;buy 5 dollars of
            NVIDIA&rdquo; to trade it.
          </li>
        </ol>
        <ul>
          <li>
            The average tokenized price is the average of every token version of that asset, on
            every chain and from every issuer, by CoinGecko. It is not the stock exchange price.
          </li>
          <li>
            Stock tokens trade on Solana every day, but the US stock market is closed at night, on
            weekends and on holidays. Earshot tells you when it is closed, because prices can drift
            then.
          </li>
          <li>
            These tokens are issued by third parties such as xStocks, Tether and Ondo. Issuer rules
            may limit who can hold them.
          </li>
          <li>
            Some assets have other token versions from other issuers, often with very little trading
            money. If you check or trade one of those, Earshot warns you, asks for a third
            confirmation and names the version it lists instead.
          </li>
        </ul>
      </GuideSection>

      <GuideSection id="blind-sign-in" title="Sign in with your wallet">
        <ol>
          <li>Press K, or choose Sign in with your wallet in Settings and help.</li>
          <li>If you have more than one wallet, a list of wallet buttons appears. Choose one.</li>
          <li>
            Your wallet asks you to sign one plain message. It is not a transaction and costs
            nothing.
          </li>
          <li>Earshot announces when you are signed in. Your settings then follow your wallet.</li>
        </ol>
        <p>On a phone:</p>
        <ul>
          <li>
            Android: after you choose your wallet app and approve, Earshot comes back and announces
            a Sign the message button. Activate it to open the wallet again and sign.
          </li>
          <li>
            iPhone: if no wallet is found, Earshot shows links named Open in Phantom, Open in
            Solflare and Open in Backpack. Each one reopens Earshot inside that wallet app, where
            you sign in the same way.
          </li>
        </ul>
        <p>
          Earshot never asks for your seed phrase or private key. If anything ever does, it is not
          Earshot.
        </p>
      </GuideSection>

      <GuideSection id="blind-swaps" title="Safe swaps and limit orders">
        <ol>
          <li>Press S, then say or type a swap, for example &ldquo;swap 1 SOL to USDC&rdquo;.</li>
          <li>
            Earshot reads back the amount, its dollar value, what you get, the minimum you get,
            slippage, price impact and fees.
          </li>
          <li>Press Enter or say &ldquo;confirm&rdquo;. Earshot waits and asks again.</li>
          <li>Confirm a second time. Only now does your wallet open to sign.</li>
        </ol>
        <ul>
          <li>Press Escape or say &ldquo;cancel&rdquo; at any step. Nothing is sent.</li>
          <li>
            At your last confirm Earshot checks a fresh price. If it is more than half a percent
            worse than what you heard, Earshot reads the new deal and asks again.
          </li>
          <li>Above 5 percent price impact you must confirm three times.</li>
          <li>
            For a stock or real-world asset token, the read-back also names the issuer, the gap to
            the average tokenized price, liquidity and how big your trade is next to the biggest
            pool. If the gap is over 5 percent, liquidity is under 50,000 dollars, your trade is
            over 2 percent of the pool, or any of these is unknown, you hear a warning first and
            must confirm three times.
          </li>
          <li>If you do not hold enough, Earshot tells you and sends nothing.</li>
          <li>
            For limit orders press L. Jupiter needs a one-time signed login and a minimum of 10
            dollars.
          </li>
        </ul>
      </GuideSection>
    </section>
  );
}
