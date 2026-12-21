import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/components/admin/ProfilePlanTab';
import ProfilePlanTab from '@/components/admin/ProfilePlanTab';
import AdminDietTab from '@/components/admin/AdminDietTab';
import AdminProgressTab from '@/components/admin/AdminProgressTab';
import AdminVideosTab from '@/components/admin/AdminVideosTab';
import AdminPlansTab from '@/components/admin/AdminPlansTab';
import { DEFAULT_TARGETS } from '@/lib/useTargets';
import AdminFeedbackTab from '@/components/admin/AdminFeedbackTab';

type TabKey = 'profile' | 'diet' | 'progress' | 'videos' | 'plans' | 'feedback';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'Profile & Plan' },
  { key: 'diet', label: 'Diet' },
  { key: 'progress', label: 'Progress' },
  { key: 'videos', label: 'Videos' },
  { key: 'plans', label: 'Plans' },
  { key: 'feedback', label: 'Feedback' },
];

export default function AdminCustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<TabKey>('profile');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select(
        'id, full_name, phone, email, service_type, plan_start_date, plan_end_date, plan_status, daily_calorie_target, protein_target_g, carbs_target_g, fat_target_g'
      )
      .eq('id', id)
      .maybeSingle();
    setProfile(data as Profile | null);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading) return <p className="mt-12 text-center text-muted">Loading...</p>;
  if (!profile)
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-center text-muted">Customer not found.</p>
        <div className="mt-4 text-center">
          <Link to="/admin/customers" className="text-sm text-accent hover:underline">
            Back to customers
          </Link>
        </div>
      </section>
    );

  const targets = {
    daily_calorie_target: profile.daily_calorie_target || DEFAULT_TARGETS.daily_calorie_target,
    protein_target_g: profile.protein_target_g || DEFAULT_TARGETS.protein_target_g,
    carbs_target_g: profile.carbs_target_g || DEFAULT_TARGETS.carbs_target_g,
    fat_target_g: profile.fat_target_g || DEFAULT_TARGETS.fat_target_g,
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All customers
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
        {profile.full_name || 'Unnamed customer'}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {profile.phone || 'No phone'} · <span className="capitalize">{profile.plan_status}</span>
      </p>

      <nav className="mt-6 flex flex-wrap gap-1 rounded-full bg-card p-1 sm:w-fit">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key ? 'bg-brand text-onbrand' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'profile' && <ProfilePlanTab profile={profile} onSaved={load} />}
        {tab === 'diet' && <AdminDietTab customerId={profile.id} targets={targets} />}
        {tab === 'progress' && <AdminProgressTab customerId={profile.id} />}
        {tab === 'videos' && <AdminVideosTab customerId={profile.id} />}
        {tab === 'plans' && <AdminPlansTab customerId={profile.id} />}
        {tab === 'feedback' && <AdminFeedbackTab customerId={profile.id} />}
      </div>
    </section>
  );
}
