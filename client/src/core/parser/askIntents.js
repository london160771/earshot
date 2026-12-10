import { sentence } from './grammar.js';

const ok = (intent, slots = {}) => ({ status: 'ok', intent, slots });

const QUESTION_WORDS = new Set([
  'what',
  'which',
  'how',
  'did',
  'when',
  'why',
  'who',
  'where',
  'do',
  'is',
  'whats',
]);

export function walletQuestion(words) {
  const text = sentence(words);
  if (
    /\b(swap|swapped|swaps|trade|traded|trades)\b/.test(text) &&
    /^(what|which|did|show|read|list)\b|\bmy (swaps|trades)\b/.test(text)
  )
    return ok('ask.swaps', { day: /\byesterday\b/.test(text) ? 'yesterday' : 'today' });
  const ranking = /\b(best|top|worst)\b.*\b(token|tokens|coin|coins|performer|holding|one)\b/.exec(
    text,
  );
  if (ranking && /\bmy\b/.test(text)) {
    const period = /\b(today|day|24 hours)\b/.test(text) ? 'day' : 'week';
    return ok('ask.ranking', { which: ranking[1] === 'worst' ? 'worst' : 'best', period });
  }
  if (/\b(biggest|largest) (holding|token|position|bag)\b/.test(text)) return ok('ask.largest');
  return null;
}

export function newPools(words) {
  const text = sentence(words);
  if (/^(new )?pool radar (off|stop)$|^(stop|turn off) (the )?(new )?pool radar$/.test(text))
    return ok('pools.toggle', { on: false });
  if (/^(new )?pool radar( on)?$|^(start|turn on) (the )?(new )?pool radar$/.test(text))
    return ok('pools.toggle', { on: true });
  if (/^((read|hear|any|show|what are) )?(the |me )?(newest |new )pools$/.test(text))
    return ok('pools.read');
  return null;
}

export function question(words) {
  return QUESTION_WORDS.has(words[0]) ? ok('ask.unknown') : null;
}

export function share(words) {
  const text = sentence(words);
  if (/^(save|share|download) (the )?(cover|card|cover card|image|picture)$/.test(text))
    return ok('share.cover');
  if (/^(save|share|download) (the |this )?(sound|melody|tune|chart sound)$/.test(text))
    return ok('share.sound');
  return null;
}
