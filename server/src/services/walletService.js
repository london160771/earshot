import { formatUnits } from '../core/units.js';
import { SOL_DECIMALS, WSOL_MINT } from '../providers/solana.js';
import { rwaAssetByMint } from '../rwaAssets.js';

export const MAX_PRICED_TOKENS = 90;
const MS_PER_SECOND = 1000;

function valueUsd(amount, decimals, priceUsd) {
  if (priceUsd === null) return null;
  return Number(formatUnits(amount, decimals)) * priceUsd;
}

export function createWalletService({ solana, coingecko, now = Date.now }) {
  async function safely(promise) {
    try {
      return { ok: true, value: await promise };
    } catch {
      return { ok: false, value: {} };
    }
  }

  return {
    async readWallet(address) {
      const { lamports, tokens } = await solana.getHoldings(address);
      const raw = [
        { mint: WSOL_MINT, amount: lamports, decimals: SOL_DECIMALS, native: true },
        ...tokens.map((t) => ({ ...t, native: false })),
      ].filter((h) => !h.native || BigInt(h.amount) > 0n);

      const lookup = [...new Set(raw.map((h) => h.mint))].slice(0, MAX_PRICED_TOKENS);
      const [prices, metadata] = await Promise.all([
        safely(coingecko.getPrices(lookup)),
        safely(coingecko.getMetadata(lookup)),
      ]);

      const holdings = raw.map((h) => {
        const price = prices.value[h.mint] ?? null;
        const meta = metadata.value[h.mint] ?? null;
        const priceUsd = price?.priceUsd ?? null;
        return {
          mint: h.mint,
          native: h.native,
          symbol: h.native ? 'SOL' : (meta?.symbol ?? null),
          name: h.native ? 'Solana' : (meta?.name ?? null),
          imageUrl: meta?.imageUrl ?? null,
          amount: h.amount,
          decimals: h.decimals,
          uiAmount: formatUnits(h.amount, h.decimals),
          priceUsd,
          change24hPct: priceUsd === null ? null : (price?.change24hPct ?? null),
          priceAgeSeconds:
            priceUsd === null ? null : Math.round((now() - price.fetchedAt) / MS_PER_SECOND),
          valueUsd: valueUsd(h.amount, h.decimals, priceUsd),
          assetKind: rwaAssetByMint(h.mint)?.kind ?? null,
        };
      });

      holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));
      const priced = holdings.filter((h) => h.valueUsd !== null);

      return {
        address,
        asOf: new Date(now()).toISOString(),
        pricing: prices.ok ? 'ok' : 'unavailable',
        totalUsd: priced.reduce((sum, h) => sum + h.valueUsd, 0),
        pricedCount: priced.length,
        holdings,
        priceSource: 'CoinGecko',
      };
    },
  };
}
