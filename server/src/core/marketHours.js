export const US_MARKET = Object.freeze({
  timeZone: 'America/New_York',
  openMinute: 9 * 60 + 30,
  closeMinute: 16 * 60,
  earlyCloseMinute: 13 * 60,
  holidays: Object.freeze([
    '2026-12-25',
    '2027-01-01',
    '2027-01-18',
    '2027-02-15',
    '2027-03-26',
    '2027-05-31',
    '2027-06-18',
    '2027-07-05',
  ]),
  earlyCloses: Object.freeze(['2026-12-24', '2027-11-26', '2027-12-24']),
});

const WEEKEND = new Set(['Sat', 'Sun']);
const MINUTES_PER_HOUR = 60;

function localParts(at, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    weekday: get('weekday'),
    minute: Number(get('hour')) * MINUTES_PER_HOUR + Number(get('minute')),
  };
}

export function usMarketOpen(at, market = US_MARKET) {
  const { date, weekday, minute } = localParts(new Date(at), market.timeZone);
  if (WEEKEND.has(weekday) || market.holidays.includes(date)) return false;
  const close = market.earlyCloses.includes(date) ? market.earlyCloseMinute : market.closeMinute;
  return minute >= market.openMinute && minute < close;
}
