import { useCallback, useEffect, useRef, useState } from 'react';

export function useSidebar(path) {
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === path;
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  const close = useCallback(() => setOpenOn(null), []);
  const toggle = useCallback(
    () => setOpenOn((current) => (current === path ? null : path)),
    [path],
  );

  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.querySelector('a')?.focus();
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpenOn(null);
      buttonRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  return { open, toggle, close, buttonRef, panelRef };
}
