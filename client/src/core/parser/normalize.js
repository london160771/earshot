const MINT_LIKE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function cleanWord(word) {
  if (MINT_LIKE.test(word)) return [word];
  return word
    .toLowerCase()
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/^\$(\d+(?:\.\d+)?)$/, '$1 dollars')
    .replace(/['’]s$/, '')
    .replace(/[^a-z0-9.$\s]/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .replace(/\bdollar\b/g, 'dollars')
    .replace(/\bbucks?\b/g, 'dollars')
    .split(/\s+/)
    .filter(Boolean);
}

export function normalizeCommand(text) {
  const words = String(text ?? '')
    .trim()
    .split(/\s+/)
    .flatMap(cleanWord);
  const joined = [];
  for (let i = 0; i < words.length; i += 1) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (pair === 'usd c') {
      joined.push('usdc');
      i += 1;
    } else joined.push(words[i]);
  }
  return joined;
}
