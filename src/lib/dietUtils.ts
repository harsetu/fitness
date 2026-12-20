import type { MacroTotals } from '@/lib/dietTypes';

export function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function totalsOf(rows: MacroTotals[]): MacroTotals {
  return rows.reduce(
    (acc, r) => ({
      calories: acc.calories + Number(r.calories),
      protein_g: acc.protein_g + Number(r.protein_g),
      carbs_g: acc.carbs_g + Number(r.carbs_g),
      fat_g: acc.fat_g + Number(r.fat_g),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  );
}

export function scale(
  food: { calories: number; protein_g: number; carbs_g: number; fat_g: number },
  qty: number
): MacroTotals {
  return {
    calories: Math.round(food.calories * qty),
    protein_g: Math.round(food.protein_g * qty * 10) / 10,
    carbs_g: Math.round(food.carbs_g * qty * 10) / 10,
    fat_g: Math.round(food.fat_g * qty * 10) / 10,
  };
}
