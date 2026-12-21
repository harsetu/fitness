import { Link } from 'react-router-dom';
import { Dumbbell, House, Video } from 'lucide-react';
import { services } from '@/content/siteContent';
import { useSiteSettings } from '@/lib/contentHooks';

const icons: Record<string, typeof Dumbbell> = {
  dumbbell: Dumbbell,
  home: House,
  video: Video,
};

export default function ServicesSection() {
  const settings = useSiteSettings();
  const prices: Record<string, number | null | undefined> = {
    gym: settings?.price_gym,
    home: settings?.price_home,
    online: settings?.price_online,
  };
  return (
    <section id="services" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title={services.heading} subtitle={services.subheading} />
      <div className="grid gap-5 md:grid-cols-3">
        {services.items.map((item) => {
          const Icon = icons[item.icon] ?? Dumbbell;
          return (
            <div
              key={item.id}
              className="group flex flex-col rounded-card border-b-4 border-transparent bg-card p-6 transition-all duration-300 hover:-translate-y-2 hover:border-brand sm:p-7"
            >
              <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand text-onbrand transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-ink">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-[150%] text-muted">{item.description}</p>
              <div className="mt-6 font-display text-2xl font-bold text-accent">
                {prices[item.id] != null ? (
                  <>
                    {item.currency}
                    {Number(prices[item.id]).toLocaleString('en-IN')}
                    <span className="text-sm font-medium text-muted"> {item.period}</span>
                  </>
                ) : (
                  <span className="text-base">{services.priceFallback}</span>
                )}
              </div>
              <Link
                to="/#contact"
                className="mt-5 inline-flex items-center justify-center rounded-full bg-brand px-6 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
              >
                {services.enquireLabel}
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8 max-w-2xl sm:mb-10">
      <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-sm leading-[150%] text-muted sm:text-base">{subtitle}</p>}
    </div>
  );
}
