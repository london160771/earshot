import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildChallengeMessage } from '../src/auth/challenge.js';
import { createTestApp } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const SIWS = new RegExp(
  [
    '^(?<domain>[^\\n]+?) wants you to sign in with your Solana account:\\n',
    '(?<address>[^\\n]+)(?:\\n|$)',
    '(?:\\n(?<statement>[\\S\\s]*?)(?:\\n|$))??',
    '(?:\\nURI: (?<uri>[^\\n]+))?',
    '(?:\\nVersion: (?<version>[^\\n]+))?',
    '(?:\\nChain ID: (?<chainId>[^\\n]+))?',
    '(?:\\nNonce: (?<nonce>[^\\n]+))?',
    '(?:\\nIssued At: (?<issuedAt>[^\\n]+))?',
    '(?:\\nExpiration Time: (?<expirationTime>[^\\n]+))?',
    '\\n*$',
  ].join(''),
);

describe('sign-in message', () => {
  it('follows the Sign In With Solana format that wallets parse', () => {
    const wallet = createTestWallet().address;
    const message = buildChallengeMessage({
      origin: 'https://earshot-sol.vercel.app',
      wallet,
      nonce: 'abcdef0123456789',
      issuedAt: new Date('2026-12-12T12:00:00.000Z'),
      expiresAt: new Date('2026-12-12T12:05:00.000Z'),
    });
    expect(SIWS.exec(message)?.groups).toEqual({
      domain: 'earshot-sol.vercel.app',
      address: wallet,
      statement: 'Sign in to Earshot. This is not a transaction and costs nothing.',
      uri: 'https://earshot-sol.vercel.app',
      version: '1',
      chainId: 'mainnet',
      nonce: 'abcdef0123456789',
      issuedAt: '2026-12-12T12:00:00.000Z',
      expirationTime: '2026-12-12T12:05:00.000Z',
    });
  });

  it('names the site the user is on, including a local port', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    const res = await request(app).post('/v1/auth/challenge').send({ wallet: wallet.address });
    const groups = SIWS.exec(res.body.message)?.groups;
    expect(groups?.domain).toBe('localhost:5173');
    expect(groups?.uri).toBe('http://localhost:5173');
    expect(groups?.nonce).toBe(res.body.nonce);
    expect(groups?.expirationTime).toBe(res.body.expiresAt);
  });
});
