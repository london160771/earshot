import { parseTransaction } from './messageParser.js';

export const LIGHTHOUSE_PROGRAM = 'L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95';
export const COMPUTE_BUDGET_PROGRAM = 'ComputeBudget111111111111111111111111111111';
const WALLET_PROGRAMS = new Set([LIGHTHOUSE_PROGRAM, COMPUTE_BUDGET_PROGRAM]);

function sameInstruction(a, b) {
  return (
    a.program === b.program &&
    a.data === b.data &&
    a.accounts.length === b.accounts.length &&
    a.accounts.every((key, i) => key === b.accounts[i])
  );
}

function sameSigners(quoted, signed) {
  return (
    quoted.readonlySigners === signed.readonlySigners &&
    quoted.signers.length === signed.signers.length &&
    quoted.signers.every((key, i) => key === signed.signers[i])
  );
}

function unknownAddition(quotedIxs, signedIxs) {
  let next = 0;
  for (const ix of signedIxs) {
    if (next < quotedIxs.length && sameInstruction(quotedIxs[next], ix)) next += 1;
    else if (!WALLET_PROGRAMS.has(ix.program)) return { program: ix.program };
  }
  return next === quotedIxs.length ? null : { missing: true };
}

const coreOnly = (ixs) => ixs.filter((ix) => ix.program !== COMPUTE_BUDGET_PROGRAM);

export function walletChange(quotedBase64, signedBase64) {
  const quoted = parseTransaction(quotedBase64);
  const signed = parseTransaction(signedBase64);
  if (!quoted || !signed) return { ok: false, reason: 'unreadable' };
  if (!sameSigners(quoted, signed)) return { ok: false, reason: 'signers' };
  if (quoted.blockhash !== signed.blockhash) return { ok: false, reason: 'blockhash' };
  const problem = unknownAddition(coreOnly(quoted.instructions), signed.instructions);
  if (!problem) return { ok: true };
  if (problem.missing) return { ok: false, reason: 'instructions' };
  return { ok: false, reason: 'program', program: problem.program };
}
