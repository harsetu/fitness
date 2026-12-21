import { useEffect, useState } from 'react';
import { BarChart, Bar, Cell, ReferenceLine, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type { DailyTargets } from '@/lib/dietTypes';
import { dayTotals, monthRange, summarise, type DayTotal } from '@/lib/dietReport';
import { fetchDietLogs } from '@/lib/fetchDietLogs';
import { formatDate, todayISO } from '@/lib/dietUtils';
import ExportButtons from '@/components/ExportButtons';

interface Props {
  customerId: string;
  targets: DailyTargets;
  /** Changes whenever entries are added, edited or deleted, to reload the report. */
  version: number;
  onPickDay: (date: string) => void;
}

export default function MonthlyDietReport({ customerId, targets, version, onPickDay }: Props) {
  const [month, setMonth] = useState(() => todayISO().slice(0, 7));
  const [days, setDays] = useState<DayTotal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const { start, end } = monthRange(month);
    fetchDietLogs(start, end, customerId)
      .then((logs) => !cancelled && setDays(dayTotals(logs)))
      .catch((e: Error) => {
        if (cancelled) return;
        setDays([]);
        setError(e.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [customerId, month, version]);

  const target = targets.daily_calorie_target;
  const { loggedDays, overDays, average } = summarise(days, target);

  const byDate = new Map(days.map((d) => [d.date, d]));
  const chartData = Array.from({ length: Number(monthRange(month).end.slice(8)) }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`;
    return { date, day: i + 1, calories: Math.round(byDate.get(date)?.calories ?? 0) };
  });

  const stats = [
    { label: 'Days logged', value: loggedDays, note: '' },
    { label: 'Avg calories', value: average.calories, note: `target ${target}` },
    { label: 'Days over target', value: overDays, note: '' },
    { label: 'Avg protein', value: `${average.protein_g}g`, note: `target ${targets.protein_target_g}g` },
    { label: 'Avg carbs', value: `${average.carbs_g}g`, note: `target ${targets.carbs_target_g}g` },
    { label: 'Avg fat', value: `${average.fat_g}g`, note: `target ${targets.fat_target_g}g` },
  ];

  return (
    <div className="rounded-card bg-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink">Monthly Report</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            max={todayISO().slice(0, 7)}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            aria-label="Report month"
            className="rounded-2xl border border-black/10 bg-bg px-4 py-2 text-sm text-ink outline-none focus:border-accent"
          />
          <ExportButtons
            fileName={`diet-${month}`}
            rows={days.map((d) => ({
              Date: d.date,
              Calories: Math.round(d.calories),
              'Protein (g)': Math.round(d.protein_g),
              'Carbs (g)': Math.round(d.carbs_g),
              'Fat (g)': Math.round(d.fat_g),
              'Calorie target': target,
            }))}
          />
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">Could not load the report: {error}</p>}
      {loading ? (
        <p className="py-10 text-center text-muted">Loading...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-black/5 p-4">
                <p className="text-xs text-muted">{s.label}</p>
                <p className="font-display text-2xl font-bold text-ink">{s.value}</p>
                {s.note && <p className="text-xs text-muted">{s.note}</p>}
              </div>
            ))}
          </div>

          <div className="mt-5 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#EBE4D3" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#645E52', fontSize: 10 }} />
                <YAxis tick={{ fill: '#645E52', fontSize: 11 }} />
                <Tooltip
                  labelFormatter={(day) => formatDate(`${month}-${String(day).padStart(2, '0')}`)}
                  cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                />
                <ReferenceLine y={target} stroke="#B07D00" strokeDasharray="6 4" />
                <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                  {chartData.map((d) => (
                    <Cell
                      key={d.date}
                      fill={d.calories > target ? '#DC2626' : '#B07D00'}
                      cursor="pointer"
                      onClick={() => onPickDay(d.date)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-center text-xs text-muted">
            Averages count only the days with entries. Tap a bar to open that day above.
          </p>
        </>
      )}
    </div>
  );
}
