const MS_PER_MINUTE = 60 * 1000;

export function buildAlertText(name, { direction, changePct, sinceMs }) {
  const minutes = Math.max(1, Math.round(sinceMs / MS_PER_MINUTE));
  const pct = Number(Math.abs(changePct).toFixed(1));
  const span = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  return `Alert: ${name} ${direction} ${pct}% in ${span}.`;
}
