import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, GlassWater } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import { useTargets } from '@/lib/useTargets';
import type { MealType, DietLog, WaterLog } from '@/lib/dietTypes';
import { MEAL_TYPES, MEAL_LABELS } from '@/lib/dietTypes';
import { totalsOf, todayISO } from '@/lib/dietUtils';
import SummaryBar from '@/components/SummaryBar';
import DietNav from '@/components/DietNav';
import { FoodPicker, EditLogModal } from '@/components/DietModals';
import DayFeedback, { LatestFeedback } from '@/components/Feedback';

export default function TodaysDietPage() {
  const [logDate, setLogDate] = useState(todayISO);
  const [logs, setLogs] = useState<DietLog[]>([]);
  const [water, setWater] = useState(0);
  const [pickerMeal, setPickerMeal] = useState<MealType | null>(null);
  const [editing, setEditing] = useState<DietLog | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const targets = useTargets(user?.id);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [logsRes, waterRes] = await Promise.all([
      supabase.from('diet_logs').select('*').eq('log_date', logDate).order('created_at'),
      supabase.from('water_logs').select('*').eq('log_date', logDate).maybeSingle(),
    ]);
    setLogs((logsRes.data as DietLog[]) ?? []);
    setWater((waterRes.data as WaterLog | null)?.glasses ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [logDate, user]);

  const totals = totalsOf(logs);

  const setWaterCount = async (n: number) => {
    const clamped = Math.max(0, Math.min(20, n));
    if (!user) return;
    setWater(clamped);
    await supabase
      .from('water_logs')
      .upsert({ log_date: logDate, glasses: clamped }, { onConflict: 'user_id,log_date' });
  };

  const deleteLog = async (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    await supabase.from('diet_logs').delete().eq('id', id);
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Today's Diet</h1>
        <input
          type="date"
          value={logDate}
          max={todayISO()}
          onChange={(e) => setLogDate(e.target.value)}
          className="rounded-2xl border border-black/10 bg-card px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
        />
      </div>

      <DietNav />

      <div className="mt-4 flex flex-col gap-3">
        <LatestFeedback />
        <SummaryBar totals={totals} targets={targets} />

        <div className="flex items-center justify-between rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <GlassWater className="h-6 w-6 text-accent" />
            <div>
              <p className="font-display font-bold text-ink">Water</p>
              <p className="text-xs text-muted">
                {water} {water === 1 ? 'glass' : 'glasses'} today
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setWaterCount(water - 1)}
              className="h-9 w-9 rounded-full border border-black/15 text-lg font-bold text-ink transition-colors hover:border-accent hover:text-accent"
              aria-label="Remove glass"
            >
              −
            </button>
            <span className="w-8 text-center font-display text-xl font-bold text-accent">{water}</span>
            <button
              onClick={() => setWaterCount(water + 1)}
              className="h-9 w-9 rounded-full bg-brand text-lg font-bold text-onbrand transition-transform hover:scale-105"
              aria-label="Add glass"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="mt-10 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          <DayFeedback logDate={logDate} />
          {MEAL_TYPES.map((meal) => {
            const mealLogs = logs.filter((l) => l.meal_type === meal);
            const mealTotals = totalsOf(mealLogs);
            return (
              <div key={meal} className="rounded-card bg-card p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-display text-lg font-bold text-ink">{MEAL_LABELS[meal]}</h2>
                    {mealLogs.length > 0 && (
                      <span className="text-xs text-muted">{mealTotals.calories} kcal</span>
                    )}
                  </div>
                  <button
                    onClick={() => setPickerMeal(meal)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-brand/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add food
                  </button>
                </div>
                {mealLogs.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">Nothing logged yet.</p>
                ) : (
                  <div className="mt-3 flex flex-col divide-y divide-black/5">
                    {mealLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between gap-3 py-3">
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
                            aria-label="Edit entry"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => deleteLog(log.id)}
                            className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                            aria-label="Delete entry"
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

      {pickerMeal && user && (
        <FoodPicker
          meal={pickerMeal}
          logDate={logDate}
          ownerId={user.id}
          onClose={() => setPickerMeal(null)}
          onSaved={load}
        />
      )}
      {editing && user && (
        <EditLogModal log={editing} ownerId={user.id} onClose={() => setEditing(null)} onSaved={load} />
      )}
    </section>
  );
}
