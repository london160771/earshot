const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_CLOCK_SKEW_DAYS = 1;

function dayNumber(date) {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY);
}

export function isValidDay(date, nowMs) {
  if (typeof date !== 'string' || !DATE_PATTERN.test(date)) return false;
  const day = dayNumber(date);
  if (Number.isNaN(day)) return false;
  const today = Math.floor(nowMs / MS_PER_DAY);
  return Math.abs(day - today) <= MAX_CLOCK_SKEW_DAYS;
}

export function computeStreak(datesDescending, today) {
  const days = new Set(datesDescending.map(dayNumber));
  const todayNumber = dayNumber(today);
  const playedToday = days.has(todayNumber);
  let cursor = playedToday ? todayNumber : todayNumber - 1;
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor -= 1;
  }
  return { days: count, playedToday };
}

export function lastBriefBefore(briefs, today) {
  return briefs.find((b) => b.date < today) ?? null;
}
