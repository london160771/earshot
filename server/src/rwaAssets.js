export const RWA_KINDS = Object.freeze({
  stock: 'stock',
  etf: 'etf',
  commodity: 'commodity',
  treasury: 'treasury',
});

export const REFERENCE_SOURCES = Object.freeze({ rwa: 'rwa', coin: 'coin' });

export const RWA_ASSETS = Object.freeze(
  [
    {
      mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
      name: 'NVIDIA',
      symbol: 'NVDAx',
      kind: RWA_KINDS.stock,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'nvidia',
      aliases: ['nvidia', 'nvda', 'nvdax'],
    },
    {
      mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
      name: 'Tesla',
      symbol: 'TSLAx',
      kind: RWA_KINDS.stock,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'tesla',
      aliases: ['tesla', 'tsla', 'tslax'],
    },
    {
      mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
      name: 'Apple',
      symbol: 'AAPLx',
      kind: RWA_KINDS.stock,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'apple',
      aliases: ['apple', 'aapl', 'aaplx'],
    },
    {
      mint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN',
      name: 'Alphabet',
      symbol: 'GOOGLx',
      kind: RWA_KINDS.stock,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'alphabet-class-a',
      aliases: ['alphabet', 'google', 'googl', 'googlx'],
    },
    {
      mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
      name: 'S&P 500 fund',
      symbol: 'SPYx',
      kind: RWA_KINDS.etf,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'spdr-s-p-500-etf-trust',
      aliases: ['spy', 'spyx', 'sp500', 's&p', 'snp'],
    },
    {
      mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ',
      name: 'Nasdaq 100 fund',
      symbol: 'QQQx',
      kind: RWA_KINDS.etf,
      issuer: 'xStocks',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'invesco-qqq-etf',
      aliases: ['qqq', 'qqqx', 'nasdaq'],
    },
    {
      mint: 'AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P',
      name: 'Gold',
      symbol: 'XAUt0',
      kind: RWA_KINDS.commodity,
      issuer: 'Tether',
      referenceSource: REFERENCE_SOURCES.rwa,
      referenceId: 'gold',
      aliases: ['gold', 'xaut', 'xaut0'],
    },
    {
      mint: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
      name: 'US Treasuries (USDY)',
      symbol: 'USDY',
      kind: RWA_KINDS.treasury,
      issuer: 'Ondo',
      referenceSource: REFERENCE_SOURCES.coin,
      referenceId: 'ondo-us-dollar-yield',
      aliases: ['usdy', 'treasury', 'treasuries', 'ondo'],
    },
  ].map((asset) => Object.freeze({ ...asset, aliases: Object.freeze(asset.aliases) })),
);

const BY_MINT = new Map(RWA_ASSETS.map((asset) => [asset.mint, asset]));
const BY_ALIAS = new Map(RWA_ASSETS.flatMap((asset) => asset.aliases.map((a) => [a, asset])));

export function rwaAssetByMint(mint) {
  return BY_MINT.get(mint) ?? null;
}

export function rwaAssetByName(text) {
  const key = String(text ?? '')
    .trim()
    .toLowerCase();
  return BY_ALIAS.get(key) ?? null;
}
