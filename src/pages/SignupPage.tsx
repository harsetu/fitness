import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const from = location.state?.from ?? '/diet';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/diet` },
    });
    setBusy(false);
    if (err) {
      setError(err.message.includes('already registered')
        ? 'An account with this email already exists. Try signing in.'
        : 'Sign up failed. Please try again.');
      return;
    }
    if (!data.session) {
      setNotice('Check your email and click the confirmation link to finish creating your account.');
      return;
    }
    navigate(from, { replace: true });
  };

  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-20 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Create Account</h1>
      <p className="mt-2 text-sm text-muted">Start tracking your diet today.</p>
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4 rounded-card bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <label htmlFor="signup-name" className="text-sm font-medium text-ink">Name</label>
          <input
            id="signup-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="signup-email" className="text-sm font-medium text-ink">Email</label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="signup-password" className="text-sm font-medium text-ink">Password</label>
          <input
            id="signup-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-2xl border border-black/10 bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && <p className="text-sm text-accent">{notice}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03] disabled:opacity-50"
        >
          {busy ? 'Creating account...' : 'Create Account'}
        </button>
        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </section>
  );
}
