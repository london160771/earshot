import { useAnnouncer } from '../speech/announcerContext.js';

export function LastSaid() {
  const { lastSaid } = useAnnouncer();
  if (!lastSaid) return null;
  return (
    <p className="last-said">
      <span className="last-said-label">Last said: </span>
      {lastSaid}
    </p>
  );
}
