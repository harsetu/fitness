import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { todayISO } from '@/lib/dietUtils';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function AddCustomerModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState('gym');
  const [planStart, setPlanStart] = useState(todayISO());
  const [planEnd, setPlanEnd] = useState('');
  const [calTarget, setCalTarget] = useState('2000');
  const [protein, setProtein] = useState('120');
  const [carbs, setCarbs] = useState('220');
  const [fat, setFat] = useState('65');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setError('Your session expired. Sign in again.');
      setSaving(false);
      return;
    }
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-customer`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          fullName,
          phone,
          serviceType,
          planStartDate: planStart || null,
          planEndDate: planEnd || null,
          dailyCalorieTarget: Number(calTarget) || 2000,
          proteinTargetG: Number(protein) || 120,
          carbsTargetG: Number(carbs) || 220,
          fatTargetG: Number(fat) || 65,
        }),
      }
    );
    const body = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(body.error ?? 'Could not create the customer.');
      return;
    }
    onCreated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-4 sm:items-center">
      <form onSubmit={submit} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">Add Customer</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">Creates the sign-in account and profile in one step.</p>
        <div className="mt-4 flex flex-col gap-3">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (sign-in)" className={inputClass} />
          <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className={inputClass} />
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={inputClass} />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className={inputClass} />
          <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className={inputClass}>
            {['gym', 'home', 'online', 'gym+home', 'gym+online', 'home+online', 'all'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">Plan start</label>
              <input type="date" value={planStart} onChange={(e) => setPlanStart(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">Plan end</label>
              <input type="date" value={planEnd} onChange={(e) => setPlanEnd(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">kcal</label>
              <input type="number" value={calTarget} onChange={(e) => setCalTarget(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">P g</label>
              <input type="number" value={protein} onChange={(e) => setProtein(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">C g</label>
              <input type="number" value={carbs} onChange={(e) => setCarbs(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted">F g</label>
              <input type="number" value={fat} onChange={(e) => setFat(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={saving} className="mt-5 w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-onbrand disabled:opacity-50">
          {saving ? 'Creating...' : 'Create Customer'}
        </button>
      </form>
    </div>
  );
}
