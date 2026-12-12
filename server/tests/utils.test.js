import { describe, expect, it } from 'vitest';
import { buildCsv } from '../src/utils/csv.js';
import { formatINR, inrToPaise, paiseToINR } from '../src/utils/currency.js';
import { IST_TZ, dayjs, getISTDateRange } from '../src/utils/dateRange.js';

describe('currency utils', () => {
  it('converts between paise and INR accurately', () => {
    expect(paiseToINR(123450)).toBe(1234.5);
    expect(inrToPaise(1234.5)).toBe(123450);
    expect(inrToPaise(19.99)).toBe(1999);
    expect(formatINR(123450)).toContain('1,234.50');
  });
});

describe('dateRange utils (IST)', () => {
  it('computes today boundaries in Asia/Kolkata', () => {
    const { startIST, endIST, prevStart, prevEnd, start, end } = getISTDateRange('today');
    expect(startIST.format('HH:mm:ss')).toBe('00:00:00');
    expect(endIST.format('HH:mm:ss')).toBe('23:59:59');
    expect(end.getTime() - start.getTime()).toBe(prevEnd.getTime() - prevStart.getTime());
  });

  it('computes week starting on Monday in IST', () => {
    const { startIST } = getISTDateRange('week');
    expect(dayjs(startIST).tz(IST_TZ).day()).toBe(1);
    expect(startIST.format('HH:mm:ss')).toBe('00:00:00');
  });

  it('computes month starting on 1st of month in IST', () => {
    const { startIST } = getISTDateRange('month');
    expect(startIST.date()).toBe(1);
    expect(startIST.format('HH:mm:ss')).toBe('00:00:00');
  });
});

describe('csv utils', () => {
  it('quotes fields and neutralizes formula injection prefixes', () => {
    const csv = buildCsv(['Name', 'Note'], [['=SUM(A1:A2)', 'Hello, "World"']]);
    expect(csv).toBe('"Name","Note"\r\n"\'=SUM(A1:A2)","Hello, ""World"""');
  });
});
