import { videos } from '@/content/siteContent';
import { SectionHeading } from '@/components/ServicesSection';

export default function VideosSection() {
  if (videos.items.length === 0) return null;

  return (
    <section id="videos" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title={videos.heading} subtitle={videos.subheading} />
      <div className="grid gap-5 md:grid-cols-3">
        {videos.items.map((video, i) => (
          <div key={i} className="group flex flex-col overflow-hidden rounded-card bg-card">
            <div className="relative aspect-video w-full overflow-hidden">
              <iframe
                src={`https://www.youtube.com/embed/${video.id}`}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
            <div className="flex items-start justify-between gap-3 p-5">
              <h3 className="font-display text-base font-semibold leading-snug text-ink">{video.title}</h3>
              <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-accent">
                {video.category}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
