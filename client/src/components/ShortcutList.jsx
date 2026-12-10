import { SHORTCUTS, spokenKey } from '../core/shortcuts.js';

export function ShortcutList() {
  return (
    <dl className="shortcut-list">
      {SHORTCUTS.map((s) => (
        <div key={s.key} className="shortcut-row">
          <dt>
            <kbd>{spokenKey(s.key)}</kbd>
          </dt>
          <dd>{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}
