import { useEffect, useRef, useState } from 'react';
import { Upload, FileText, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import DietNav from '@/components/DietNav';
import { uploadToDrive } from '@/lib/drive';

interface Plan {
  id: string;
  type: 'diet' | 'workout';
  title: string;
  file_url: string;
  created_at: string;
}

export default function AdminPlansTab({ customerId }: { customerId: string }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [type, setType] = useState<'diet' | 'workout'>('diet');
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dietNavRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const { data } = await supabase
      .from('plans')
      .select('*')
      .eq('user_id', customerId)
      .order('created_at', { ascending: false });
    setPlans((data as Plan[]) ?? []);
  };

  useEffect(() => {
    load();
  }, [customerId]);

  const upload = async (file: File) => {
    if (!title.trim()) {
      setError('Give the plan a title first.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const fileId = await uploadToDrive(file, 'plans', customerId);
      const { error: insErr } = await supabase.from('plans').insert({
        user_id: customerId,
        type,
        title: title.trim(),
        file_url: fileId,
      });
      if (insErr) {
        setError('File uploaded but saving failed.');
        setUploading(false);
        return;
      }
      setTitle('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const deletePlan = async (p: Plan) => {
    setPlans((prev) => prev.filter((x) => x.id !== p.id));
    await supabase.from('plans').delete().eq('id', p.id);
  };

  const dietPlans = plans.filter((p) => p.type === 'diet');
  const workoutPlans = plans.filter((p) => p.type === 'workout');

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-card bg-card p-5 sm:p-7">
        <h2 className="font-display text-lg font-bold text-ink">Upload Plan</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'diet' | 'workout')}
            className="rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink outline-none focus:border-accent"
          >
            <option value="diet">Diet plan</option>
            <option value="workout">Workout plan</option>
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Plan title (e.g. July Cut — Phase 1)"
            className="flex-1 rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none focus:border-accent"
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload PDF'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = '';
            }}
          />
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      {(
        [
          { label: 'Diet Plans', plans: dietPlans },
          { label: 'Workout Plans', plans: workoutPlans },
        ]
      ).map(({ label, plans: list }) =>
        list.length > 0 ? (
          <div key={label} className="rounded-card bg-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-ink">{label}</h3>
            <div className="mt-3 flex flex-col divide-y divide-black/5">
              {list.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-4 w-4 shrink-0 text-accent" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{p.title}</p>
                      <p className="text-xs text-muted">
                        {new Date(p.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deletePlan(p)}
                    className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                    aria-label="Delete plan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null
      )}
      <div ref={dietNavRef} className="hidden">
        <DietNav />
      </div>
    </div>
  );
}
