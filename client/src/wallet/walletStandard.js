import { getWallets } from '@wallet-standard/app';

const SOLANA_MAINNET = 'solana:mainnet';
const CONNECT = 'standard:connect';
const DISCONNECT = 'standard:disconnect';
const SIGN_MESSAGE = 'solana:signMessage';
const SIGN_TRANSACTION = 'solana:signTransaction';

export function isUsableSolanaWallet(wallet) {
  return (
    wallet.chains.includes(SOLANA_MAINNET) &&
    CONNECT in wallet.features &&
    SIGN_MESSAGE in wallet.features
  );
}

export function listSolanaWallets(registry = getWallets()) {
  return registry.get().filter(isUsableSolanaWallet);
}

export function onWalletsChanged(callback, registry = getWallets()) {
  const offRegister = registry.on('register', callback);
  const offUnregister = registry.on('unregister', callback);
  return () => {
    offRegister();
    offUnregister();
  };
}

export async function connectWallet(wallet) {
  const { accounts } = await wallet.features[CONNECT].connect();
  const account = accounts.find((a) => a.chains.includes(SOLANA_MAINNET)) ?? accounts[0];
  if (!account) throw new Error('no_account');
  return account;
}

export async function signMessage(wallet, account, text) {
  const [result] = await wallet.features[SIGN_MESSAGE].signMessage({
    account,
    message: new TextEncoder().encode(text),
  });
  return Uint8Array.from(result.signature);
}

export async function disconnectWallet(wallet) {
  if (DISCONNECT in wallet.features) await wallet.features[DISCONNECT].disconnect();
}

export function canSignTransactions(wallet) {
  return SIGN_TRANSACTION in wallet.features;
}

export async function signTransaction(wallet, account, transaction) {
  const [result] = await wallet.features[SIGN_TRANSACTION].signTransaction({
    account,
    transaction,
    chain: SOLANA_MAINNET,
  });
  return result.signedTransaction;
}
