import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, CalendarCheck, AlertCircle, FileText, ClipboardList, Droplets } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import { formatDate, todayISO, addDaysISO } from '@/lib/dietUtils';
import AdminNav from '@/components/AdminNav';

interface CustomerRow {
  id: string;
  full_name: string;
  phone: string;
  plan_status: string;
  plan_end_date: string | null;
}

export default function AdminDashboardPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [todaysLoggers, setTodaysLoggers] = useState<Set<string>>(new Set());
  const [newEnquiries, setNewEnquiries] = useState(0);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const today = todayISO();
    Promise.all([
      supabase.from('profiles').select('id, full_name, phone, plan_status, plan_end_date').eq('role', 'customer'),
      supabase.from('diet_logs').select('user_id').eq('log_date', today),
      supabase.from('enquiries').select('id, status').eq('status', 'new'),
    ]).then(([custs, logs, enq]) => {
      setCustomers((custs.data as CustomerRow[]) ?? []);
      setTodaysLoggers(new Set((logs.data as { user_id: string }[] ?? []).map((l) => l.user_id)));
      setNewEnquiries((enq.data as { id: string }[]).length);
      setLoading(false);
    });
  }, [user]);

  const active = customers.filter((c) => c.plan_status === 'active');
  const expired = customers.filter((c) => c.plan_status === 'expired');
  const deactivated = customers.filter((c) => c.plan_status === 'deactivated');
  const weekFromNow = addDaysISO(todayISO(), 7);
  const expiringSoon = active.filter(
    (c) => c.plan_end_date && c.plan_end_date <= weekFromNow
  );
  const notLogged = customers.filter((c) => c.plan_status === 'active' && !todaysLoggers.has(c.id));

  if (loading) {
    return <p className="mt-12 text-center text-muted">Loading...</p>;
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Dashboard</h1>
      <AdminNav />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-muted">
            <Users className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium uppercase tracking-wide">Total Customers</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{customers.length}</p>
          <p className="mt-1 text-xs text-muted">{active.length} active · {deactivated.length} deactivated</p>
        </div>
        <div className="rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-muted">
            <ClipboardList className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium uppercase tracking-wide">Active vs Expired</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">
            {active.length} <span className="text-lg text-muted">/ {expired.length}</span>
          </p>
          <p className="mt-1 text-xs text-muted">active vs expired plans</p>
        </div>
        <div className="rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-muted">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-medium uppercase tracking-wide">Expiring in 7 Days</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{expiringSoon.length}</p>
          <p className="mt-1 text-xs text-muted">need renewal soon</p>
        </div>
        <div className="rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-muted">
            <CalendarCheck className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium uppercase tracking-wide">Logged Diet Today</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">
            {todaysLoggers.size}
            <span className="text-lg text-muted"> / {active.length}</span>
          </p>
          <p className="mt-1 text-xs text-muted">of active customers</p>
        </div>
        <div className="rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-muted">
            <FileText className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium uppercase tracking-wide">New Enquiries</span>
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{newEnquiries}</p>
          <p className="mt-1 text-xs text-muted">awaiting follow-up</p>
        </div>
      </div>

      <div className="mt-8 rounded-card bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Droplets className="h-5 w-5 text-amber-600" />
          <h2 className="font-display text-lg font-bold text-ink">
            Haven't Logged Diet Today ({notLogged.length})
          </h2>
        </div>
        {notLogged.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Everyone logged today. Great compliance!</p>
        ) : (
          <div className="mt-3 flex flex-col divide-y divide-black/5">
            {notLogged.map((c) => (
              <Link
                key={c.id}
                to={`/admin/customers/${c.id}`}
                className="flex items-center justify-between py-3 transition-colors hover:text-accent"
              >
                <span className="text-sm font-medium text-ink">{c.full_name || 'Unnamed customer'}</span>
                <span className="text-xs text-muted">{c.phone || 'No phone'}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {expiringSoon.length > 0 && (
        <div className="mt-6 rounded-card bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <h2 className="font-display text-lg font-bold text-ink">Plans Expiring Soon</h2>
          </div>
          <div className="mt-3 flex flex-col divide-y divide-black/5">
            {expiringSoon.map((c) => (
              <Link
                key={c.id}
                to={`/admin/customers/${c.id}`}
                className="flex items-center justify-between py-3 transition-colors hover:text-accent"
              >
                <span className="text-sm font-medium text-ink">{c.full_name || 'Unnamed customer'}</span>
                <span className="text-xs text-muted">
                  ends {c.plan_end_date ? formatDate(c.plan_end_date) : '—'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
