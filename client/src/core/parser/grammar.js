import { isNumberWord, takeNumber } from './numbers.js';

export const RANGE_WORDS = Object.freeze({
  day: 'day',
  today: 'day',
  daily: 'day',
  week: 'week',
  weekly: 'week',
  month: 'month',
  monthly: 'month',
});
const FILLER = new Set([
  'the',
  'a',
  'an',
  'my',
  'of',
  'for',
  'this',
  'last',
  'past',
  'chart',
  'price',
  'please',
  'to',
  'me',
]);
const STOP_TOKENS = new Set([
  ...FILLER,
  'and',
  'with',
  'if',
  'it',
  'is',
  'worth',
  'how',
  'much',
  'what',
  'all',
  'half',
  'dollars',
]);

export function isTokenWord(word) {
  return (
    Boolean(word) &&
    !STOP_TOKENS.has(word) &&
    !isNumberWord(word) &&
    !(word in RANGE_WORDS) &&
    !/^\d/.test(word)
  );
}

export function stripFiller(words) {
  return words.filter((w) => !FILLER.has(w));
}

export function rangeIn(words) {
  const found = words.find((w) => w in RANGE_WORDS);
  return found ? RANGE_WORDS[found] : null;
}

export function parseAmount(words) {
  const [first, ...rest] = words[0] === 'my' ? words.slice(1) : words;
  if (first === 'half') return { amount: { kind: 'fraction', value: '0.5' }, rest: dropMy(rest) };
  if (first === 'all' || first === 'everything')
    return { amount: { kind: 'all' }, rest: dropMy(rest) };
  const number = takeNumber(words);
  if (!number) return null;
  if (number.rest[0] === 'dollars') {
    const after = number.rest.slice(1);
    const rest2 = after[0] === 'worth' ? after.slice(1) : after;
    return {
      amount: { kind: 'usd', value: number.value },
      rest: rest2[0] === 'of' ? rest2.slice(1) : rest2,
    };
  }
  return { amount: { kind: 'units', value: number.value }, rest: number.rest };
}

function dropMy(words) {
  return words[0] === 'my' || words[0] === 'of' ? dropMy(words.slice(1)) : words;
}

export function sentence(words) {
  return words.join(' ');
}
