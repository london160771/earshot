import { isTokenWord, parseAmount, rangeIn, sentence, stripFiller } from './grammar.js';
import { takeNumber } from './numbers.js';

const CONTROL = Object.freeze({
  repeat: 'repeat',
  again: 'repeat',
  'say that again': 'repeat',
  slower: 'slower',
  'speak slower': 'slower',
  'slow down': 'slower',
  faster: 'faster',
  'speak faster': 'faster',
  'speed up': 'faster',
  stop: 'stop',
  pause: 'stop',
  quiet: 'stop',
  'be quiet': 'stop',
  cancel: 'cancel',
  'never mind': 'cancel',
  no: 'cancel',
  confirm: 'confirm',
  yes: 'confirm',
  'yes confirm': 'confirm',
  help: 'help',
  'what can i say': 'help',
});
const SWAP_VERBS = new Set(['swap', 'convert', 'trade', 'exchange']);
const INTO = new Set(['to', 'for', 'into']);
const TRIGGER_VERBS = new Set([
  'hits',
  'reaches',
  'gets',
  'goes',
  'drops',
  'falls',
  'rises',
  'climbs',
]);

const ok = (intent, slots = {}) => ({ status: 'ok', intent, slots });
const ask = (intent, missing, prompt) => ({ status: 'ask', intent, missing, prompt });

export function control(words) {
  const action = CONTROL[sentence(words)];
  return action ? ok(`control.${action}`) : null;
}

const CHOOSE_WORDS = new Set(['choose', 'pick', 'option', 'number']);

export function choose(words) {
  const [first, ...rest] = words;
  if (!CHOOSE_WORDS.has(first) || rest.length === 0) return null;
  const number = takeNumber(rest);
  if (!number || number.rest.length > 0 || !/^\d+$/.test(number.value)) return null;
  return ok('control.choose', { index: Number(number.value) });
}

export function car(words) {
  const text = sentence(words);
  if (/^(exit|leave|close|stop) (car|gym) mode$|^(car|gym) mode off$/.test(text))
    return ok('car.toggle', { on: false });
  if (/^((start|open|enter) )?(car|gym) mode( on)?$/.test(text))
    return ok('car.toggle', { on: true });
  return null;
}

export function brief(words) {
  const text = sentence(words);
  return /\b(morning brief|brief|earful)\b/.test(text) && !/\bcancel\b/.test(text)
    ? ok('brief.play')
    : null;
}

export function radio(words) {
  const text = sentence(words);
  if (!/\bradio\b/.test(text)) return null;
  if (/\b(off|stop)\b/.test(text)) return ok('radio.toggle', { on: false });
  const mode = /\bmarket\b/.test(text)
    ? 'market'
    : /\b(wallet|portfolio)\b/.test(text)
      ? 'wallet'
      : null;
  return ok('radio.toggle', { on: true, ...(mode ? { mode } : {}) });
}

export function alerts(words) {
  const text = sentence(words);
  if (!/\balerts?\b/.test(text)) return null;
  if (/\boff\b/.test(text)) return ok('alerts.toggle', { on: false });
  if (/\bon\b/.test(text)) return ok('alerts.toggle', { on: true });
  return null;
}

export function watch(words) {
  const text = sentence(words);
  const remove = text.match(/^(stop watching|unwatch|remove) (\S+)( from (my )?watchlist)?$/);
  if (remove) return ok('watch.remove', { token: remove[2] });
  const add = text.match(/^(watch|follow|track) (\S+)$/);
  if (add && isTokenWord(add[2])) return ok('watch.add', { token: add[2] });
  return null;
}

export function orders(words) {
  const text = sentence(words);
  const cancel = text.match(/^cancel order (\S+)$/);
  if (cancel) {
    const number = takeNumber([cancel[1]]);
    return number
      ? ok('order.cancel', { index: Number(number.value) })
      : ask('order.cancel', 'index', 'Say which order number to cancel.');
  }
  if (/^((read|list|hear|show) )?(my )?(open )?orders$/.test(text)) return ok('order.list');
  return null;
}

