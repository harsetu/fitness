import { Instagram, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import { footer, site, social } from '@/content/siteContent';
import { useSiteSettings } from '@/lib/contentHooks';

export default function Footer() {
  const settings = useSiteSettings();
  const phone = settings?.phone || footer.phone;
  const email = settings?.email || footer.email;
  const city = settings?.city || footer.city;
  const ytUrl = settings?.youtube_url || social.youtube.url;
  const igUrl = settings?.instagram_url || social.instagram.url;

  return (
    <footer className="mt-24 border-t border-black/5">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3">
          <span className="font-display text-lg font-bold tracking-tight text-ink">{site.brand}</span>
          <div className="flex flex-col gap-1.5 text-sm text-muted">
            {city && (
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" /> {city}
              </span>
            )}
            <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-2 transition-colors hover:text-accent">
              <Phone className="h-4 w-4 text-accent" /> {phone}
            </a>
            {email && (
              <a href={`mailto:${email}`} className="inline-flex items-center gap-2 transition-colors hover:text-accent">
                <Mail className="h-4 w-4 text-accent" /> {email}
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={ytUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="YouTube"
            className="rounded-full border border-black/15 p-3 text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <Youtube className="h-5 w-5" />
          </a>
          <a
            href={igUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="rounded-full border border-black/15 p-3 text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <Instagram className="h-5 w-5" />
          </a>
        </div>
      </div>

      <div className="border-t border-black/5 py-5 text-center text-xs text-muted">
        {footer.copyright}
      </div>
    </footer>
  );
}
