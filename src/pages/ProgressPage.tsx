import { useEffect, useState, type FormEvent } from 'react';
import { TrendingDown, TrendingUp, Minus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import type { ProgressEntry } from '@/lib/dietTypes';
import { formatDate, todayISO } from '@/lib/dietUtils';
import DietNav from '@/components/DietNav';
import { StatCard, TrendChart, PhotoCompare, PHOTO_SLOTS, NUMERIC_FIELDS } from '@/components/ProgressShared';
import { uploadToDrive, fetchDriveUrl } from '@/lib/drive';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

type PhotoSlot = (typeof PHOTO_SLOTS)[number]['key'];

export default function ProgressPage() {
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [entryDate, setEntryDate] = useState(todayISO());
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<Partial<Record<PhotoSlot, string>>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('progress_entries')
      .select('*')
      .order('entry_date', { ascending: true });
    setEntries((data as ProgressEntry[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSaving(true);
    const row: Record<string, unknown> = {
      entry_date: entryDate,
      notes: notes.trim() || null,
      ...Object.fromEntries(PHOTO_SLOTS.map((s) => [s.key, photos[s.key] ?? null])),
    };
    for (const f of NUMERIC_FIELDS) {
      row[f.key as string] = values[f.key as string] ? Number(values[f.key as string]) : null;
    }
    const { error: err } = await supabase
      .from('progress_entries')
      .upsert(row, { onConflict: 'user_id,entry_date' });
    setSaving(false);
    if (err) {
      setError('Could not save this entry. Please try again.');
      return;
    }
    setValues({});
    setNotes('');
    setPhotos({});
    load();
  };

  const deleteEntry = async (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    await supabase.from('progress_entries').delete().eq('id', id);
  };

  const ChangeIcon = totalChange === null ? Minus : totalChange < 0 ? TrendingDown : TrendingUp;
  const changeColor =
    totalChange === null || totalChange === 0 ? 'text-muted' : totalChange < 0 ? 'text-accent' : 'text-ink';

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">My Progress</h1>
      <p className="mt-2 text-sm text-muted">
        Log your measurements regularly — photos and numbers tell the real story.
      </p>

      <div className="mt-6">
        <DietNav />
      </div>

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <>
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
            <div className="rounded-card bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2 text-muted">
                <ChangeIcon
                  className={`h-4 w-4 ${totalChange !== null && totalChange < 0 ? 'text-accent' : 'text-muted'}`}
                />
                <span className="text-xs font-medium uppercase tracking-wide">Total Change</span>
              </div>
              <p className={`mt-2 font-display text-2xl font-bold sm:text-3xl ${changeColor}`}>
                {totalChange !== null ? `${totalChange > 0 ? '+' : ''}${totalChange} kg` : '—'}
              </p>
              <p className="mt-1 text-xs text-muted">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'} logged
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <TrendChart title="Weight Over Time" data={weightData} color="#B07D00" unit="kg" />
            <TrendChart title="Waist Over Time" data={waistData} color="#0284C7" unit="cm" />
          </div>

          <form onSubmit={handleSubmit} className="mt-8 rounded-card bg-card p-5 sm:p-7">
            <h2 className="font-display text-lg font-bold text-ink">New Entry</h2>
            <p className="mt-1 text-xs text-muted">
              Saving on a date that already has an entry updates that entry.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-ink">Date</label>
                <input
                  type="date"
                  value={entryDate}
                  max={todayISO()}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-accent"
                />
              </div>
              {NUMERIC_FIELDS.map((f) => (
                <div key={f.key as string} className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-ink">{f.label}</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    placeholder={f.placeholder}
                    value={values[f.key as string] ?? ''}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key as string]: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label className="text-sm font-medium text-ink">Notes</label>
                <textarea
                  rows={2}
                  placeholder="How are you feeling? Energy, sleep, training..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
            <PhotoUploads photos={photos} setPhotos={setPhotos} />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-5 rounded-full bg-brand px-8 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </form>

          <div className="mt-8">
            <PhotoCompare entries={entries} />
          </div>

          {entries.length > 0 && (
            <div className="mt-8 flex flex-col gap-3">
              <h2 className="font-display text-lg font-bold text-ink">All Entries</h2>
              {entries
                .slice()
                .reverse()
                .map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-card px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{formatDate(e.entry_date)}</p>
                      <p className="text-xs text-muted">
                        {[
                          e.weight_kg != null && `${Number(e.weight_kg)} kg`,
                          e.waist_cm != null && `waist ${Number(e.waist_cm)} cm`,
                          e.body_fat_percent != null && `${Number(e.body_fat_percent)}% fat`,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Measurements pending'}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteEntry(e.id)}
                      className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function PhotoUploads({
  photos,
  setPhotos,
}: {
  photos: Partial<Record<PhotoSlot, string>>;
  setPhotos: (p: Partial<Record<PhotoSlot, string>>) => void;
}) {
  const [busySlot, setBusySlot] = useState<PhotoSlot | null>(null);
  const [previews, setPreviews] = useState<Partial<Record<PhotoSlot, string>>>({});
  const { user } = useAuth();

  const handleFile = async (slot: PhotoSlot, file: File) => {
    if (!user) return;
    setBusySlot(slot);
    try {
      const fileId = await uploadToDrive(file, 'progress');
      setPhotos({ ...photos, [slot]: fileId });
      const url = await fetchDriveUrl(fileId);
      setPreviews((p) => ({ ...p, [slot]: url }));
    } catch {
      // upload failed; leave slot empty so the user can retry
    } finally {
      setBusySlot(null);
    }
  };

  return (
    <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-md">
      {PHOTO_SLOTS.map((s) => (
        <div key={s.key} className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">{s.label}</span>
          <label className="relative flex aspect-[3/4] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-black/15 bg-bg transition-colors hover:border-accent">
            {previews[s.key] ? (
              <img src={previews[s.key]} alt={s.label} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-muted">{busySlot === s.key ? 'Uploading...' : '+ Photo'}</span>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(s.key, file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      ))}
    </div>
  );
}
