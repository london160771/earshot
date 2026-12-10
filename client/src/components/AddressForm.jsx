import { useState } from 'react';
import { useApp } from '../appContext.js';
import { isSolanaAddress } from '../core/base58.js';
import { DEMO_TARGET } from '../config.js';

const INVALID = 'That is not a Solana wallet address. Paste or say the address again.';

export function AddressForm() {
  const { tryTarget, setTryTarget, listening, announce } = useApp();
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const address = text.trim();
    if (!isSolanaAddress(address)) {
      setError(INVALID);
      announce(INVALID, { assertive: true });
      return;
    }
    setError('');
    setTryTarget(address);
    listening.hear(address);
  };

  const backToDemo = () => {
    setText('');
    setError('');
    setTryTarget(DEMO_TARGET);
    listening.hear(DEMO_TARGET);
  };

  return (
    <form className="address-form" onSubmit={submit} noValidate>
      <label htmlFor="try-address">Any Solana wallet address</label>
      <p id="try-address-hint" className="hint">
        Read-only. The address is never saved.
      </p>
      <input
        id="try-address"
        type="text"
        autoComplete="off"
        spellCheck="false"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-describedby={error ? 'try-address-hint try-address-error' : 'try-address-hint'}
        aria-invalid={error ? 'true' : undefined}
      />
      {error && (
        <p id="try-address-error" className="error-text">
          {error}
        </p>
      )}
      <div className="button-row">
        <button type="submit">Listen to this wallet</button>
        {tryTarget !== DEMO_TARGET && (
          <button type="button" onClick={backToDemo}>
            Back to demo wallet
          </button>
        )}
      </div>
    </form>
  );
}