export function limitOrder(words) {
  const ifAt = words.indexOf('if');
  const side = words[0];
  if (ifAt === -1 || (side !== 'sell' && side !== 'buy')) return null;
  const head = words.slice(1, ifAt);
  const ownsAll = side === 'sell' && head[0] === 'my';
  const parsedAmount = ownsAll
    ? { amount: { kind: 'all' }, rest: head.slice(1) }
    : parseAmount(head);
  const tokenWords = parsedAmount ? parsedAmount.rest : head;
  const token = tokenWords.find(isTokenWord);
  const tail = words.slice(ifAt + 1).filter((w) => w !== 'it' && w !== 'to' && w !== 'price');
  const verbAt = tail.findIndex((w) => TRIGGER_VERBS.has(w));
  const price = verbAt === -1 ? null : takeNumber(tail.slice(verbAt + 1));
  if (!token) return ask('order.create', 'token', `Say which token to ${side}.`);
  if (!price)
    return ask('order.create', 'price', 'Say the price, for example: if it hits 3 dollars.');
  return ok('order.create', {
    side,
    token,
    triggerPriceUsd: price.value,
    amount: parsedAmount?.amount ?? null,
  });
}

export function swap(words) {
  const [verb, ...rest] = words;
  if (SWAP_VERBS.has(verb)) {
    const intoAt = rest.findIndex((w) => INTO.has(w));
    const head = intoAt === -1 ? rest : rest.slice(0, intoAt);
    const to = intoAt === -1 ? null : (rest.slice(intoAt + 1).find(isTokenWord) ?? null);
    const parsed = parseAmount(head);
    const from = (parsed ? parsed.rest : head).find(isTokenWord) ?? null;
    if (!parsed)
      return ask('swap.start', 'amount', 'Say the amount, for example: swap 1 SOL to USDC.');
    if (!from || !to)
      return ask('swap.start', 'token', 'Say both tokens, for example: swap 1 SOL to USDC.');
    return ok('swap.start', { amount: parsed.amount, from, to });
  }
  if (verb === 'buy') {
    const parsed = parseAmount(rest);
    if (!parsed || parsed.amount.kind !== 'usd')
      return ask(
        'swap.start',
        'amount',
        'Say how much to spend, for example: buy 10 dollars of WIF.',
      );
    const to = parsed.rest.find(isTokenWord);
    if (!to) return ask('swap.start', 'token', 'Say which token to buy.');
    return ok('swap.start', { amount: parsed.amount, from: null, to });
  }
  if (verb === 'sell') {
    const intoAt = rest.findIndex((w) => INTO.has(w));
    const head = intoAt === -1 ? rest : rest.slice(0, intoAt);
    const parsed = parseAmount(head);
    if (!parsed)
      return ask('swap.start', 'amount', 'Say how much to sell, for example: sell half my BONK.');
    const from = parsed.rest.find(isTokenWord);
    if (!from) return ask('swap.start', 'token', 'Say which token to sell.');
    const to = intoAt === -1 ? null : (rest.slice(intoAt + 1).find(isTokenWord) ?? null);
    return ok('swap.start', { amount: parsed.amount, from, to });
  }
  return null;
}

export function compare(words) {
  if (words[0] !== 'compare') return null;
  const tokens = stripFiller(words.slice(1)).filter(
    (w) => w !== 'and' && w !== 'with' && w !== 'versus' && w !== 'vs' && w !== 'to',
  );
  const [a, b] = tokens.filter(isTokenWord);
  if (!a || !b)
    return ask('chart.compare', 'token', 'Say two tokens, for example: compare SOL and JUP.');
  return ok('chart.compare', { token: a, compareWith: b, range: rangeIn(words) ?? 'week' });
}

export function chart(words) {
  if (!['play', 'chart', 'hear', 'show'].includes(words[0])) return null;
  const tokens = stripFiller(words.slice(1)).filter(isTokenWord);
  if (tokens.length === 0) return null;
  return ok('chart.play', { token: tokens[0], range: rangeIn(words) ?? 'week' });
}

export function wallet(words) {
  const text = sentence(words);
  const worth = text.match(/^(how much is|what is|whats|what) my (\S+) worth$/);
  if (worth && isTokenWord(worth[2])) return ok('wallet.read', { token: worth[2] });
  if (
    /^((read|hear|check|open) )?(my )?wallet$|^(whats|what|what is) in my wallet$|^what do i (have|own|hold)$/.test(
      text,
    )
  )
    return ok('wallet.read');
  return null;
}

const RWA_LIST =
  /^((read|list|hear|show|check) )?(the )?((tokenized )?stocks?|(real world|real-world) assets|rwas?|stocks and (real world )?assets)( list)?$/;
const RWA_CHECK = /^(check|tell me about|about|how is|hows) (\S+)$/;

export function rwa(words) {
  const text = sentence(words);
  if (RWA_LIST.test(text)) return ok('rwa.list');
  const check = text.match(RWA_CHECK);
  if (check && isTokenWord(check[2])) return ok('rwa.check', { token: check[2] });
  return null;
}
