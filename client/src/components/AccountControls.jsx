import { useApp } from '../appContext.js';
import { Key } from './Key.jsx';
import { walletLabel } from '../wallet/mobilePlatform.js';

function shortAddress(address) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function AccountControls() {
  const { auth } = useApp();
  if (auth.session) {
    return (
      <div className="account">
        <p>
          Signed in as <span className="mono">{shortAddress(auth.session.wallet)}</span>
        </p>
        <button type="button" onClick={auth.signOut}>
          Sign out
        </button>
      </div>
    );
  }
  return (
    <div className="account">
      <button type="button" className="primary" onClick={auth.startSignIn} aria-keyshortcuts="k">
        Sign in with your wallet <Key>K</Key>
      </button>
      {auth.status && (
        <p className={`account-status ${auth.status.kind === 'error' ? 'error-text' : 'hint'}`}>
          {auth.status.text}
        </p>
      )}
      {auth.pendingSign && (
        <button type="button" className="primary" onClick={auth.signPending}>
          Sign the message
        </button>
      )}
      {auth.walletLinks && (
        <ul className="wallet-choices" aria-label="Open Earshot in a wallet app">
          {auth.walletLinks.map((link) => (
            <li key={link.name}>
              <a className="button-link" href={link.href} rel="noopener">
                Open in {link.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      {auth.choosing && (
        <ul className="wallet-choices" aria-label="Choose a wallet">
          {auth.wallets.map((wallet) => (
            <li key={wallet.name}>
              <button type="button" onClick={() => auth.signInWith(wallet)}>
                {walletLabel(wallet)}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={auth.cancelChoosing}>
              Cancel
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
