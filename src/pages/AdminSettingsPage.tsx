import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import type { SiteSettings } from '@/lib/contentHooks';
import AdminNav from '@/components/AdminNav';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function AdminSettingsPage() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => setS(data as SiteSettings | null));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!s) return;
    setSaving(true);
    setSaved(false);
    const { error } = await supabase
      .from('site_settings')
      .update({
        youtube_url: s.youtube_url || null,
        instagram_url: s.instagram_url || null,
        whatsapp_number: s.whatsapp_number || null,
        phone: s.phone || null,
        email: s.email || null,
        city: s.city || null,
        price_gym: s.price_gym ?? null,
        price_home: s.price_home ?? null,
        price_online: s.price_online ?? null,
      })
      .eq('id', 1);
    setSaving(false);
    if (!error) setSaved(true);
  };

  const field = (key: keyof SiteSettings, label: string, placeholder = '') => (
    <div key={key} className="flex flex-col gap-2">
      <label className="text-sm font-medium text-ink">{label}</label>
      <input
        value={s?.[key] ?? ''}
        onChange={(e) => setS({ ...s, [key]: e.target.value } as SiteSettings)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Site Settings</h1>
      <AdminNav />

      {!s ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <form onSubmit={submit} className="mt-6 rounded-card bg-card p-5 sm:p-7">
          <h2 className="font-display text-lg font-bold text-ink">Contact & Social</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field('phone', 'Phone')}
            {field('email', 'Email')}
            {field('city', 'City')}
            {field('whatsapp_number', 'WhatsApp number', '919999999999')}
            {field('youtube_url', 'YouTube URL')}
            {field('instagram_url', 'Instagram URL')}
          </div>

          <h2 className="mt-8 font-display text-lg font-bold text-ink">Service Prices (₹/month)</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {field('price_gym', 'Gym Training')}
            {field('price_home', 'Home Training')}
            {field('price_online', 'Online Training')}
          </div>

          {saved && <p className="mt-4 text-sm text-accent">Saved. The website updates immediately.</p>}
          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-full bg-brand px-8 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </section>
  );
}
