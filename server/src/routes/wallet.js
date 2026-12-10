import { Router } from 'express';
import { assertSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';

export const DEMO_WALLET_PARAM = 'demo';

export function walletRouter({ walletService, demoWalletAddress }) {
  const router = Router();

  router.get('/v1/wallet/:address', async (req, res) => {
    const isDemo = req.params.address === DEMO_WALLET_PARAM;
    if (isDemo && !demoWalletAddress) {
      throw new EarshotError('invalid_address', {
        message: 'The demo wallet is not set up on this server.',
        nextAction: 'Paste any Solana wallet address instead.',
      });
    }
    const address = assertSolanaAddress(isDemo ? demoWalletAddress : req.params.address);
    const wallet = await walletService.readWallet(address);
    res.set('Cache-Control', 'no-store');
    res.json({ ...wallet, isDemo });
  });

  return router;
}
