import { MongoClient } from 'mongodb';

const SERVER_SELECTION_TIMEOUT_MS = 5000;

export function createMongoStore(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
  const db = client.db();
  const challenges = db.collection('challenges');
  const sessions = db.collection('sessions');
  const users = db.collection('users');
  const profiles = db.collection('profiles');
  const watchlists = db.collection('watchlists');
  const orders = db.collection('orders');
  const briefs = db.collection('briefs');
  const swaps = db.collection('swaps');

  return {
    async init() {
      await Promise.all([
        challenges.createIndex({ nonce: 1 }, { unique: true }),
        challenges.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        sessions.createIndex({ tokenHash: 1 }, { unique: true }),
        sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        users.createIndex({ wallet: 1 }, { unique: true }),
        profiles.createIndex({ wallet: 1 }, { unique: true }),
        watchlists.createIndex({ wallet: 1, mint: 1 }, { unique: true }),
        orders.createIndex({ orderId: 1 }, { unique: true }),
        orders.createIndex({ wallet: 1, createdAt: -1 }),
        briefs.createIndex({ wallet: 1, date: 1 }, { unique: true }),
        swaps.createIndex({ signature: 1 }, { unique: true }),
        swaps.createIndex({ wallet: 1, at: -1 }),
      ]);
    },
    async ping() {
      await db.command({ ping: 1 });
      return true;
    },
    async close() {
      await client.close();
    },
    challenges: {
      async create(record) {
        await challenges.insertOne({ ...record, used: false });
      },
      async consume(nonce, now) {
        return challenges.findOneAndUpdate(
          { nonce, used: false, expiresAt: { $gt: now } },
          { $set: { used: true } },
          { projection: { _id: 0 } },
        );
      },
    },
    sessions: {
      async create(record) {
        await sessions.insertOne(record);
      },
      async find(tokenHash, now) {
        return sessions.findOne({ tokenHash, expiresAt: { $gt: now } }, { projection: { _id: 0 } });
      },
      async remove(tokenHash) {
        await sessions.deleteOne({ tokenHash });
      },
    },
    users: {
      async touch(wallet, now) {
        await users.updateOne(
          { wallet },
          { $set: { lastSeenAt: now }, $setOnInsert: { wallet, createdAt: now } },
          { upsert: true },
        );
      },
    },
    briefs: {
      async record({ wallet, date, totalUsd, playedAt }) {
        await briefs.updateOne(
          { wallet, date },
          { $setOnInsert: { wallet, date, totalUsd, playedAt } },
          { upsert: true },
        );
      },
      async recent(wallet, limit) {
        return briefs
          .find({ wallet }, { projection: { _id: 0, date: 1, totalUsd: 1 } })
          .sort({ date: -1 })
          .limit(limit)
          .toArray();
      },
    },
    swaps: {
      async add(record) {
        await swaps.updateOne(
          { signature: record.signature },
          { $setOnInsert: { ...record } },
          { upsert: true },
        );
      },
      async between(wallet, from, to, limit) {
        return swaps
          .find({ wallet, at: { $gte: from, $lt: to } }, { projection: { _id: 0, wallet: 0 } })
          .sort({ at: -1 })
          .limit(limit)
          .toArray();
      },
    },
    orders: {
      async add(record) {
        await orders.updateOne(
          { orderId: record.orderId },
          { $setOnInsert: { ...record } },
          { upsert: true },
        );
      },
      async updateStatus(wallet, orderId, status) {
        await orders.updateOne({ wallet, orderId }, { $set: { status } });
      },
    },
    watchlists: {
      async list(wallet) {
        return watchlists
          .find({ wallet }, { projection: { _id: 0, wallet: 0 } })
          .sort({ addedAt: 1 })
          .toArray();
      },
      async add(record) {
        await watchlists.updateOne(
          { wallet: record.wallet, mint: record.mint },
          { $setOnInsert: record },
          { upsert: true },
        );
      },
      async remove(wallet, mint) {
        await watchlists.deleteOne({ wallet, mint });
      },
    },
    profiles: {
      async get(wallet) {
        return profiles.findOne({ wallet }, { projection: { _id: 0 } });
      },
      async put(wallet, settings, now) {
        return profiles.findOneAndUpdate(
          { wallet },
          { $set: settings, $setOnInsert: { wallet, createdAt: now } },
          { upsert: true, returnDocument: 'after', projection: { _id: 0 } },
        );
      },
    },
  };
}
