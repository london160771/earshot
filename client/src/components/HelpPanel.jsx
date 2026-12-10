import { useEffect, useRef } from 'react';
import { ShortcutList } from './ShortcutList.jsx';

export function HelpPanel({ onClose }) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="help-panel" aria-labelledby="help-heading">
      <h2 id="help-heading" tabIndex={-1} ref={headingRef}>
        Keyboard shortcuts
      </h2>
      <ShortcutList />
      <button type="button" onClick={onClose}>
        Close shortcuts
      </button>
    </section>
  );
}
