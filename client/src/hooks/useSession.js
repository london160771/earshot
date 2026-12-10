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

export function useSession({ announce, onProfile }) {
  const [wallets, setWallets] = useState(() => listSolanaWallets());
  const [session, setSession] = useState(null);
  const [connected, setConnected] = useState(null);
  const [choosing, setChoosing] = useState(false);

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
      let account;
      try {
        account = await connectWallet(wallet);
        setConnected({ wallet, account, address: account.address });
        const challenge = await earshotApi.getChallenge(account.address);
        const signature = await signMessage(wallet, account, challenge.message);
        await earshotApi.verify({
          wallet: account.address,
          nonce: challenge.nonce,
          signature: encodeBase58(signature),
        });
        const profile = await earshotApi.getProfile();
        setSession({ wallet: profile.wallet });
        onProfile(profile);
        announce(`Signed in with ${wallet.name}.`);
      } catch (err) {
        announce(err instanceof ApiError ? spokenError(err.envelope) : REJECTED, {
          assertive: true,
        });
      }
    },
    [announce, onProfile],
  );

  const startSignIn = useCallback(() => {
    if (wallets.length === 0) return announce(NO_WALLET);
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
    cancelChoosing: () => setChoosing(false),
    startSignIn,
    signInWith,
    signOut,
  };
}
