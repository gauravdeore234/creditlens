export interface Cycle {
  start: Date;
  end: Date;
  startISO: string;
  endISO: string;
  totalDays: number;
  daysLeft: number;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function getMonthName(month: number): string {
  return MONTHS[month - 1] ?? '';
}

// A "month key" is a YYYY-MM string identifying a payable month.
export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthKey(year: number, month1to12: number): string {
  return `${year}-${String(month1to12).padStart(2, '0')}`;
}

// "2026-06" -> "June 2026"
export function monthKeyLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1] ?? ''} ${y}`;
}

// Cycle for a given payable month key (1st to last day of that month)
export function cycleForMonth(key: string): Cycle {
  const [y, m] = key.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0, 23, 59, 59);
  const totalDays = end.getDate();

  // Days left = whole days from today (midnight) to the 1st of the selected month.
  // Negative (selected month has already started or passed) is clamped to 0.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const daysLeft = Math.max(0, Math.round((start.getTime() - today.getTime()) / MS_PER_DAY));

  return {
    start, end,
    startISO: start.toISOString(),
    endISO: end.toISOString(),
    totalDays,
    daysLeft,
  };
}

export function fmtDate(d: Date) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function fmtMoney(n: number) {
  return '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
}

export function uuid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
