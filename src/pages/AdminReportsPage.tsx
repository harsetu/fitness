import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminNav from '@/components/AdminNav';
import ExportButtons from '@/components/ExportButtons';
import { supabase } from '@/lib/supabase';
import { dayTotals, monthRange, summarise, type ReportLog } from '@/lib/dietReport';
import { fetchDietLogs } from '@/lib/fetchDietLogs';
import { DEFAULT_TARGETS } from '@/lib/useTargets';
import { formatDate, todayISO } from '@/lib/dietUtils';

interface Customer {
  id: string;
  full_name: string | null;
  phone: string | null;
  daily_calorie_target: number | null;
}

type Mode = 'day' | 'month';

export default function AdminReportsPage() {
  const [mode, setMode] = useState<Mode>('month');
  const [month, setMonth] = useState(() => todayISO().slice(0, 7));
  const [day, setDay] = useState(todayISO);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [logs, setLogs] = useState<ReportLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const { start, end } = mode === 'month' ? monthRange(month) : { start: day, end: day };
    Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, phone, daily_calorie_target')
        .eq('role', 'customer')
        .order('full_name'),
      fetchDietLogs(start, end),
    ])
      .then(([custs, rows]) => {
        if (cancelled) return;
        if (custs.error) throw new Error(custs.error.message);
        setCustomers((custs.data as Customer[]) ?? []);
        setLogs(rows);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setLogs([]);
        setError(e.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [mode, month, day]);

  const report = customers.map((c) => {
    const target = c.daily_calorie_target || DEFAULT_TARGETS.daily_calorie_target;
    const days = dayTotals(logs.filter((l) => l.user_id === c.id));
    return { ...c, name: c.full_name || 'Unnamed', target, days, ...summarise(days, target) };
  });

  const summaryRows = report.map((r) => ({
    Name: r.name,
    Phone: r.phone,
    ...(mode === 'month'
      ? { Month: month, 'Days logged': r.loggedDays, 'Days over target': r.overDays }
      : { Date: day }),
    Calories: r.loggedDays ? r.average.calories : null,
    'Calorie target': r.target,
    'Protein (g)': r.loggedDays ? r.average.protein_g : null,
    'Carbs (g)': r.loggedDays ? r.average.carbs_g : null,
    'Fat (g)': r.loggedDays ? r.average.fat_g : null,
  }));

  const dayWiseRows = report.flatMap((r) =>
    r.days.map((d) => ({
      Name: r.name,
      Date: d.date,
      Calories: Math.round(d.calories),
      'Calorie target': r.target,
      'Protein (g)': Math.round(d.protein_g),
      'Carbs (g)': Math.round(d.carbs_g),
      'Fat (g)': Math.round(d.fat_g),
    })),
  );

  const inputClass =
    'rounded-2xl border border-black/10 bg-card px-4 py-2 text-sm text-ink outline-none focus:border-accent';

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Diet Reports</h1>
      <AdminNav />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-full bg-card p-1">
            {(['day', 'month'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  mode === m ? 'bg-brand text-onbrand' : 'text-muted hover:text-ink'
                }`}
              >
                {m === 'day' ? 'Day wise' : 'Month wise'}
              </button>
            ))}
          </div>
          {mode === 'month' ? (
            <input
              type="month"
              value={month}
              max={todayISO().slice(0, 7)}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              aria-label="Report month"
              className={inputClass}
            />
          ) : (
            <input
              type="date"
              value={day}
              max={todayISO()}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              aria-label="Report date"
              className={inputClass}
            />
          )}
        </div>
        <ExportButtons
          fileName={mode === 'month' ? `diet-summary-${month}` : `diet-${day}`}
          rows={loading ? [] : summaryRows}
        />
      </div>

      {mode === 'month' && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs text-muted">Every customer, day by day:</span>
          <ExportButtons fileName={`diet-daywise-${month}`} rows={loading ? [] : dayWiseRows} />
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-600">Could not load the report: {error}</p>}

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-card bg-card">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/5 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3.5 font-medium">Customer</th>
                {mode === 'month' && <th className="px-5 py-3.5 font-medium">Days logged</th>}
                <th className="px-5 py-3.5 font-medium">{mode === 'month' ? 'Avg calories' : 'Calories'}</th>
                <th className="px-5 py-3.5 font-medium">Target</th>
                {mode === 'month' && <th className="px-5 py-3.5 font-medium">Days over</th>}
                <th className="px-5 py-3.5 font-medium">Protein</th>
                <th className="px-5 py-3.5 font-medium">Carbs</th>
                <th className="px-5 py-3.5 font-medium">Fat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {report.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-muted">
                    No customers yet.
                  </td>
                </tr>
              )}
              {report.map((r) => {
                const value = (n: number, unit = '') => (r.loggedDays ? `${n}${unit}` : '—');
                const over = mode === 'day' && r.overDays > 0;
                return (
                  <tr key={r.id} className="transition-colors hover:bg-black/[0.03]">
                    <td className="px-5 py-3.5">
                      <Link to={`/admin/customers/${r.id}`} className="font-medium text-ink hover:text-accent">
                        {r.name}
                      </Link>
                    </td>
                    {mode === 'month' && <td className="px-5 py-3.5 text-muted">{r.loggedDays}</td>}
                    <td className={`px-5 py-3.5 ${over ? 'font-semibold text-red-600' : 'text-ink'}`}>
                      {value(r.average.calories)}
                    </td>
                    <td className="px-5 py-3.5 text-muted">{r.target}</td>
                    {mode === 'month' && <td className="px-5 py-3.5 text-muted">{r.overDays}</td>}
                    <td className="px-5 py-3.5 text-muted">{value(r.average.protein_g, 'g')}</td>
                    <td className="px-5 py-3.5 text-muted">{value(r.average.carbs_g, 'g')}</td>
                    <td className="px-5 py-3.5 text-muted">{value(r.average.fat_g, 'g')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        {mode === 'month'
          ? 'Averages count only the days with entries.'
          : `Entries for ${formatDate(day)}. A dash means nothing was logged.`}
      </p>
    </section>
  );
}
