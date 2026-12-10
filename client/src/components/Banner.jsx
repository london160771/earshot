export const BANNER_TEXT = Object.freeze({
  real: 'REAL · SOLANA MAINNET',
  tryIt: 'TRY IT · READ-ONLY',
});

export function Banner({ tryMode }) {
  return (
    <p className={tryMode ? 'banner banner-try' : 'banner banner-real'}>
      {tryMode ? BANNER_TEXT.tryIt : BANNER_TEXT.real}
    </p>
  );
}
