import { ApiError, earshotApi } from '../../api/earshotApi.js';
import { encodeBase58 } from '../../core/base58.js';
import { NOT_CONNECTED, connectedWallet, signText } from './walletSigning.js';

const LOGIN_PROMPT =
  'Jupiter needs a one-time login for limit orders. Your wallet will ask you to sign a message. It costs nothing and moves nothing.';
const LOGIN_REJECTED = Object.freeze({
  code: 'auth_failed',
  message: 'The Jupiter login was cancelled. Nothing was sent.',
  retryable: true,
  nextAction: 'Try again and sign the login message.',
});

async function loginToJupiter({ auth, announce }) {
  const status = await earshotApi.ordersAuth({});
  if (status.authenticated) return;
  const connected = connectedWallet(auth);
  if (!connected) throw new ApiError(NOT_CONNECTED);
  announce(LOGIN_PROMPT);
  const signature = await signText(connected, status.challenge, LOGIN_REJECTED);
  await earshotApi.ordersAuth({ signature: encodeBase58(signature) });
}

export async function withOrderLogin(ctx, task) {
  try {
    return await task();
  } catch (err) {
    if (err?.envelope?.code !== 'auth_failed') throw err;
    await loginToJupiter(ctx);
    return task();
  }
}
