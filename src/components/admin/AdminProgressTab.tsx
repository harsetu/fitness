import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { ProgressEntry } from '@/lib/dietTypes';
import { formatDate } from '@/lib/dietUtils';
import { StatCard, TrendChart, PhotoCompare } from '@/components/ProgressShared';

export default function AdminProgressTab({ customerId }: { customerId: string }) {
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase
      .from('progress_entries')
      .select('*')
      .eq('user_id', customerId)
      .order('entry_date', { ascending: true })
      .then(({ data }) => {
        setEntries((data as ProgressEntry[]) ?? []);
        setLoading(false);
      });
  }, [customerId]);

  if (loading) return <p className="mt-8 text-center text-muted">Loading...</p>;

  const first = entries[0];
  const latest = entries[entries.length - 1];
  const firstWeight = first?.weight_kg != null ? Number(first.weight_kg) : null;
  const latestWeight = latest?.weight_kg != null ? Number(latest.weight_kg) : null;
  const totalChange =
    firstWeight !== null && latestWeight !== null
      ? Math.round((latestWeight - firstWeight) * 10) / 10
      : null;

  const weightData = entries.map((e) => ({
    label: formatDate(e.entry_date),
    value: e.weight_kg != null ? Number(e.weight_kg) : null,
  }));
  const waistData = entries.map((e) => ({
    label: formatDate(e.entry_date),
    value: e.waist_cm != null ? Number(e.waist_cm) : null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Starting Weight"
          value={firstWeight !== null ? `${firstWeight} kg` : '—'}
          hint={first ? formatDate(first.entry_date) : 'No entries yet'}
        />
        <StatCard
          label="Current Weight"
          value={latestWeight !== null ? `${latestWeight} kg` : '—'}
          hint={latest ? formatDate(latest.entry_date) : 'No entries yet'}
        />
        <StatCard
          label="Total Change"
          value={totalChange !== null ? `${totalChange > 0 ? '+' : ''}${totalChange} kg` : '—'}
          hint={`${entries.length} entries logged`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TrendChart title="Weight Over Time" data={weightData} color="#B07D00" unit="kg" />
        <TrendChart title="Waist Over Time" data={waistData} color="#0284C7" unit="cm" />
      </div>

      <PhotoCompare entries={entries} />

      {entries.length > 0 && (
        <div className="rounded-card bg-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-ink">Notes History</h2>
          <div className="mt-3 flex flex-col gap-3">
            {entries
              .slice()
              .reverse()
              .filter((e) => e.notes)
              .map((e) => (
                <div key={e.id} className="rounded-2xl bg-black/5 p-4">
                  <p className="text-xs font-medium text-accent">{formatDate(e.entry_date)}</p>
                  <p className="mt-1 text-sm text-ink/90">{e.notes}</p>
                </div>
              ))}
            {entries.every((e) => !e.notes) && (
              <p className="text-sm text-muted">No notes in any entry yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
