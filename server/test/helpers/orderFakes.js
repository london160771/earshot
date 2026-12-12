import { CANCEL_MESSAGE } from './messageBuilder.js';
import { transactionBase64 } from './swapFakes.js';

export const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

export function fakeTrigger({
  craft,
  create,
  history,
  cancel,
  expiresAt = '2030-01-01T00:00:00.000Z',
} = {}) {
  const calls = [];
  const record =
    (name) =>
    (...args) => {
      calls.push({ name, args });
    };
  return {
    calls,
    async challenge(wallet) {
      record('challenge')(wallet);
      return { type: 'message', challenge: `Sign this message for ${wallet}` };
    },
    async verify(wallet, signature) {
      record('verify')(wallet, signature);
      return {
        accessToken: `access-${wallet}`,
        refreshToken: `refresh-${wallet}`,
        expiresAt,
        tokenType: 'Bearer',
      };
    },
    async refresh(token) {
      record('refresh')(token);
      throw Object.assign(new Error('expired'), { code: 'auth_failed' });
    },
    async ensureVault(token) {
      record('ensureVault')(token);
      return { vaultPubkey: 'vault' };
    },
    async craftDeposit(token, body) {
      record('craftDeposit')(token, body);
      if (craft instanceof Error) throw craft;
      return craft ?? { requestId: 'dep-1', transaction: transactionBase64() };
    },
    async createOrder(token, body) {
      record('createOrder')(token, body);
      if (create instanceof Error) throw create;
      return create ?? { id: 'order-1', txSignature: 'depositSig', depositConfirmed: true };
    },
    async history(token) {
      record('history')(token);
      return history ?? { orders: [] };
    },
    async cancel(token, id) {
      record('cancel')(token, id);
      return (
        cancel ?? {
          id,
          transaction: transactionBase64({ message: CANCEL_MESSAGE }),
          requestId: 'can-1',
        }
      );
    },
    async confirmCancel(token, id, body) {
      record('confirmCancel')(token, id, body);
      return { id, txSignature: 'withdrawSig' };
    },
  };
}
