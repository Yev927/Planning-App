/**
 * Parse a string YYYY-MM-DD or a Date object into a local Date at 00:00:00
 */
export function parseDate(s: string | Date): Date {
  if (s instanceof Date) {
    const r = new Date(s);
    r.setHours(0, 0, 0, 0);
    return r;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0); // LOCAL
  }
  const r = new Date(s);
  r.setHours(0, 0, 0, 0);
  return r;
}

/**
 * Format a Date object to YYYY-MM-DD string (safe local conversion)
 */
export const FMT = (d: Date | string | null | undefined): string => {
  if (!d) return '';
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const dt = d instanceof Date ? new Date(d) : new Date(d);
  dt.setHours(12, 0, 0, 0); // Midday to avoid DST issues during toISOString
  return dt.toISOString().split('T')[0];
};

export function getToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export const isWE = (d: Date | string): boolean => {
  const dt = d instanceof Date ? d : parseDate(d);
  const w = dt.getDay(); // 0=Sun, 6=Sat
  return w === 0 || w === 6;
};

export function computeGStart(allDates: string[]): Date {
  if (allDates.length === 0) return getToday();
  const sorted = [...allDates].map(d => parseDate(d).getTime()).sort();
  const d = new Date(sorted[0]);
  const daysBack = (d.getDay() + 6) % 7; // Mon=0, Tue=1, ..., Sun=6
  d.setDate(d.getDate() - daysBack);
  return d;
}

export function getWeekNumber(d: Date): number {
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
  const week1 = new Date(date.getFullYear(), 0, 4);
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}

export function workDays(start: string | Date, end: string | Date, holidays: string[] = []): number {
  let s = parseDate(start);
  const e = parseDate(end);
  if (s > e) return 0;
  let count = 0;
  const cur = new Date(s);
  while (cur <= e) {
    if (!isWE(cur) && !holidays.includes(FMT(cur))) {
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export function addWorkDays(start: string | Date, n: number, holidays: string[] = []): Date {
  let date = parseDate(start);
  let count = 0;
  const target = Math.max(0, n - 1);
  if (n <= 0) return date;

  let current = new Date(date);
  // If start is non-working, find first working day
  while (isWE(current) || holidays.includes(FMT(current))) {
    current.setDate(current.getDate() + 1);
  }
  
  while (count < target) {
    current.setDate(current.getDate() + 1);
    if (!isWE(current) && !holidays.includes(FMT(current))) {
      count++;
    }
  }
  return current;
}

export function nextWorkDay(d: Date | string, holidays: string[] = []): Date {
  const dt = parseDate(d);
  dt.setDate(dt.getDate() + 1);
  while (isWE(dt) || holidays.includes(FMT(dt))) {
    dt.setDate(dt.getDate() + 1);
  }
  return dt;
}
