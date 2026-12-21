import { useState, type FormEvent } from 'react';
import { Send, MessageCircle, CheckCircle2 } from 'lucide-react';
import { contact } from '@/content/siteContent';
import { supabase } from '@/lib/supabase';
import { useSiteSettings } from '@/lib/contentHooks';
import { SectionHeading } from '@/components/ServicesSection';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function ContactSection() {
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const f = contact.form;
  const settings = useSiteSettings();
  const whatsappNumber = settings?.whatsapp_number || f.whatsappNumber;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const { error } = await supabase.from('enquiries').insert({
      name: String(fd.get('name') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      goal: String(fd.get('goal') ?? ''),
      training_type: String(fd.get('training_type') ?? ''),
      message: String(fd.get('message') ?? '') || null,
    });
    if (error) {
      setSaveError(true);
      return;
    }
    setSaveError(false);
    setSubmitted(true);
    form.reset();
  };

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(f.whatsappPrefill)}`;

  return (
    <section id="contact" className="mx-auto max-w-6xl scroll-mt-24 px-4 sm:px-6">
      <SectionHeading title={contact.heading} subtitle={contact.subheading} />
      <div className="rounded-card bg-card p-6 sm:p-8 lg:p-10">
        {submitted ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <CheckCircle2 className="h-14 w-14 text-accent" />
            <p className="max-w-md font-display text-xl font-bold text-ink sm:text-2xl">
              {f.successMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-name" className="text-sm font-medium text-ink">
                {f.nameLabel}
              </label>
              <input id="contact-name" name="name" required placeholder={f.namePlaceholder} className={inputClass} />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-phone" className="text-sm font-medium text-ink">
                {f.phoneLabel}
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                required
                placeholder={f.phonePlaceholder}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-goal" className="text-sm font-medium text-ink">
                {f.goalLabel}
              </label>
              <select id="contact-goal" name="goal" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  {f.goalPlaceholder}
                </option>
                {f.goals.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-type" className="text-sm font-medium text-ink">
                {f.trainingTypeLabel}
              </label>
              <select id="contact-type" name="training_type" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  {f.trainingTypePlaceholder}
                </option>
                {f.trainingTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label htmlFor="contact-message" className="text-sm font-medium text-ink">
                {f.messageLabel}
              </label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                placeholder={f.messagePlaceholder}
                className={`${inputClass} resize-none`}
              />
            </div>
            {saveError && (
              <p className="text-sm text-red-600 sm:col-span-2">
                Something went wrong sending your enquiry. Please try WhatsApp instead.
              </p>
            )}
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-8 py-3.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
              >
                <Send className="h-4 w-4" />
                {f.submitLabel}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-black/15 px-8 py-3.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                <MessageCircle className="h-4 w-4" />
                {f.whatsappLabel}
              </a>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
