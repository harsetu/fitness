import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { hero, marqueeItems } from '@/content/siteContent';
import ServicesSection from '@/components/ServicesSection';
import VideosSection from '@/components/VideosSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import TransformationsSection from '@/components/TransformationsSection';
import SocialSection from '@/components/SocialSection';
import ContactSection from '@/components/ContactSection';
import FaqSection from '@/components/FaqSection';
import HighlightsSection from '@/components/HighlightsSection';
import Reveal from '@/components/Reveal';

function Hero() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-4 pt-10 sm:px-6 sm:pt-14 lg:pt-20">
      <div className="pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <h1 className="fade-up font-display text-4xl font-bold leading-[118%] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            {hero.tagline} <span className="marker">{hero.taglineAccent}</span>
          </h1>
          <p className="fade-up max-w-xl text-base leading-[160%] text-muted [animation-delay:150ms] sm:text-lg">
            {hero.intro}
          </p>
          <div className="fade-up flex w-full flex-col gap-3 [animation-delay:300ms] sm:w-auto sm:flex-row sm:gap-4">
            <Link
              to="/#contact"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-semibold text-onbrand shadow-lg shadow-brand/40 transition-transform hover:-translate-y-0.5"
            >
              {hero.primaryCta}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#services"
              className="inline-flex items-center justify-center rounded-full border border-ink/20 px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-bg"
            >
              {hero.secondaryCta}
            </a>
          </div>
          <dl className="fade-up mt-2 grid w-full max-w-md grid-cols-3 gap-4 border-t border-ink/10 pt-6 [animation-delay:450ms]">
            {hero.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                <dt className="text-xs leading-snug text-muted">{stat.label}</dt>
                <dd className="font-display text-2xl font-bold text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="fade-up relative mx-auto w-full max-w-md [animation-delay:200ms] lg:max-w-none">
          <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-[28px] bg-brand sm:translate-x-4" />
          <div className="group relative overflow-hidden rounded-[28px] border-4 border-card shadow-2xl shadow-ink/15">
            <img
              src={hero.photoUrl}
              alt={hero.photoAlt}
              className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="eager"
            />
          </div>
          <div className="float absolute -bottom-6 -left-2 max-w-[230px] -rotate-3 rounded-2xl bg-ink px-5 py-4 font-display text-sm font-semibold leading-snug text-bg shadow-xl sm:-left-6">
            <span className="mb-2 block h-1 w-10 rounded-full bg-brand" />
            {hero.badge}
          </div>
        </div>
      </div>

      <div className="h-8" />
    </section>
  );
}

function Marquee() {
  return (
    <div className="mb-20 overflow-hidden sm:mb-24">
      <div className="-mx-2 -rotate-1 bg-brand py-3.5">
        <div className="marquee flex w-max" aria-hidden="true">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} className="flex items-center gap-6 pr-6 font-display text-sm font-bold uppercase tracking-wide text-onbrand">
              {item}
              <span className="h-1.5 w-1.5 rounded-full bg-onbrand" />
            </span>
          ))}
        </div>
      </div>
    </div>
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
      <Marquee />
      <div className="flex flex-col gap-20 sm:gap-24 lg:gap-28">
        <Reveal>
          <ServicesSection />
        </Reveal>
        <Reveal>
          <HighlightsSection />
        </Reveal>
        <Reveal>
          <VideosSection />
        </Reveal>
        <Reveal>
          <TestimonialsSection />
        </Reveal>
        <Reveal>
          <TransformationsSection />
        </Reveal>
        <Reveal>
          <SocialSection />
        </Reveal>
        <Reveal>
          <ContactSection />
        </Reveal>
        <Reveal>
          <FaqSection />
        </Reveal>
      </div>
    </>
  );
}
