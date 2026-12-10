import { useApp } from '../appContext.js';

export function BriefPanel() {
  const { brief } = useApp();
  return (
    <section aria-labelledby="brief-heading" className="panel">
      <h2 id="brief-heading">Morning Earful</h2>
      <p>A spoken brief under a minute: your wallet, your watchlist and the top Solana movers.</p>
      <button type="button" onClick={brief.play} aria-keyshortcuts="b">
        Play Morning Earful (B)
      </button>
      {brief.last && <p>{brief.last.text}</p>}
      {brief.last?.streak && (
        <p className="status-note">
          Streak: {brief.last.streak.days} {brief.last.streak.days === 1 ? 'day' : 'days'}
        </p>
      )}
    </section>
  );
}
