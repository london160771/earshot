import { COINGECKO_ATTRIBUTION_URL } from '../config.js';

export function Footer() {
  return (
    <footer className="site-footer">
      <p>
        Data by <a href={COINGECKO_ATTRIBUTION_URL}>CoinGecko API</a>
      </p>
    </footer>
  );
}
