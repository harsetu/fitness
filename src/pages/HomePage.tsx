import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { hero } from '@/content/siteContent';
import ServicesSection from '@/components/ServicesSection';
import VideosSection from '@/components/VideosSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import TransformationsSection from '@/components/TransformationsSection';
import SocialSection from '@/components/SocialSection';
import ContactSection from '@/components/ContactSection';
import FaqSection from '@/components/FaqSection';

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-12 sm:px-6 sm:pt-16 lg:pt-24">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <h1 className="font-display text-4xl font-bold leading-[120%] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            {hero.tagline}
          </h1>
          <p className="max-w-xl text-base leading-[150%] text-muted sm:text-lg">{hero.intro}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link
              to="/#contact"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-lime px-7 py-3.5 text-sm font-semibold text-onlime transition-transform hover:scale-[1.03]"
            >
              {hero.primaryCta}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#services"
              className="inline-flex items-center justify-center rounded-full border border-black/15 px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {hero.secondaryCta}
            </a>
          </div>
        </div>

        <div className="relative">
          <div className="overflow-hidden rounded-card border border-black/10">
            <img
              src={hero.photoUrl}
              alt={hero.photoAlt}
              className="aspect-[4/5] w-full object-cover"
              loading="eager"
            />
          </div>
          <div className="absolute -bottom-5 left-4 right-4 rounded-card bg-card/95 px-5 py-4 backdrop-blur sm:left-6 sm:right-6">
            <div className="grid grid-cols-3 gap-2 text-center">
              {hero.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col gap-0.5">
                  <span className="font-display text-xl font-bold text-accent sm:text-2xl">
                    {stat.value}
                  </span>
                  <span className="text-[11px] leading-snug text-muted sm:text-xs">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="h-10 lg:h-6" />
    </section>
  );
}

export default function HomePage() {
  const location = useLocation();
  const arriving = useRef(true);

  useEffect(() => {
    // Jump when arriving from elsewhere (browsers drop a smooth scroll during page load), glide after that.
    const behavior = arriving.current ? 'instant' : 'smooth';
    const timer = setTimeout(() => {
      arriving.current = false;
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior });
    }, 150);
    return () => clearTimeout(timer);
  }, [location]);

  return (
    <>
      <Hero />
      <div className="flex flex-col gap-20 sm:gap-24 lg:gap-28">
        <ServicesSection />
        <VideosSection />
        <TestimonialsSection />
        <TransformationsSection />
        <SocialSection />
        <ContactSection />
        <FaqSection />
      </div>
    </>
  );
}
