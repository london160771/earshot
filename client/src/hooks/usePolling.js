import { useEffect, useRef } from 'react';

export function usePolling(task, { enabled, intervalMs, key }) {
  const taskRef = useRef(task);

  useEffect(() => {
    taskRef.current = task;
  }, [task]);

  useEffect(() => {
    if (!enabled) return undefined;
    const run = () => taskRef.current().catch(() => null);
    run();
    const timer = setInterval(run, intervalMs);
    return () => clearInterval(timer);
  }, [enabled, intervalMs, key]);
}
