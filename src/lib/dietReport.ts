import type { MacroTotals } from '@/lib/dietTypes';

export interface ReportLog extends MacroTotals {
  user_id: string;
  log_date: string;
}

export interface DayTotal extends MacroTotals {
  date: string;
}

export interface Summary {
  loggedDays: number;
  overDays: number;
  /** Averages over the days that have entries, not over every day of the month. */
  average: MacroTotals;
}

/** First and last date of a "YYYY-MM" month. */
export function monthRange(month: string): { start: string; end: string } {
  const [year, m] = month.split('-').map(Number);
  const last = new Date(year, m, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${String(last).padStart(2, '0')}` };
}

/** Adds up entries per date, oldest first. Dates without entries are left out. */
export function dayTotals(logs: ReportLog[]): DayTotal[] {
  const byDate = new Map<string, DayTotal>();
  for (const log of logs) {
    const day = byDate.get(log.log_date) ?? {
      date: log.log_date,
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    };
    day.calories += Number(log.calories);
    day.protein_g += Number(log.protein_g);
    day.carbs_g += Number(log.carbs_g);
    day.fat_g += Number(log.fat_g);
    byDate.set(log.log_date, day);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function summarise(days: DayTotal[], calorieTarget: number): Summary {
  const mean = (key: keyof MacroTotals) =>
    days.length ? Math.round(days.reduce((sum, d) => sum + d[key], 0) / days.length) : 0;
  return {
    loggedDays: days.length,
    overDays: days.filter((d) => d.calories > calorieTarget).length,
    average: {
      calories: mean('calories'),
      protein_g: mean('protein_g'),
      carbs_g: mean('carbs_g'),
      fat_g: mean('fat_g'),
    },
  };
}
