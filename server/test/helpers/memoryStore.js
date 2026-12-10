export function createMemoryStore() {
  const challenges = new Map();
  const sessions = new Map();
  const users = new Map();
  const profiles = new Map();
  const watchlists = [];
  return {
    data: { challenges, sessions, users, profiles, watchlists },
    challenges: {
      async create(record) {
        challenges.set(record.nonce, { ...record, used: false });
      },
      async consume(nonce, now) {
        const record = challenges.get(nonce);
        if (!record || record.used || record.expiresAt <= now) return null;
        record.used = true;
        return { ...record };
      },
    },
    sessions: {
      async create(record) {
        sessions.set(record.tokenHash, { ...record });
      },
      async find(tokenHash, now) {
        const record = sessions.get(tokenHash);
        return record && record.expiresAt > now ? { ...record } : null;
      },
      async remove(tokenHash) {
        sessions.delete(tokenHash);
      },
    },
    users: {
      async touch(wallet, now) {
        users.set(wallet, {
          wallet,
          createdAt: users.get(wallet)?.createdAt ?? now,
          lastSeenAt: now,
        });
      },
    },
    watchlists: {
      async list(wallet) {
        return watchlists
          .filter((w) => w.wallet === wallet)
          .map((w) => ({
            mint: w.mint,
            symbol: w.symbol,
            name: w.name,
            soundId: w.soundId,
            addedAt: w.addedAt,
          }));
      },
      async add(record) {
        if (!watchlists.some((w) => w.wallet === record.wallet && w.mint === record.mint)) {
          watchlists.push({ ...record });
        }
      },
      async remove(wallet, mint) {
        const index = watchlists.findIndex((w) => w.wallet === wallet && w.mint === mint);
        if (index !== -1) watchlists.splice(index, 1);
      },
    },
    profiles: {
      async get(wallet) {
        return profiles.get(wallet) ?? null;
      },
      async put(wallet, settings, now) {
        const next = { createdAt: now, ...profiles.get(wallet), ...settings, wallet };
        profiles.set(wallet, next);
        return { ...next };
      },
    },
  };
}
