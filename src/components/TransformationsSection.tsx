import { transformations } from '@/content/siteContent';
import { useTransformations } from '@/lib/contentHooks';
import { SectionHeading } from '@/components/ServicesSection';

export default function TransformationsSection() {
  const dbRows = useTransformations();
  const pairs = dbRows?.length
    ? dbRows.map((r) => ({ label: r.caption ?? '', beforeUrl: r.before_url, afterUrl: r.after_url }))
    : transformations.pairs;

  return (
    <section id="transformations" className="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title={transformations.heading} subtitle={transformations.subheading} />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pairs.map((pair, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-card bg-card p-3">
            <div className="grid grid-cols-2 gap-2">
              {(['beforeUrl', 'afterUrl'] as const).map((key) => (
                <div key={key} className="relative overflow-hidden rounded-2xl">
                  <img
                    src={pair[key]}
                    alt={`${pair.label} ${key === 'beforeUrl' ? 'before' : 'after'}`}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      key === 'beforeUrl' ? 'bg-black/70 text-white' : 'bg-lime text-onlime'
                    }`}
                  >
                    {key === 'beforeUrl' ? 'Before' : 'After'}
                  </span>
                </div>
              ))}
            </div>
            <p className="px-1 pb-1 text-center text-sm font-medium text-muted">{pair.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
