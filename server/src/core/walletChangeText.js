const REASONS = Object.freeze({
  unreadable: 'Earshot could not read the signed transaction',
  signers: 'your wallet changed who signs it',
  blockhash: 'your wallet changed its recent blockhash',
  instructions: 'your wallet removed or changed part of the swap',
});

export function walletChangeText(change) {
  const reason =
    change.reason === 'program'
      ? `your wallet added or changed a step for a program Earshot does not know (${change.program})`
      : (REASONS[change.reason] ?? 'it changed');
  return `The signed transaction no longer matches what you heard: ${reason}. Nothing was sent.`;
}
