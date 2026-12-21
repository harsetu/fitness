import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/lib/dietUtils';
import { DEFAULT_TARGETS } from '@/lib/useTargets';

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  service_type: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
  plan_status: string;
  daily_calorie_target: number;
  protein_target_g: number;
  carbs_target_g: number;
  fat_target_g: number;
}

export const SERVICE_TYPES = ['gym', 'home', 'online', 'gym+home', 'gym+online', 'home+online', 'all'];

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function ProfilePlanTab({
  profile,
  onSaved,
}: {
  profile: Profile;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [serviceType, setServiceType] = useState(profile.service_type ?? 'gym');
  const [planStart, setPlanStart] = useState(profile.plan_start_date ?? '');
  const [planEnd, setPlanEnd] = useState(profile.plan_end_date ?? '');
  const [planStatus, setPlanStatus] = useState(profile.plan_status);
  const [cal, setCal] = useState(String(profile.daily_calorie_target || DEFAULT_TARGETS.daily_calorie_target));
  const [protein, setProtein] = useState(String(profile.protein_target_g || DEFAULT_TARGETS.protein_target_g));
  const [carbs, setCarbs] = useState(String(profile.carbs_target_g || DEFAULT_TARGETS.carbs_target_g));
  const [fat, setFat] = useState(String(profile.fat_target_g || DEFAULT_TARGETS.fat_target_g));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName || null,
        phone: phone || null,
        service_type: serviceType,
        plan_start_date: planStart || null,
        plan_end_date: planEnd || null,
        plan_status: planStatus,
        daily_calorie_target: Number(cal) || 2000,
        protein_target_g: Number(protein) || 120,
        carbs_target_g: Number(carbs) || 220,
        fat_target_g: Number(fat) || 65,
      })
      .eq('id', profile.id);
    setSaving(false);
    if (!error) {
      setSaved(true);
      onSaved();
    }
  };

  return (
    <form onSubmit={submit} className="rounded-card bg-card p-5 sm:p-7">
      <h2 className="font-display text-lg font-bold text-ink">Profile & Plan</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Full name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Email (sign-in)</label>
          <input type="email" value={profile.email ?? ''} readOnly className={`${inputClass} text-muted`} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Service type</label>
          <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className={inputClass}>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Plan start</label>
          <input type="date" value={planStart} onChange={(e) => setPlanStart(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Plan end</label>
          <input type="date" value={planEnd} onChange={(e) => setPlanEnd(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-ink">Plan status</label>
          <select value={planStatus} onChange={(e) => setPlanStatus(e.target.value)} className={inputClass}>
            {['active', 'expired', 'deactivated'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <h3 className="mt-6 font-display text-base font-bold text-ink">Daily Targets</h3>
      <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Calories (kcal)', value: cal, set: setCal },
          { label: 'Protein (g)', value: protein, set: setProtein },
          { label: 'Carbs (g)', value: carbs, set: setCarbs },
          { label: 'Fat (g)', value: fat, set: setFat },
        ].map((f) => (
          <div key={f.label} className="flex flex-col gap-2">
            <label className="text-xs font-medium text-muted">{f.label}</label>
            <input type="number" min={0} value={f.value} onChange={(e) => f.set(e.target.value)} className={inputClass} />
          </div>
        ))}
      </div>

      {saved && <p className="mt-4 text-sm text-accent">Saved.</p>}
      <button
        type="submit"
        disabled={saving}
        className="mt-5 rounded-full bg-brand px-8 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
      <p className="mt-3 text-xs text-muted">
        Started {profile.plan_start_date ? formatDate(profile.plan_start_date) : '—'} · Plan ends{' '}
        {profile.plan_end_date ? formatDate(profile.plan_end_date) : '—'}
      </p>
      <Link to="/admin/customers" className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-accent">
        <ArrowLeft className="h-3 w-3" /> Back to all customers
      </Link>
    </form>
  );
}
