import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus, Pencil, Power } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import { formatDate, todayISO } from '@/lib/dietUtils';
import AdminNav from '@/components/AdminNav';
import ExportButtons from '@/components/ExportButtons';
import AddCustomerModal from '@/components/admin/AddCustomerModal';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

interface CustomerRow {
  id: string;
  full_name: string;
  phone: string;
  service_type: string | null;
  plan_end_date: string | null;
  plan_status: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [todaysCals, setTodaysCals] = useState<Record<string, number>>({});
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const today = todayISO();
    const [custs, logs] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, phone, service_type, plan_end_date, plan_status')
        .eq('role', 'customer')
        .order('full_name'),
      supabase.from('diet_logs').select('user_id, calories').eq('log_date', today),
    ]);
    setCustomers((custs.data as CustomerRow[]) ?? []);
    const cals: Record<string, number> = {};
    for (const l of (logs.data as { user_id: string; calories: number }[]) ?? []) {
      cals[l.user_id] = (cals[l.user_id] ?? 0) + Number(l.calories);
    }
    setTodaysCals(cals);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.full_name ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q) ||
        (c.service_type ?? '').toLowerCase().includes(q)
    );
  }, [customers, query]);

  const toggleStatus = async (c: CustomerRow) => {
    const next = c.plan_status === 'deactivated' ? 'active' : 'deactivated';
    setCustomers((prev) => prev.map((p) => (p.id === c.id ? { ...p, plan_status: next } : p)));
    await supabase.from('profiles').update({ plan_status: next }).eq('id', c.id);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Customers</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
        >
          <UserPlus className="h-4 w-4" /> Add Customer
        </button>
      </div>
      <AdminNav />
      <div className="mt-4 flex justify-end">
        <ExportButtons
          fileName="customers"
          rows={filtered.map((c) => ({
            Name: c.full_name,
            Phone: c.phone,
            Service: c.service_type,
            'Plan end': c.plan_end_date,
            Status: c.plan_status,
          }))}
        />
      </div>

      <div className="relative mt-6">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, phone, or service type..."
          className={`${inputClass} pl-10`}
        />
      </div>

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card bg-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/5 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Phone</th>
                <th className="px-5 py-3.5 font-medium">Service</th>
                <th className="px-5 py-3.5 font-medium">Plan End</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Today's Cal</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted">
                    No customers found.
                  </td>
                </tr>
              )}
              {filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-black/[0.03]">
                  <td className="px-5 py-3.5">
                    <Link to={`/admin/customers/${c.id}`} className="font-medium text-ink hover:text-accent">
                      {c.full_name || 'Unnamed'}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-muted">{c.phone || '—'}</td>
                  <td className="px-5 py-3.5 text-muted capitalize">{c.service_type ?? '—'}</td>
                  <td className="px-5 py-3.5 text-muted">
                    {c.plan_end_date ? formatDate(c.plan_end_date) : '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.plan_status === 'active'
                          ? 'bg-brand/25 text-accent'
                          : c.plan_status === 'expired'
                            ? 'bg-amber-600/10 text-amber-600'
                            : 'bg-black/10 text-muted'
                      }`}
                    >
                      {c.plan_status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-muted">
                    {todaysCals[c.id] != null ? `${Math.round(todaysCals[c.id])} kcal` : '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setEditing(c)}
                        className="rounded-full p-2 text-muted transition-colors hover:text-accent"
                        aria-label="Edit customer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toggleStatus(c)}
                        className="rounded-full p-2 text-muted transition-colors hover:text-amber-600"
                        aria-label={c.plan_status === 'deactivated' ? 'Activate' : 'Deactivate'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <AddCustomerModal
          onClose={() => setShowAdd(false)}
          onCreated={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}
      {editing && <EditCustomerModal customer={editing} onClose={() => setEditing(null)} onSaved={load} />}
    </section>
  );
}

function EditCustomerModal({
  customer,
  onClose,
  onSaved,
}: {
  customer: CustomerRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(customer.full_name ?? '');
  const [phone, setPhone] = useState(customer.phone ?? '');
  const [serviceType, setServiceType] = useState(customer.service_type ?? 'gym');
  const [planEnd, setPlanEnd] = useState(customer.plan_end_date ?? '');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await supabase
      .from('profiles')
      .update({
        full_name: fullName || null,
        phone: phone || null,
        service_type: serviceType,
        plan_end_date: planEnd || null,
      })
      .eq('id', customer.id);
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <form onSubmit={submit} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-ink">Edit Customer</h3>
        <div className="mt-4 flex flex-col gap-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={inputClass} />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className={inputClass} />
          <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className={inputClass}>
            {['gym', 'home', 'online', 'gym+home', 'gym+online', 'home+online', 'all'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-muted">Plan end date</label>
            <input type="date" value={planEnd} onChange={(e) => setPlanEnd(e.target.value)} className={inputClass} />
          </div>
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
