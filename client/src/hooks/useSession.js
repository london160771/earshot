import { useCallback, useEffect, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import { encodeBase58 } from '../core/base58.js';
import {
  connectWallet,
  disconnectWallet,
  listSolanaWallets,
  onWalletsChanged,
  signMessage,
} from '../wallet/walletStandard.js';

const NO_WALLET =
  'No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, or use Try it to listen without one.';
const REJECTED = 'Sign-in was cancelled in your wallet. Nothing was signed.';
const NO_ACCOUNT =
  'Your wallet did not share a Solana account. Unlock it, pick a Solana account and try again.';
const WAITING_FOR_SIGNATURE =
  'Check your wallet: sign the Earshot sign-in message. It is not a transaction.';
const USER_REJECTED_CODE = 4001;
const REJECTION_WORDS = /reject|denied|declined|cancel/i;

function walletErrorText(err) {
  if (err instanceof ApiError) return spokenError(err.envelope);
  if (err?.message === 'no_account') return NO_ACCOUNT;
  if (err?.code === USER_REJECTED_CODE || REJECTION_WORDS.test(err?.message ?? '')) return REJECTED;
  const detail = err?.message ? ` The wallet said: ${err.message}` : '';
  return `Sign-in failed in your wallet.${detail}`;
}

export function useSession({ announce, onProfile }) {
  const [wallets, setWallets] = useState(() => listSolanaWallets());
  const [session, setSession] = useState(null);
  const [connected, setConnected] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => onWalletsChanged(() => setWallets(listSolanaWallets())), []);

  useEffect(() => {
    earshotApi
      .getProfile()
      .then((profile) => {
        setSession({ wallet: profile.wallet });
        onProfile(profile);
      })
      .catch(() => setSession(null));
  }, [onProfile]);

  const signInWith = useCallback(
    async (wallet) => {
      setChoosing(false);
      setStatus({ kind: 'working', text: `Connecting to ${wallet.name}…` });
      let account;
      try {
        account = await connectWallet(wallet);
        setConnected({ wallet, account, address: account.address });
        const challenge = await earshotApi.getChallenge(account.address);
        setStatus({ kind: 'working', text: WAITING_FOR_SIGNATURE });
        const signature = await signMessage(wallet, account, challenge.message);
        await earshotApi.verify({
          wallet: account.address,
          nonce: challenge.nonce,
          signature: encodeBase58(signature),
        });
        const profile = await earshotApi.getProfile();
        setSession({ wallet: profile.wallet });
        onProfile(profile);
        setStatus(null);
        announce(`Signed in with ${wallet.name}.`);
      } catch (err) {
        const text = walletErrorText(err);
        setStatus({ kind: 'error', text });
        announce(text, { assertive: true });
      }
    },
    [announce, onProfile],
  );

  const startSignIn = useCallback(() => {
    if (wallets.length === 0) {
      setStatus({ kind: 'error', text: NO_WALLET });
      return announce(NO_WALLET);
    }
    if (wallets.length === 1) return signInWith(wallets[0]);
    setChoosing(true);
    announce(`Choose a wallet: ${wallets.map((w) => w.name).join(', ')}.`);
  }, [wallets, announce, signInWith]);

  const signOut = useCallback(async () => {
    try {
      await earshotApi.signOut();
    } catch (err) {
      announce(spokenError(err.envelope));
      return;
    }
    if (connected) await disconnectWallet(connected.wallet).catch(() => null);
    setSession(null);
    setConnected(null);
    announce('Signed out.');
  }, [announce, connected]);

  return {
    wallets,
    session,
    connectedAddress: connected?.address ?? null,
    connected,
    choosing,
    status,
    cancelChoosing: () => setChoosing(false),
    startSignIn,
    signInWith,
    signOut,
  };
}
