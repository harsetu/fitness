import { useEffect, useState } from 'react';
import { FileText, Dumbbell, Apple, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import DietNav from '@/components/DietNav';
import { fetchDriveUrl } from '@/lib/drive';

interface Plan {
  id: string;
  type: 'diet' | 'workout';
  title: string;
  file_url: string;
  created_at: string;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from('plans')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setPlans((data as Plan[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  useEffect(() => {
    if (!plans) return;
    let cancelled = false;
    Promise.all(
      plans.map(async (p) => {
        try {
          return [p.id, await fetchDriveUrl(p.file_url)] as const;
        } catch {
          return [p.id, ''] as const;
        }
      })
    ).then((pairs) => {
      if (!cancelled) setUrls(Object.fromEntries(pairs.filter(([, u]) => u)));
    });
    return () => {
      cancelled = true;
    };
  }, [plans]);

  const byType = (type: 'diet' | 'workout') => plans?.filter((p) => p.type === type) ?? [];

  const PlanCard = ({ plan, Icon, accent }: { plan: Plan; Icon: typeof FileText; accent: string }) => (
    <a
      href={urls[plan.id]}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-4 rounded-card bg-card p-5 transition-transform hover:-translate-y-0.5 sm:p-6"
    >
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${accent}1A`, color: accent }}
      >
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-semibold text-ink">{plan.title}</h3>
        <p className="text-xs text-muted">
          Uploaded {new Date(plan.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      </div>
      <Download className="h-5 w-5 shrink-0 text-muted transition-colors group-hover:text-accent" />
    </a>
  );

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">My Plans</h1>
      <p className="mt-2 text-sm text-muted">
        Your personal diet and workout plans, uploaded by your trainer.
      </p>

      <div className="mt-6">
        <DietNav />
      </div>

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : !plans || plans.length === 0 ? (
        <div className="mt-10 rounded-card bg-card p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">No plans yet</p>
          <p className="mt-2 text-sm text-muted">
            Your trainer hasn't uploaded any plans for you. Check back soon.
          </p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {(
            [
              { type: 'diet' as const, label: 'Diet Plans', Icon: Apple, accent: '#5F8700' },
              { type: 'workout' as const, label: 'Workout Plans', Icon: Dumbbell, accent: '#0284C7' },
            ]
          ).map(({ type, label, Icon, accent }) =>
            byType(type).length > 0 ? (
              <div key={type}>
                <h2 className="mb-3 font-display text-lg font-bold text-ink">{label}</h2>
                <div className="flex flex-col gap-3">
                  {byType(type).map((p) => (
                    <PlanCard key={p.id} plan={p} Icon={Icon} accent={accent} />
                  ))}
                </div>
              </div>
            ) : null
          )}
        </div>
      )}
    </section>
  );
}
