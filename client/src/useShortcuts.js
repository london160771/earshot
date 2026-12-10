import { useEffect, useRef } from 'react';
import { resolveShortcut } from './core/shortcuts.js';

export function useShortcuts(onShortcut) {
  const handlerRef = useRef(onShortcut);

  useEffect(() => {
    handlerRef.current = onShortcut;
  }, [onShortcut]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const shortcut = resolveShortcut(event);
      if (!shortcut) return;
      event.preventDefault();
      handlerRef.current(shortcut);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
