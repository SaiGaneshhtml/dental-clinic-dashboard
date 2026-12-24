export const OPEN = 10 * 60;
export const CLOSE = 20 * 60;
const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDate = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (day: string, n: number) => { const d = toDate(day); d.setDate(d.getDate() + n); return dayKey(d); };
export const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

export function clock(mins: number) {
  const h = Math.floor(mins / 60);
  return `${h % 12 || 12}:${pad(mins % 60)} ${h < 12 ? 'am' : 'pm'}`;
}
export const niceDay = (day: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  toDate(day).toLocaleDateString('en-IN', opts);
export const age = (born: string, today: string) => {
  const [y, m, d] = born.split('-').map(Number), [ty, tm, td] = today.split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
};

/** From 6 in the evening the desk is planning tomorrow, so that is the day we show. */
export const LAST_CALL = 18 * 60;
export function deskDay(now: Date) {
  const today = dayKey(now);
  return minutesOf(now) >= LAST_CALL ? { day: addDays(today, 1), from: 0, tomorrow: true } : { day: today, from: minutesOf(now), tomorrow: false };
}
export const isNight = (now: Date) => now.getHours() >= 18 || now.getHours() < 6;
