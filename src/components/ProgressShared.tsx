import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Scale } from 'lucide-react';
import type { ProgressEntry } from '@/lib/dietTypes';
import { formatDate } from '@/lib/dietUtils';
import { fetchDriveUrl } from '@/lib/drive';

export const PHOTO_SLOTS = [
  { key: 'photo_front_url' as const, label: 'Front' },
  { key: 'photo_side_url' as const, label: 'Side' },
  { key: 'photo_back_url' as const, label: 'Back' },
];

export const NUMERIC_FIELDS: { key: keyof ProgressEntry; label: string; placeholder: string }[] = [
  { key: 'weight_kg', label: 'Weight (kg)', placeholder: 'e.g. 72.5' },
  { key: 'body_fat_percent', label: 'Body fat (%)', placeholder: 'e.g. 22' },
  { key: 'chest_cm', label: 'Chest (cm)', placeholder: 'e.g. 98' },
  { key: 'waist_cm', label: 'Waist (cm)', placeholder: 'e.g. 84' },
  { key: 'hips_cm', label: 'Hips (cm)', placeholder: 'e.g. 96' },
  { key: 'arms_cm', label: 'Arms (cm)', placeholder: 'e.g. 32' },
  { key: 'thighs_cm', label: 'Thighs (cm)', placeholder: 'e.g. 55' },
];

export function StatCard({
  label,
  value,
  hint,
  Icon = Scale,
}: {
  label: string;
  value: string;
  hint?: string;
  Icon?: typeof Scale;
}) {
  return (
    <div className="rounded-card bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2 text-muted">
        <Icon className="h-4 w-4 text-accent" />
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function TrendChart({
  title,
  data,
  color,
  unit,
}: {
  title: string;
  data: { label: string; value: number | null }[];
  color: string;
  unit: string;
}) {
  const filled = data.filter((d) => d.value !== null);
  return (
    <div className="rounded-card bg-card p-5 sm:p-6">
      <h2 className="mb-4 font-display text-lg font-bold text-ink">{title}</h2>
      {filled.length < 2 ? (
        <p className="flex h-56 items-center justify-center text-sm text-muted">
          Log at least two entries to see your trend.
        </p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#EBE4D3" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#645E52', fontSize: 10 }} />
              <YAxis
                tick={{ fill: '#645E52', fontSize: 11 }}
                domain={['auto', 'auto']}
                tickFormatter={(v: number) => v.toFixed(0)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid rgba(0,0,0,0.1)',
                  borderRadius: '12px',
                  color: '#17140F',
                  fontSize: '12px',
                }}
                formatter={(value) => (value === null ? ['—', unit] : [`${value} ${unit}`, ''])}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2.5}
                dot={{ r: 3, fill: color, strokeWidth: 0 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function PhotoCompare({ entries }: { entries: ProgressEntry[] }) {
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  const byDate = new Map(entries.map((e) => [e.entry_date, e]));
  const withPhotos = entries.filter((e) => PHOTO_SLOTS.some((s) => e[s.key]));
  const entryA = compareA ? byDate.get(compareA) : undefined;
  const entryB = compareB ? byDate.get(compareB) : undefined;

  useEffect(() => {
    if (!withPhotos.length) return;
    let cancelled = false;
    const paths = withPhotos.flatMap((e) =>
      PHOTO_SLOTS.map((s) => e[s.key]).filter((p): p is string => !!p)
    );
    Promise.all(
      paths.map(async (p) => {
        try {
          return [p, await fetchDriveUrl(p)] as const;
        } catch {
          return [p, ''] as const;
        }
      })
    ).then((pairs) => {
      if (!cancelled) setPhotoUrls(Object.fromEntries(pairs.filter(([, u]) => u)));
    });
    return () => {
      cancelled = true;
    };
  }, [entries]);

  const side = (
    entry: ProgressEntry | undefined,
    value: string,
    onPick: (date: string) => void,
    placeholder: string
  ) => (
    <div className="flex flex-col gap-3">
      <select
        value={value}
        onChange={(e) => onPick(e.target.value)}
        className="rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
      >
        <option value="">{placeholder}</option>
        {withPhotos
          .slice()
          .reverse()
          .map((e) => (
            <option key={e.id} value={e.entry_date}>
              {formatDate(e.entry_date)}
            </option>
          ))}
      </select>
      {entry ? (
        <div className="grid grid-cols-3 gap-2">
          {PHOTO_SLOTS.map((s) => {
            const path = entry[s.key];
            const url = path ? photoUrls[path] : null;
            return (
              <div key={s.key} className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-black/5">
                {url ? (
                  <img src={url} alt={`${s.label} view`} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] text-muted">No photo</div>
                )}
                <span className="absolute bottom-1 left-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] text-white">
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex aspect-[3/4] items-center justify-center rounded-2xl bg-black/5 text-xs text-muted sm:aspect-auto sm:h-40">
          Pick a date with photos
        </div>
      )}
    </div>
  );

  return (
    <div className="rounded-card bg-card p-5 sm:p-7">
      <h2 className="font-display text-lg font-bold text-ink">Photo Comparison</h2>
      {withPhotos.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No progress photos uploaded yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {side(entryA, compareA, setCompareA, 'First date')}
          {side(entryB, compareB, setCompareB, 'Second date')}
        </div>
      )}
    </div>
  );
}
