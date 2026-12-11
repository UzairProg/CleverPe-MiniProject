import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezone);

export const IST_TZ = 'Asia/Kolkata';

/**
 * Return current time in Asia/Kolkata.
 */
export function nowIST() {
  return dayjs().tz(IST_TZ);
}

/**
 * Format a Date or dayjs object in IST.
 */
export function formatIST(date, format = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).tz(IST_TZ).format(format);
}

/**
 * Compute { start, end, prevStart, prevEnd, range } in UTC Date objects
 * using Asia/Kolkata (IST) calendar boundaries.
 * - today: 00:00:00 IST today -> 23:59:59.999 IST today
 * - week:  Monday 00:00:00 IST -> now/end of today IST
 * - month: 1st of month 00:00:00 IST -> end of today IST
 * Optional `from` and `to` (YYYY-MM-DD or ISO) override `range`.
 */
export function getISTDateRange(range = 'week', from, to) {
  const now = nowIST();
  let startIST;
  let endIST;

  if (from || to) {
    startIST = from ? dayjs.tz(from, IST_TZ).startOf('day') : now.startOf('day');
    endIST = to ? dayjs.tz(to, IST_TZ).endOf('day') : now.endOf('day');
  } else if (range === 'today') {
    startIST = now.startOf('day');
    endIST = now.endOf('day');
  } else if (range === 'month') {
    startIST = now.startOf('month');
    endIST = now.endOf('day');
  } else {
    // Week starts on Monday in IST (dayjs().day() is 0 for Sun, 1 for Mon..6 for Sat)
    const daysSinceMonday = (now.day() + 6) % 7;
    startIST = now.subtract(daysSinceMonday, 'day').startOf('day');
    endIST = now.endOf('day');
  }

  const durationMs = endIST.valueOf() - startIST.valueOf();
  const prevEndIST = startIST.subtract(1, 'millisecond');
  const prevStartIST = dayjs(prevEndIST.valueOf() - durationMs).tz(IST_TZ);

  return {
    range: from || to ? 'custom' : range,
    start: startIST.toDate(),
    end: endIST.toDate(),
    prevStart: prevStartIST.toDate(),
    prevEnd: prevEndIST.toDate(),
    startIST,
    endIST,
  };
}

/**
 * Return IST start/end Dates covering the last `days` calendar days (inclusive of today).
 */
export function getISTLastNDaysRange(days = 30) {
  const endIST = nowIST().endOf('day');
  const startIST = endIST.subtract(Math.max(1, days) - 1, 'day').startOf('day');
  return {
    start: startIST.toDate(),
    end: endIST.toDate(),
    startIST,
    endIST,
  };
}

export { dayjs };
