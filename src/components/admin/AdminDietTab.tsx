import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Plus, Pencil, Trash2, GlassWater } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { DietLog, MealType, DailyTargets, WaterLog } from '@/lib/dietTypes';
import { MEAL_TYPES, MEAL_LABELS } from '@/lib/dietTypes';
import { totalsOf, formatDate, addDaysISO, todayISO } from '@/lib/dietUtils';
import { FoodPicker, EditLogModal } from '@/components/DietModals';


export default function AdminDietTab({ customerId, targets }: { customerId: string; targets: DailyTargets }) {
  const [logDate, setLogDate] = useState(todayISO());
  const [logs, setLogs] = useState<DietLog[]>([]);
  const [water, setWater] = useState(0);
  const [pickerMeal, setPickerMeal] = useState<MealType | null>(null);
  const [editing, setEditing] = useState<DietLog | null>(null);
  const [history, setHistory] = useState<{ date: string; calories: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [logsRes, waterRes, histRes] = await Promise.all([
      supabase.from('diet_logs').select('*').eq('user_id', customerId).eq('log_date', logDate).order('created_at'),
      supabase.from('water_logs').select('*').eq('user_id', customerId).eq('log_date', logDate).maybeSingle(),
      supabase
        .from('diet_logs')
        .select('log_date, calories')
        .eq('user_id', customerId)
        .gte('log_date', addDaysISO(todayISO(), -29)),
    ]);
    setLogs((logsRes.data as DietLog[]) ?? []);
    setWater((waterRes.data as WaterLog | null)?.glasses ?? 0);
    const byDate = new Map<string, number>();
    for (const l of (histRes.data as { log_date: string; calories: number }[]) ?? []) {
      byDate.set(l.log_date, (byDate.get(l.log_date) ?? 0) + Number(l.calories));
    }
    const days: { date: string; calories: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = addDaysISO(todayISO(), -i);
      days.push({ date: iso, calories: Math.round(byDate.get(iso) ?? 0) });
    }
    setHistory(days);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [customerId, logDate]);

  const totals = totalsOf(logs);

  const deleteLog = async (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    await supabase.from('diet_logs').delete().eq('id', id);
  };

  const chartData = history.map((d) => ({ label: formatDate(d.date), calories: d.calories }));

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink">Diet Entries</h2>
          <input
            type="date"
            value={logDate}
            onChange={(e) => setLogDate(e.target.value)}
            className="rounded-2xl border border-black/10 bg-bg px-4 py-2 text-sm text-ink outline-none focus:border-accent"
          />
        </div>

        <div className="mb-5 flex items-center justify-between rounded-2xl bg-black/5 p-4">
          <div className="flex items-center gap-3">
            <GlassWater className="h-5 w-5 text-accent" />
            <span className="text-sm text-ink">
              Water: <span className="font-display font-bold text-accent">{water}</span> glasses
            </span>
          </div>
          <span className="text-sm text-muted">
            {Math.round(totals.calories)} / {targets.daily_calorie_target} kcal
          </span>
        </div>

        {loading ? (
          <p className="text-center text-muted">Loading...</p>
        ) : (
          <div className="flex flex-col gap-4">
            {MEAL_TYPES.map((meal) => {
              const mealLogs = logs.filter((l) => l.meal_type === meal);
              return (
                <div key={meal} className="rounded-2xl bg-black/5 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-ink">{MEAL_LABELS[meal]}</h3>
                    <button
                      onClick={() => setPickerMeal(meal)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-lime/10 px-3.5 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-lime/20"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {mealLogs.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">Nothing logged.</p>
                  ) : (
                    <div className="mt-2 flex flex-col divide-y divide-black/5">
                      {mealLogs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {log.custom_food_name ?? 'Food'}
                              <span className="ml-2 text-xs text-muted">× {log.quantity}</span>
                            </p>
                            <p className="text-xs text-muted">
                              {Math.round(Number(log.calories))} kcal · P {Number(log.protein_g)}g · C{' '}
                              {Number(log.carbs_g)}g · F {Number(log.fat_g)}g
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <button
                              onClick={() => setEditing(log)}
                              className="rounded-full p-2 text-muted transition-colors hover:text-accent"
                              aria-label="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteLog(log.id)}
                              className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                              aria-label="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-card bg-card p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-ink">Calories vs Target (last 7 days)</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#E1E4D7" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#5C6054', fontSize: 10 }} />
              <YAxis tick={{ fill: '#5C6054', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid rgba(0,0,0,0.1)',
                  borderRadius: '12px',
                  color: '#141610',
                  fontSize: '12px',
                }}
              />
              <ReferenceLine y={targets.daily_calorie_target} stroke="#5F8700" strokeDasharray="6 4" />
              <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {chartData.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.calories > targets.daily_calorie_target ? '#DC2626' : '#5F8700'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {pickerMeal && (
        <FoodPicker
          meal={pickerMeal}
          logDate={logDate}
          ownerId={customerId}
          onClose={() => setPickerMeal(null)}
          onSaved={load}
        />
      )}
      {editing && (
        <EditLogModal log={editing} ownerId={customerId} onClose={() => setEditing(null)} onSaved={load} />
      )}
    </div>
  );
}
