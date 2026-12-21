import { Youtube, Instagram, ArrowUpRight } from 'lucide-react';
import { social } from '@/content/siteContent';
import { useSiteSettings } from '@/lib/contentHooks';
import { SectionHeading } from '@/components/ServicesSection';

export default function SocialSection() {
  const settings = useSiteSettings();
  const cards = [
    { ...social.youtube, url: settings?.youtube_url || social.youtube.url, Icon: Youtube },
    { ...social.instagram, url: settings?.instagram_url || social.instagram.url, Icon: Instagram },
  ];
  return (
    <section id="social" className="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title={social.heading} subtitle={social.subheading} />
      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map(({ label, handle, url, description, Icon }) => (
          <a
            key={label}
            href={url}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center gap-5 rounded-card bg-card p-6 transition-transform hover:-translate-y-1 sm:p-7"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand/25 text-accent">
              <Icon className="h-7 w-7" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-lg font-bold text-ink">{label}</h3>
                <span className="text-sm text-muted">{handle}</span>
              </div>
              <p className="mt-1 text-sm leading-[150%] text-muted">{description}</p>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-muted transition-colors group-hover:text-accent" />
          </a>
        ))}
      </div>
    </section>
  );
}
