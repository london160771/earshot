import { Router } from 'express';
import { requireSession } from '../middleware/session.js';

export function ordersRouter({ orderService, triggerAuth }) {
  const router = Router();
  const noStore = (res) => res.set('Cache-Control', 'no-store');

  router.post('/v1/me/orders/auth', requireSession, async (req, res) => {
    const { wallet } = req.session;
    const signature = req.body?.signature;
    noStore(res);
    res.json(
      signature === undefined
        ? await triggerAuth.status(wallet)
        : await triggerAuth.verify(wallet, signature),
    );
  });

  router.get('/v1/me/orders', requireSession, async (req, res) => {
    noStore(res);
    res.json(await orderService.list({ wallet: req.session.wallet }));
  });

  router.post('/v1/me/orders', requireSession, async (req, res) => {
    const wallet = req.session.wallet;
    const body = req.body ?? {};
    noStore(res);
    if (body.signedTransaction !== undefined) {
      return res.json(
        await orderService.create({
          wallet,
          requestId: body.requestId,
          signedTransaction: body.signedTransaction,
        }),
      );
    }
    res.json(
      await orderService.draft({
        wallet,
        mintIn: body.mintIn,
        mintOut: body.mintOut,
        amountIn: body.amountIn,
        triggerMint: body.triggerMint,
        triggerPriceUsd: body.triggerPriceUsd,
      }),
    );
  });

  router.delete('/v1/me/orders', requireSession, async (req, res) => {
    const wallet = req.session.wallet;
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const body = req.body ?? {};
    noStore(res);
    if (body.signedTransaction !== undefined) {
      return res.json(
        await orderService.confirmCancel({
          wallet,
          id,
          cancelRequestId: body.cancelRequestId,
          signedTransaction: body.signedTransaction,
        }),
      );
    }
    res.json(await orderService.startCancel({ wallet, id }));
  });

  return router;
}
