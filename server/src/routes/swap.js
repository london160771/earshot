import { Router } from 'express';
import { assertSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';
import { requireSession } from '../middleware/session.js';
import { DEMO_WALLET_PARAM } from './wallet.js';

function readOnlyWallet(address, demoWalletAddress) {
  if (address === DEMO_WALLET_PARAM) {
    if (!demoWalletAddress) {
      throw new EarshotError('invalid_address', {
        message: 'The demo wallet is not set up on this server.',
      });
    }
    return demoWalletAddress;
  }
  return assertSolanaAddress(address);
}

function sessionWallet(req) {
  requireSession(req, null, () => {});
  return req.session.wallet;
}

export function swapRouter({ swapService, demoWalletAddress }) {
  const router = Router();

  router.post('/v1/swap/quote', async (req, res) => {
    const { address, mintIn, mintOut, amountIn } = req.body ?? {};
    const readOnly = address !== undefined;
    const wallet = readOnly ? readOnlyWallet(address, demoWalletAddress) : sessionWallet(req);
    res.set('Cache-Control', 'no-store');
    res.json(await swapService.quote({ wallet, readOnly, mintIn, mintOut, amountIn }));
  });

  router.post('/v1/swap/execute', requireSession, async (req, res) => {
    const { requestId, signedTransaction } = req.body ?? {};
    const result = await swapService.execute({
      wallet: req.session.wallet,
      requestId,
      signedTransaction,
    });
    res.set('Cache-Control', 'no-store');
    res.json(result);
  });

  return router;
}
