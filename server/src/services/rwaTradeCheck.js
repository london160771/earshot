import { poolSharePct, tradeRisks } from '../core/rwaRisk.js';
import { rwaAssetByMint } from '../rwaAssets.js';

const UNKNOWN_DETAIL = Object.freeze({ asset: null, topPool: null, usMarketOpen: null });

function curatedMint(mintIn, mintOut) {
  if (rwaAssetByMint(mintOut)) return { mint: mintOut, side: 'buy' };
  if (rwaAssetByMint(mintIn)) return { mint: mintIn, side: 'sell' };
  return null;
}

async function detailOrUnknown(rwa, mint) {
  try {
    return await rwa.detail(mint);
  } catch {
    return UNKNOWN_DETAIL;
  }
}

export async function rwaTradeCheck({ rwa, mintIn, mintOut, tradeUsd }) {
  const target = curatedMint(mintIn, mintOut);
  if (!target || !rwa) return null;
  const curated = rwaAssetByMint(target.mint);
  const { asset, topPool, usMarketOpen } = await detailOrUnknown(rwa, target.mint);
  const sharePct = poolSharePct(tradeUsd, topPool?.reserveUsd ?? null);
  const risks = [
    ...(asset?.risks ?? ['gap_unknown', 'liquidity_unknown']),
    ...tradeRisks({ sharePct }),
  ];
  return {
    mint: target.mint,
    side: target.side,
    name: curated.name,
    symbol: curated.symbol,
    kind: curated.kind,
    issuer: curated.issuer,
    priceUsd: asset?.priceUsd ?? null,
    referenceUsd: asset?.referenceUsd ?? null,
    gapPct: asset?.gapPct ?? null,
    gapWarning: asset?.gapWarning ?? false,
    liquidityUsd: asset?.liquidityUsd ?? null,
    topPool,
    tradeSharePct: sharePct,
    usMarketOpen,
    risks,
    needsExtraConfirm: risks.length > 0,
  };
}
