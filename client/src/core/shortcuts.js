export const SHORTCUTS = Object.freeze([
  { key: 'w', action: 'wallet.read', label: 'Hear your wallet' },
  { key: 'c', action: 'chart.play', label: 'Play a chart' },
  { key: 's', action: 'swap.start', label: 'Start a swap' },
  { key: 'l', action: 'order.create', label: 'Create a limit order' },
  { key: 'o', action: 'order.list', label: 'Hear your orders' },
  { key: 'a', action: 'watch.add', label: 'Watch a token' },
  { key: 'r', action: 'radio.toggle', label: 'Market Radio on or off' },
  { key: 'b', action: 'brief.play', label: 'Play the Morning Earful' },
  { key: 'm', action: 'car.toggle', label: 'Car and gym mode' },
  { key: 'k', action: 'wallet.connect', label: 'Connect or sign in with your wallet' },
  { key: '?', action: 'help.toggle', label: 'Hear the shortcut list' },
  { key: 'Escape', action: 'control.stop', label: 'Stop speech, cancel, or close' },
]);

const TYPING_TAGS = new Set(['TEXTAREA', 'SELECT']);
const NON_TYPING_INPUTS = new Set(['radio', 'checkbox', 'range', 'button', 'submit', 'reset']);

function isTypingTarget(target) {
  if (!target) return false;
  if (target.isContentEditable || TYPING_TAGS.has(target.tagName)) return true;
  return target.tagName === 'INPUT' && !NON_TYPING_INPUTS.has(target.type);
}
const BY_KEY = new Map(SHORTCUTS.map((s) => [s.key, s]));

export function resolveShortcut({ key, ctrlKey, metaKey, altKey, target }) {
  if (ctrlKey || metaKey || altKey) return null;
  if (isTypingTarget(target) && key !== 'Escape') return null;
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  return BY_KEY.get(normalized) ?? null;
}

export function shortcutHelpText() {
  const lines = SHORTCUTS.map((s) => `${spokenKey(s.key)}: ${s.label}.`);
  return `Shortcuts. ${lines.join(' ')}`;
}

export function spokenKey(key) {
  if (key === '?') return 'Question mark';
  if (key === 'Escape') return 'Escape';
  return key.toUpperCase();
}
