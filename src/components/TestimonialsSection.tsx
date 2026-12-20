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
  const items = dbRows?.length
    ? dbRows.map((r) => ({
        rating: r.rating,
        text: r.text,
        name: r.name,
        result: r.result ?? '',
      }))
    : testimonials.items;
  const videoTestimonial = dbRows?.find((r) => r.video_url)
    ? {
        youtubeId:
          dbRows.find((r) => r.video_url)!.video_url?.split(/(?:v=|youtu\.be\/|shorts\/|embed\/)/)[1]?.split(/[?&]/)[0] ??
          testimonials.videoTestimonial.youtubeId,
        title: `${dbRows.find((r) => r.video_url)!.name}'s Transformation`,
        quote: dbRows.find((r) => r.video_url)!.text,
      }
    : testimonials.videoTestimonial;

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
              <span className="rounded-full bg-lime/10 px-3 py-1 text-xs font-medium text-accent">
                {t.result}
              </span>
            </div>
          </div>
        ))}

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
            <span className="w-fit rounded-full bg-lime/10 px-3 py-1 text-xs font-medium text-accent">
              Video Testimonial
            </span>
            <h3 className="font-display text-xl font-bold text-ink sm:text-2xl">
              {videoTestimonial.title}
            </h3>
            <p className="text-sm leading-[150%] text-muted">"{videoTestimonial.quote}"</p>
          </div>
        </div>
      </div>
    </section>
  );
}
