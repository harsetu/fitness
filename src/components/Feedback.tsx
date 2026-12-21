import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import type { Feedback } from '@/lib/dietTypes';
import { formatDate } from '@/lib/dietUtils';

/** Trainer feedback for a single day (used inside the diet day view). */
export default function DayFeedback({ logDate }: { logDate: string }) {
  const [items, setItems] = useState<Feedback[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    supabase
      .from('feedback')
      .select('*')
      .eq('user_id', user.id)
      .eq('log_date', logDate)
      .order('created_at', { ascending: true })
      .then(({ data }) => setItems((data as Feedback[]) ?? []));
  }, [user, logDate]);

  if (items.length === 0) return null;

  return (
    <div className="rounded-card border border-accent/25 bg-brand/[0.06] p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-accent" />
        <h2 className="font-display text-base font-bold text-ink">
          Trainer Feedback · {formatDate(logDate)}
        </h2>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {items.map((f) => (
          <p key={f.id} className="text-sm leading-relaxed text-ink/90">
            {f.message}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Latest trainer feedback block (used at the top of the diet page). */
export function LatestFeedback() {
  const [latest, setLatest] = useState<Feedback | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    supabase
      .from('feedback')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => setLatest((data as Feedback[])[0] ?? null));
  }, [user]);

  if (!latest) return null;

  return (
    <div className="rounded-card border border-accent/25 bg-brand/[0.06] p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-accent" />
        <h2 className="font-display text-base font-bold text-ink">Latest Trainer Feedback</h2>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink/90">{latest.message}</p>
      <p className="mt-1 text-xs text-muted">{formatDate(latest.log_date)}</p>
    </div>
  );
}
