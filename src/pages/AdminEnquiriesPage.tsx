import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import AdminNav from '@/components/AdminNav';
import ExportButtons from '@/components/ExportButtons';

interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  goal: string | null;
  training_type: string | null;
  message: string | null;
  status: 'new' | 'contacted' | 'closed';
  created_at: string;
}

const STATUSES = ['new', 'contacted', 'closed'] as const;

export default function AdminEnquiriesPage() {
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError('Could not load enquiries.');
        setRows((data as Enquiry[]) ?? []);
        setLoading(false);
      });
  }, []);

  const setStatus = async (id: string, status: Enquiry['status']) => {
    setError(null);
    const { error: err } = await supabase.from('enquiries').update({ status }).eq('id', id);
    if (err) {
      setError('Could not update the status.');
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Enquiries</h1>
        <ExportButtons
          fileName="enquiries"
          rows={rows.map((r) => ({
            Date: new Date(r.created_at).toLocaleString('en-IN'),
            Name: r.name,
            Phone: r.phone,
            Email: r.email,
            Goal: r.goal,
            'Training type': r.training_type,
            Message: r.message,
            Status: r.status,
          }))}
        />
      </div>
      <AdminNav />
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-card bg-card p-8 text-center text-sm text-muted">No enquiries yet.</p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-card bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-ink">{r.name}</p>
                  <a href={`tel:${r.phone}`} className="text-sm text-accent hover:underline">
                    {r.phone}
                  </a>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => setStatus(r.id, e.target.value as Enquiry['status'])}
                  aria-label={`Status for ${r.name}`}
                  className="rounded-full border border-black/15 bg-bg px-3 py-1.5 text-xs font-medium capitalize text-ink outline-none focus:border-accent"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 text-xs text-muted">
                {[r.goal, r.training_type, new Date(r.created_at).toLocaleDateString('en-IN')]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {r.message && <p className="mt-2 text-sm text-ink/90">{r.message}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
