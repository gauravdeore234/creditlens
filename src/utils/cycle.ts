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

// Cycle = current calendar month (1st to last day)
export function getCurrentCycle(): Cycle {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

  const totalDays = end.getDate();
  const daysLeft = totalDays - today.getDate();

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
