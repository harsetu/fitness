import { Star, Quote } from 'lucide-react';
import { testimonials } from '@/content/siteContent';
import { useTestimonials } from '@/lib/contentHooks';
import { SectionHeading } from '@/components/ServicesSection';

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'fill-accent text-accent' : 'text-muted/40'}`}
        />
      ))}
    </div>
  );
}

export default function TestimonialsSection() {
  const dbRows = useTestimonials();
  if (!dbRows?.length) return null;
  const items = dbRows.map((r) => ({ rating: r.rating, text: r.text, name: r.name, result: r.result ?? '' }));
  const withVideo = dbRows.find((r) => r.video_url);
  const youtubeId = withVideo?.video_url?.split(/(?:v=|youtu\.be\/|shorts\/|embed\/)/)[1]?.split(/[?&]/)[0];
  const videoTestimonial =
    withVideo && youtubeId
      ? { youtubeId, title: `${withVideo.name}'s Transformation`, quote: withVideo.text }
      : null;

  return (
    <section id="testimonials" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title={testimonials.heading} subtitle={testimonials.subheading} />
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((t, i) => (
          <div key={i} className="flex flex-col rounded-card bg-card p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <Stars rating={t.rating} />
              <Quote className="h-5 w-5 text-accent/40" />
            </div>
            <p className="mt-4 flex-1 text-sm leading-[150%] text-ink/90">{t.text}</p>
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-black/5 pt-4">
              <span className="text-sm font-semibold text-ink">{t.name}</span>
              <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-accent">
                {t.result}
              </span>
            </div>
          </div>
        ))}

        {videoTestimonial && (
          <div className="flex flex-col overflow-hidden rounded-card bg-card sm:col-span-2 md:flex-row">
            <div className="relative aspect-video w-full shrink-0 md:aspect-auto md:w-1/2">
              <iframe
                src={`https://www.youtube.com/embed/${videoTestimonial.youtubeId}`}
                title={videoTestimonial.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3 p-6 sm:p-8">
              <span className="w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-accent">
                Video Testimonial
              </span>
              <h3 className="font-display text-xl font-bold text-ink sm:text-2xl">
                {videoTestimonial.title}
              </h3>
              <p className="text-sm leading-[150%] text-muted">"{videoTestimonial.quote}"</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
