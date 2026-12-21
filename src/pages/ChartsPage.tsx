import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import { useTargets } from '@/lib/useTargets';
import type { DietLog } from '@/lib/dietTypes';
import { totalsOf, addDaysISO, formatDate, todayISO } from '@/lib/dietUtils';
import DietNav from '@/components/DietNav';

const LIME = '#B07D00';
const GRID = '#EBE4D3';
const MUTED = '#645E52';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid rgba(0,0,0,0.1)',
  borderRadius: '12px',
  color: '#17140F',
  fontSize: '12px',
};

export default function ChartsPage() {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [logs, setLogs] = useState<DietLog[]>([]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const targets = useTargets(user?.id);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const start = addDaysISO(todayISO(), -29);
    supabase
      .from('diet_logs')
      .select('*')
      .gte('log_date', start)
      .order('log_date')
      .then(({ data }) => {
        setLogs((data as DietLog[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const dailyCals = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      map.set(log.log_date, (map.get(log.log_date) ?? 0) + Number(log.calories));
    }
    return map;
  }, [logs]);

  const days = useMemo(() => {
    const today = todayISO();
    const out: { date: string; label: string; calories: number }[] = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const iso = addDaysISO(today, -i);
      out.push({
        date: iso,
        label: formatDate(iso),
        calories: Math.round(dailyCals.get(iso) ?? 0),
      });
    }
    return out;
  }, [rangeDays, dailyCals]);

  const weeklyAvg = useMemo(() => {
    const last7 = days.slice(-7).filter((d) => d.calories > 0);
    if (last7.length === 0) return 0;
    return Math.round(last7.reduce((s, d) => s + d.calories, 0) / last7.length);
  }, [days]);

  const pieData = useMemo(() => {
    const iso = selectedDay ?? todayISO();
    const dayLogs = logs.filter((l) => l.log_date === iso);
    const t = totalsOf(dayLogs);
    return [
      { name: 'Protein', value: Math.round(t.protein_g * 4) },
      { name: 'Carbs', value: Math.round(t.carbs_g * 4) },
      { name: 'Fat', value: Math.round(t.fat_g * 9) },
    ].filter((d) => d.value > 0);
  }, [selectedDay, logs]);

  const PIE_COLORS = [LIME, '#0284C7', '#7C3AED'];
  const today = todayISO();

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Progress Charts</h1>
        <div className="flex w-fit rounded-full bg-card p-1">
          {([7, 30] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRangeDays(r)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                rangeDays === r ? 'bg-brand text-onbrand' : 'text-muted hover:text-ink'
              }`}
            >
              Last {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <DietNav />
      </div>

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-8 flex flex-col gap-6">
          <div className="rounded-card bg-card p-5 sm:p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">
              Daily Calories vs Target
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={days} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: MUTED, fontSize: 10 }}
                    interval={rangeDays === 30 ? 4 : 0}
                    angle={rangeDays === 30 ? -45 : 0}
                    textAnchor={rangeDays === 30 ? 'end' : 'middle'}
                    height={rangeDays === 30 ? 50 : 30}
                  />
                  <YAxis tick={{ fill: MUTED, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                  <ReferenceLine
                    y={targets.daily_calorie_target}
                    stroke={LIME}
                    strokeDasharray="6 4"
                    label={{
                      value: `Target ${targets.daily_calorie_target}`,
                      fill: LIME,
                      fontSize: 11,
                      position: 'insideTopRight',
                    }}
                  />
                  <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {days.map((d) => (
                      <Cell
                        key={d.date}
                        fill={d.calories > targets.daily_calorie_target ? '#DC2626' : LIME}
                        onClick={() => setSelectedDay(d.date)}
                        cursor="pointer"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-center text-xs text-muted">
              Tap a bar to see that day's macro split
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-card bg-card p-5 sm:p-6">
              <div className="mb-1 flex items-baseline justify-between">
                <h2 className="font-display text-lg font-bold text-ink">
                  Macro Split{selectedDay ? ` · ${formatDate(selectedDay)}` : ' (today)'}
                </h2>
                {selectedDay && selectedDay !== today && (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-xs text-accent hover:underline"
                  >
                    Back to today
                  </button>
                )}
              </div>
              {pieData.length === 0 ? (
                <p className="flex h-64 items-center justify-center text-sm text-muted">
                  Nothing logged for this day yet.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {pieData.map((entry, i) => (
                          <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v} kcal`} />
                      <Legend
                        formatter={(value) => <span style={{ color: MUTED, fontSize: 12 }}>{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center rounded-card bg-card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-ink">Weekly Average</h2>
              <p className="mt-2 text-sm text-muted">
                Average daily calories over the last 7 logged days.
              </p>
              <div className="mt-6 flex items-baseline gap-3">
                <span className="font-display text-5xl font-bold text-accent">{weeklyAvg}</span>
                <span className="text-sm text-muted">
                  / {targets.daily_calorie_target} kcal target
                </span>
              </div>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-500"
                  style={{
                    width: `${Math.min(100, targets.daily_calorie_target > 0 ? (weeklyAvg / targets.daily_calorie_target) * 100 : 0)}%`,
                  }}
                />
              </div>
              <p className="mt-3 text-xs text-muted">
                {weeklyAvg === 0
                  ? 'Log a few days to see your average.'
                  : weeklyAvg <= targets.daily_calorie_target
                    ? 'On track — keep it up.'
                    : 'Above target — worth reviewing portions.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
