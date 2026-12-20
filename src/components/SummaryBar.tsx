import type { MacroTotals, DailyTargets } from '@/lib/dietTypes';

function Ring({ value, max }: { value: number; max: number }) {
  const pct = Math.min(1, max > 0 ? value / max : 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const over = value > max;
  return (
    <div className="relative h-32 w-32">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#E1E4D7" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={over ? '#DC2626' : '#5F8700'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold text-ink">{Math.round(value)}</span>
        <span className="text-[11px] text-muted">/ {max} kcal</span>
      </div>
    </div>
  );
}

function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const pct = Math.min(100, target > 0 ? (value / target) * 100 : 0);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-muted">
          {Math.round(value)} / {target} g
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/10">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function SummaryBar({ totals, targets }: { totals: MacroTotals; targets: DailyTargets }) {
  return (
    <div className="flex flex-col items-center gap-8 rounded-card bg-card p-6 sm:flex-row sm:gap-10 sm:p-8">
      <Ring value={totals.calories} max={targets.daily_calorie_target} />
      <div className="flex w-full flex-1 flex-col gap-4">
        <MacroBar
          label="Protein"
          value={totals.protein_g}
          target={targets.protein_target_g}
          color="#5F8700"
        />
        <MacroBar
          label="Carbs"
          value={totals.carbs_g}
          target={targets.carbs_target_g}
          color="#0284C7"
        />
        <MacroBar label="Fat" value={totals.fat_g} target={targets.fat_target_g} color="#D97706" />
      </div>
    </div>
  );
}
