# Image credits

Every image Earshot shows, where it comes from and its license.

## Hero photo

| File | `client/public/images/mixing-desk.webp` (960 × 639, resized and re-encoded as WebP) |
|---|---|
| Original | "Fader tweaked on Mackie D8B Digital Mixer (2011-07-04 by hanmaili) pixabay - 225498.jpg" |
| Source | https://commons.wikimedia.org/wiki/File:Fader_tweaked_on_Mackie_D8B_Digital_Mixer_(2011-07-04_by_hanmaili)_pixabay_-_225498.jpg |
| Author | hanmaili (Pixabay 225498) |
| License | CC0 1.0 Public Domain Dedication — https://creativecommons.org/publicdomain/zero/1.0/ |
| Changes | Resized to 960 px wide and converted to WebP. Darkened and desaturated with a CSS filter in `styles.css`. No AI editing |

The photo is decorative (`alt=""`). It shows a mixing desk, the product's "hear the market" idea.

## Token logos

Token logos are not stored in this repo. They are the `image_url` that the CoinGecko API returns for each token, loaded at run time from CoinGecko's image CDN. The server only passes on `https` URLs from `coin-images.coingecko.com` or `assets.coingecko.com` (`server/src/core/tokenImage.js`); anything else becomes a letter monogram. Logos are trademarks of their projects and are shown only to identify the token. Data and images by CoinGecko API.
