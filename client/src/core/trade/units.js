const DECIMAL = /^(\d+)(?:\.(\d+))?$/;

export function parseUnits(text, decimals) {
  const match = DECIMAL.exec(String(text).trim());
  if (!match) return null;
  const [, whole, fraction = ''] = match;
  if (fraction.replace(/0+$/, '').length > decimals) return null;
  return BigInt(whole + fraction.padEnd(decimals, '0').slice(0, decimals));
}

export function formatUnits(baseUnits, decimals) {
  const amount = BigInt(baseUnits);
  const scale = 10n ** BigInt(decimals);
  const whole = amount / scale;
  const fraction = (amount % scale).toString().padStart(decimals, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
