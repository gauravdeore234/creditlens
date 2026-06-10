export interface Cycle {
  start: Date;
  end: Date;
  startISO: string;
  endISO: string;
  totalDays: number;
  daysLeft: number;
}

export function getCurrentCycle(cycleStartDay: number): Cycle {
  const today = new Date();
  const day = today.getDate();

  let start: Date, end: Date;

  if (day >= cycleStartDay) {
    start = new Date(today.getFullYear(), today.getMonth(), cycleStartDay);
    end = new Date(today.getFullYear(), today.getMonth() + 1, cycleStartDay - 1, 23, 59, 59);
  } else {
    start = new Date(today.getFullYear(), today.getMonth() - 1, cycleStartDay);
    end = new Date(today.getFullYear(), today.getMonth(), cycleStartDay - 1, 23, 59, 59);
  }

  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const elapsed = Math.floor((today.getTime() - start.getTime()) / 86400000);
  const daysLeft = Math.max(0, totalDays - elapsed - 1);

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
