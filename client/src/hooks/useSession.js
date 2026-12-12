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
import {
  detectPlatform,
  isMobile,
  isMobileWalletAdapter,
  walletBrowseLinks,
  walletLabel,
} from '../wallet/mobilePlatform.js';

const NO_WALLET =
  'No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, or use Try it to listen without one.';
const NO_WALLET_ON_PHONE =
  'No wallet in this browser. Open Earshot in your wallet app to sign in, or use Try it to listen without one.';
const TAP_TO_SIGN =
  'Connected. Press Sign the message to open your wallet again and sign. It is not a transaction.';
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
  const [walletLinks, setWalletLinks] = useState(null);
  const [pendingSign, setPendingSign] = useState(null);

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

  const fail = useCallback(
    (err) => {
      const text = walletErrorText(err);
      setStatus({ kind: 'error', text });
      announce(text, { assertive: true });
    },
    [announce],
  );

  const finishSignIn = useCallback(
    async ({ wallet, account, challenge }) => {
      setPendingSign(null);
      try {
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
        announce(`Signed in with ${walletLabel(wallet)}.`);
      } catch (err) {
        fail(err);
      }
    },
    [announce, onProfile, fail],
  );

  const signInWith = useCallback(
    async (wallet) => {
      setChoosing(false);
      setWalletLinks(null);
      setPendingSign(null);
      setStatus({ kind: 'working', text: `Connecting to ${walletLabel(wallet)}…` });
      try {
        const account = await connectWallet(wallet);
        setConnected({ wallet, account, address: account.address });
        const challenge = await earshotApi.getChallenge(account.address);
        if (!isMobileWalletAdapter(wallet)) return finishSignIn({ wallet, account, challenge });
        setPendingSign({ wallet, account, challenge });
        setStatus({ kind: 'working', text: TAP_TO_SIGN });
        announce(TAP_TO_SIGN);
      } catch (err) {
        fail(err);
      }
    },
    [announce, finishSignIn, fail],
  );

  const signPending = useCallback(() => {
    if (pendingSign) finishSignIn(pendingSign);
  }, [pendingSign, finishSignIn]);

  const startSignIn = useCallback(() => {
    if (wallets.length === 0) {
      if (isMobile(detectPlatform(navigator))) {
        setWalletLinks(walletBrowseLinks(window.location.href, window.location.origin));
        setStatus({ kind: 'error', text: NO_WALLET_ON_PHONE });
        return announce(NO_WALLET_ON_PHONE);
      }
      setStatus({ kind: 'error', text: NO_WALLET });
      return announce(NO_WALLET);
    }
    if (wallets.length === 1) return signInWith(wallets[0]);
    setChoosing(true);
    announce(`Choose a wallet: ${wallets.map(walletLabel).join(', ')}.`);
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
    walletLinks,
    pendingSign: Boolean(pendingSign),
    signPending,
    cancelChoosing: () => setChoosing(false),
    startSignIn,
    signInWith,
    signOut,
  };
}
