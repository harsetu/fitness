import { Bone, HeartHandshake, PersonStanding, Timer } from 'lucide-react';
import { highlights } from '@/content/siteContent';

const icons: Record<string, typeof Timer> = {
  timer: Timer,
  posture: PersonStanding,
  bone: Bone,
  support: HeartHandshake,
};

export default function HighlightsSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="rounded-[28px] bg-ink px-6 py-10 sm:px-10 sm:py-14">
        <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-bg sm:text-4xl">
          {highlights.heading} <span className="text-brand">{highlights.headingAccent}</span>
        </h2>
        <p className="mt-3 text-sm text-bg/70 sm:text-base">{highlights.subheading}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.items.map((item) => {
            const Icon = icons[item.icon] ?? Timer;
            return (
              <div
                key={item.title}
                className="group rounded-card border border-white/10 bg-white/5 p-5 transition-colors duration-300 hover:border-brand hover:bg-white/10"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-onbrand transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-bg">{item.title}</h3>
                <p className="mt-2 text-sm leading-[150%] text-bg/70">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
