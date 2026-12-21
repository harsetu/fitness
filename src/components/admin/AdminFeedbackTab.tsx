import { useEffect, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Feedback } from '@/lib/dietTypes';
import { formatDate, todayISO } from '@/lib/dietUtils';

export default function AdminFeedbackTab({ customerId }: { customerId: string }) {
  const [items, setItems] = useState<Feedback[]>([]);
  const [logDate, setLogDate] = useState(todayISO());
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from('feedback')
      .select('*')
      .eq('user_id', customerId)
      .order('created_at', { ascending: false });
    setItems((data as Feedback[]) ?? []);
  };

  useEffect(() => {
    load();
  }, [customerId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSaving(true);
    await supabase.from('feedback').insert({
      user_id: customerId,
      log_date: logDate,
      message: message.trim(),
    });
    setMessage('');
    setSaving(false);
    load();
  };

  const byDate = new Map<string, Feedback[]>();
  for (const f of items) {
    const list = byDate.get(f.log_date) ?? [];
    list.push(f);
    byDate.set(f.log_date, list);
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="rounded-card bg-card p-5 sm:p-7">
        <h2 className="font-display text-lg font-bold text-ink">Write Feedback</h2>
        <p className="mt-1 text-sm text-muted">
          The customer sees this on their diet page for that date.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <input
            type="date"
            value={logDate}
            onChange={(e) => setLogDate(e.target.value)}
            className="rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink outline-none focus:border-accent sm:w-48"
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Great compliance this week — let's add 10 min of cardio..."
            className="w-full resize-none rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={saving || !message.trim()}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {saving ? 'Sending...' : 'Send Feedback'}
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <div className="flex flex-col gap-4">
          {[...byDate.entries()].map(([date, list]) => (
            <div key={date} className="rounded-card bg-card p-5 sm:p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">
                {formatDate(date)}
              </h3>
              <div className="mt-2 flex flex-col gap-2">
                {list.map((f) => (
                  <p key={f.id} className="text-sm leading-relaxed text-ink/90">
                    {f.message}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
