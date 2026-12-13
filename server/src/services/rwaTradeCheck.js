import { RWA_RISKS, poolSharePct, tradeRisks } from '../core/rwaRisk.js';
import { rwaAssetByMint } from '../rwaAssets.js';

const UNKNOWN = Object.freeze([RWA_RISKS.gapUnknown, RWA_RISKS.liquidityUnknown]);

async function known(rwa, mint) {
  if (rwaAssetByMint(mint)) return true;
  return rwa.isKnown ? rwa.isKnown(mint) : false;
}

async function targetOf(rwa, mintIn, mintOut) {
  if (await known(rwa, mintOut)) return { mint: mintOut, side: 'buy' };
  if (await known(rwa, mintIn)) return { mint: mintIn, side: 'sell' };
  return null;
}

async function detailOrNull(rwa, mint) {
  try {
    return await rwa.detail(mint);
  } catch {
    return null;
  }
}

function safer(listedVersion) {
  if (!listedVersion) return null;
  const { mint, name, symbol, issuer, liquidityUsd, gapPct } = listedVersion;
  return { mint, name, symbol, issuer, liquidityUsd, gapPct };
}

export async function rwaTradeCheck({ rwa, mintIn, mintOut, tradeUsd }) {
  if (!rwa) return null;
  const target = await targetOf(rwa, mintIn, mintOut);
  if (!target) return null;
  const curated = rwaAssetByMint(target.mint);
  const detail = await detailOrNull(rwa, target.mint);
  const asset = detail?.asset ?? null;
  const topPool = detail?.topPool ?? null;
  const sharePct = poolSharePct(tradeUsd, topPool?.reserveUsd ?? null);
  const risks = [...(asset?.risks ?? UNKNOWN), ...tradeRisks({ sharePct })];
  return {
    mint: target.mint,
    side: target.side,
    name: asset?.name ?? curated?.name ?? 'This asset',
    symbol: asset?.symbol ?? curated?.symbol ?? null,
    kind: asset?.kind ?? curated?.kind ?? null,
    issuer: asset?.issuer ?? curated?.issuer ?? 'an unknown issuer',
    listed: Boolean(curated),
    priceUsd: asset?.priceUsd ?? null,
    referenceUsd: asset?.referenceUsd ?? null,
    gapPct: asset?.gapPct ?? null,
    gapWarning: asset?.gapWarning ?? false,
    liquidityUsd: asset?.liquidityUsd ?? null,
    topPool,
    tradeSharePct: sharePct,
    usMarketOpen: detail?.usMarketOpen ?? null,
    listedVersion: safer(detail?.listedVersion),
    risks,
    needsExtraConfirm: risks.length > 0,
  };
}
