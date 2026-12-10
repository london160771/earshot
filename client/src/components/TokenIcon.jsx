import { useState } from 'react';
import { tokenName } from '../core/summary/speakable.js';

export function TokenIcon({ token, size = 'md' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = token.imageUrl && token.imageUrl !== failedUrl ? token.imageUrl : null;
  const className = `token-icon token-icon-${size}`;
  if (!url) {
    return (
      <span className={`${className} token-monogram`} aria-hidden="true">
        {tokenName(token).slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      className={className}
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
    />
  );
}
