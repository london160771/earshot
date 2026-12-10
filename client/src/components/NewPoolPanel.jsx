import { useApp } from '../appContext.js';
import { RADAR, poolLabel, speakAge } from '../core/newPools/poolText.js';
import { speakUsd } from '../core/summary/speakable.js';
import { TokenIcon } from './TokenIcon.jsx';

export function NewPoolPanel() {
  const { newPools } = useApp();
  return (
    <section aria-labelledby="new-pools-heading" className="panel">
      <h2 id="new-pools-heading">New pool radar</h2>
      <p className="hint">
        Hear new Solana pools as they appear. New pools are very risky. Earshot never buys from
        here.
      </p>
      <div className="button-row">
        <button type="button" onClick={newPools.toggle} aria-pressed={newPools.on}>
          New pool radar
        </button>
        <button type="button" onClick={newPools.hear}>
          Read newest pools
        </button>
      </div>
      {newPools.pools.length > 0 && (
        <ul className="pool-list" aria-label="Newest Solana pools">
          {newPools.pools.slice(0, RADAR.listedMax).map((p) => (
            <li key={p.pool}>
              <TokenIcon token={p} />
              <span>
                {poolLabel(p)}:{' '}
                {p.liquidityUsd === null
                  ? 'liquidity unknown'
                  : `${speakUsd(p.liquidityUsd)} liquidity`}
                , {speakAge(p.createdAt, newPools.checkedAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
