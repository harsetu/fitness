import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const from = location.state?.from ?? '/diet';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError('Sign in failed. Check your email and password.');
      return;
    }
    navigate(from, { replace: true });
  };

  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-20 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Member Login</h1>
      <p className="mt-2 text-sm text-muted">Sign in to track your diet and progress.</p>
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4 rounded-card bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <label htmlFor="login-email" className="text-sm font-medium text-ink">Email</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="login-password" className="text-sm font-medium text-ink">Password</label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
        >
          {busy ? 'Signing in...' : 'Sign In'}
        </button>
        <p className="text-center text-sm text-muted">
          New here?{' '}
          <Link to="/signup" state={{ from }} className="text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </section>
  );
}
