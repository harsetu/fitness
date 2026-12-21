import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, X, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { TestimonialRow } from '@/lib/contentHooks';
import AdminNav from '@/components/AdminNav';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function AdminTestimonialsPage() {
  const [rows, setRows] = useState<TestimonialRow[]>([]);
  const [editing, setEditing] = useState<TestimonialRow | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('testimonials').select('*').order('sort_order');
    setRows((data as TestimonialRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const deleteRow = async (id: string) => {
    setRows((prev) => prev.filter((x) => x.id !== id));
    await supabase.from('testimonials').delete().eq('id', id);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Testimonials</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>
      <AdminNav />

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-card bg-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-ink">{r.name}</span>
                    {r.result && (
                      <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs text-accent">{r.result}</span>
                    )}
                    {!r.is_published && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2.5 py-0.5 text-xs text-muted">
                        <EyeOff className="h-3 w-3" /> hidden
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted">{r.text}</p>
                  {r.video_url && <p className="mt-1 text-xs text-accent">Has video testimonial</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => setEditing(r)}
                    className="rounded-full p-2 text-muted transition-colors hover:text-accent"
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteRow(r.id)}
                    className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {rows.length === 0 && (
            <p className="rounded-card bg-card p-8 text-center text-sm text-muted">No testimonials yet.</p>
          )}
        </div>
      )}

      {(showAdd || editing) && (
        <TestimonialModal
          row={editing}
          onClose={() => {
            setShowAdd(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowAdd(false);
            setEditing(null);
            load();
          }}
        />
      )}
    </section>
  );
}

function TestimonialModal({
  row,
  onClose,
  onSaved,
}: {
  row: TestimonialRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(row?.name ?? '');
  const [result, setResult] = useState(row?.result ?? '');
  const [text, setText] = useState(row?.text ?? '');
  const [rating, setRating] = useState(String(row?.rating ?? 5));
  const [videoUrl, setVideoUrl] = useState(row?.video_url ?? '');
  const [published, setPublished] = useState(row?.is_published ?? true);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      result: result.trim() || null,
      text: text.trim(),
      rating: Number(rating) || 5,
      video_url: videoUrl.trim() || null,
      is_published: published,
    };
    if (row) {
      await supabase.from('testimonials').update(payload).eq('id', row.id);
    } else {
      await supabase.from('testimonials').insert(payload);
    }
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-4 sm:items-center">
      <form onSubmit={submit} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">{row ? 'Edit' : 'Add'} Testimonial</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Client name" className={inputClass} />
          <input value={result} onChange={(e) => setResult(e.target.value)} placeholder="Result (e.g. Lost 8 kg)" className={inputClass} />
          <textarea required rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Review text" className={`${inputClass} resize-none`} />
          <div className="grid grid-cols-2 gap-3">
            <select value={rating} onChange={(e) => setRating(e.target.value)} className={inputClass}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-4 w-4 accent-accent" />
              Published
            </label>
          </div>
          <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Video testimonial YouTube URL (optional)" className={inputClass} />
        </div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
