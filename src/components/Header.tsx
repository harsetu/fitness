import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Shield } from 'lucide-react';
import { site } from '@/content/siteContent';
import { useAuth } from '@/lib/authContext';
import { useTestimonials } from '@/lib/contentHooks';

export default function Header() {
  const [open, setOpen] = useState(false);
  const { user, signOut, isAdmin } = useAuth();
  const testimonialRows = useTestimonials();
  const nav = site.nav.filter((item) => item.href !== '/#testimonials' || !!testimonialRows?.length);

  return (
    <header className="sticky top-0 z-50 bg-bg/90 backdrop-blur border-b border-black/5">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
          {site.brand}
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {nav.map((item) => (
            <Link key={item.href} to={item.href} className="text-muted transition-colors hover:text-accent">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                to="/diet"
                className="inline-flex items-center gap-2 rounded-full border border-accent px-5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-brand hover:text-onbrand"
              >
                <LayoutDashboard className="h-4 w-4" />
                My Diet
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 rounded-full border border-black/15 px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <Shield className="h-4 w-4" />
                  Admin
                </Link>
              )}
              <button
                onClick={() => signOut()}
                className="rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-full border border-black/15 px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {site.header.memberLogin}
            </Link>
          )}
          <Link
            to="/#contact"
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
          >
            {site.header.bookConsultation}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-full p-2 text-ink transition-colors hover:text-accent md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-black/5 px-4 pb-6 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium text-muted transition-colors hover:bg-card hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-3">
            {user ? (
              <>
                <Link
                  to="/diet"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-accent px-5 py-3 text-center text-sm font-semibold text-accent"
                >
                  My Diet
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-black/15 px-5 py-3 text-center text-sm font-medium text-ink"
                  >
                    Admin
                  </Link>
                )}
                <button
                  onClick={() => {
                    setOpen(false);
                    signOut();
                  }}
                  className="rounded-full px-5 py-2 text-center text-sm font-medium text-muted"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-black/15 px-5 py-3 text-center text-sm font-medium text-ink"
                >
                  {site.header.memberLogin}
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-black/15 px-5 py-3 text-center text-sm font-medium text-ink"
                >
                  Create Account
                </Link>
              </>
            )}
            <Link
              to="/#contact"
              onClick={() => setOpen(false)}
              className="rounded-full bg-brand px-5 py-3 text-center text-sm font-semibold text-onbrand"
            >
              {site.header.bookConsultation}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
