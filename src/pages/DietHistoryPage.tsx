import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import { useTargets } from '@/lib/useTargets';
import type { DietLog } from '@/lib/dietTypes';
import { MEAL_TYPES, MEAL_LABELS } from '@/lib/dietTypes';
import { totalsOf, formatDate, todayISO } from '@/lib/dietUtils';
import DietNav from '@/components/DietNav';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function DietHistoryPage() {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [logs, setLogs] = useState<DietLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const targets = useTargets(user?.id);

  const monthStart = `${month.year}-${String(month.month + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(month.year, month.month + 1, 0).getDate();
  const monthEnd = `${monthStart.slice(0, 8)}${lastDay}`;

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from('diet_logs')
      .select('*')
      .gte('log_date', monthStart)
      .lte('log_date', monthEnd)
      .order('created_at')
      .then(({ data }) => {
        setLogs((data as DietLog[]) ?? []);
        setLoading(false);
      });
  }, [user, monthStart, monthEnd]);

  const perDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      map.set(log.log_date, (map.get(log.log_date) ?? 0) + Number(log.calories));
    }
    return map;
  }, [logs]);

  const days = useMemo(() => {
    const first = new Date(month.year, month.month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(month.year, month.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        `${month.year}-${String(month.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return cells;
  }, [month]);

  const shiftMonth = (delta: number) => {
    setSelected(null);
    setMonth((m) => {
      const d = new Date(m.year, m.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const today = todayISO();
  const dayLogs = selected ? logs.filter((l) => l.log_date === selected) : [];
  const selectedTotals = totalsOf(dayLogs);
  const monthLabel = new Date(month.year, month.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Diet History</h1>
      <p className="mt-2 text-sm text-muted">Pick a day to see what you logged.</p>

      <div className="mt-6">
        <DietNav />
      </div>

      <div className="mt-8 rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => shiftMonth(-1)}
            className="rounded-full border border-black/15 p-2 text-ink transition-colors hover:border-accent hover:text-accent"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-display text-lg font-bold text-ink">{monthLabel}</span>
          <button
            onClick={() => shiftMonth(1)}
            className="rounded-full border border-black/15 p-2 text-ink transition-colors hover:border-accent hover:text-accent"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {DOW.map((d) => (
            <span key={d} className="pb-1 text-[11px] font-medium text-muted">
              {d}
            </span>
          ))}
          {days.map((iso, i) => {
            if (!iso) return <span key={`e-${i}`} />;
            const cal = perDay.get(iso) ?? 0;
            const isToday = iso === today;
            const isSelected = iso === selected;
            const pct = Math.min(1, cal / targets.daily_calorie_target);
            return (
              <button
                key={iso}
                onClick={() => setSelected(iso)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs transition-colors ${
                  isSelected
                    ? 'bg-brand font-bold text-onbrand'
                    : isToday
                      ? 'border border-accent/60 text-ink'
                      : cal > 0
                        ? 'bg-black/5 text-ink hover:bg-black/10'
                        : 'text-muted hover:bg-black/5'
                }`}
              >
                {Number(iso.slice(8))}
                {cal > 0 && !isSelected && (
                  <span
                    className="mt-0.5 h-1 w-4 rounded-full"
                    style={{ backgroundColor: pct >= 1 ? '#DC2626' : '#B07D00' }}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-center gap-6 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-brand" /> logged & under target
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-red-600" /> over target
          </span>
        </div>
      </div>

      {selected && (
        <div className="mt-6 rounded-card bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">{formatDate(selected)}</h2>
            <span className="text-sm text-muted">
              {Math.round(selectedTotals.calories)} kcal · P {Math.round(selectedTotals.protein_g)}g · C{' '}
              {Math.round(selectedTotals.carbs_g)}g · F {Math.round(selectedTotals.fat_g)}g
            </span>
          </div>
          {loading ? (
            <p className="mt-4 text-sm text-muted">Loading...</p>
          ) : dayLogs.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No entries logged on this day.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {MEAL_TYPES.map((meal) => {
                const mealLogs = dayLogs.filter((l) => l.meal_type === meal);
                if (mealLogs.length === 0) return null;
                return (
                  <div key={meal}>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">
                      {MEAL_LABELS[meal]}
                    </h3>
                    <div className="mt-1.5 flex flex-col divide-y divide-black/5">
                      {mealLogs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                          <p className="text-sm text-ink">
                            {log.custom_food_name ?? 'Food'}
                            <span className="ml-2 text-xs text-muted">× {log.quantity}</span>
                          </p>
                          <span className="text-sm text-muted">{Math.round(Number(log.calories))} kcal</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
