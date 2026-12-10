import { ApiError } from '../../api/earshotApi.js';
import { base64ToBytes, bytesToBase64 } from '../../core/trade/base64.js';
import { canSignTransactions, signMessage, signTransaction } from '../../wallet/walletStandard.js';

export const NOT_CONNECTED = Object.freeze({
  code: 'wallet_not_connected',
  message: 'Your wallet is not connected in this tab. Nothing was sent.',
  retryable: false,
  nextAction: 'Press K to connect it, then start again.',
});
export const REJECTED = Object.freeze({
  code: 'wallet_rejected',
  message: 'Your wallet rejected the request. Nothing was sent.',
  retryable: false,
  nextAction: 'Start again if you want.',
});

export function connectedWallet(auth) {
  const connected = auth.connected;
  if (!connected || connected.address !== auth.session?.wallet) return null;
  return connected;
}

export function assertCanSign(auth) {
  const connected = connectedWallet(auth);
  if (!connected || !canSignTransactions(connected.wallet)) throw new ApiError(NOT_CONNECTED);
  return connected;
}

export async function signBase64Transaction(connected, base64) {
  try {
    const signed = await signTransaction(
      connected.wallet,
      connected.account,
      base64ToBytes(base64),
    );
    return bytesToBase64(signed);
  } catch {
    throw new ApiError(REJECTED);
  }
}

export async function signText(connected, text, rejection) {
  try {
    return await signMessage(connected.wallet, connected.account, text);
  } catch {
    throw new ApiError(rejection);
  }
}

export function spoken(envelope) {
  return [envelope.message, envelope.nextAction].filter(Boolean).join(' ');
}
