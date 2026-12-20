import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  isDeactivated: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  isAdmin: false,
  isDeactivated: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{ userId: string; role: string; plan_status: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from('profiles')
      .select('role, plan_status')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        const row = data as { role: string; plan_status: string } | null;
        if (!cancelled) {
          setProfile({ userId, role: row?.role ?? 'customer', plan_status: row?.plan_status ?? 'active' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Route guards must not decide anything until the profile of the signed-in user has arrived.
  const own = profile && profile.userId === userId ? profile : null;
  const isAdmin = own?.role === 'admin';
  const isDeactivated = !isAdmin && own?.plan_status === 'deactivated';
  const busy = loading || (!!userId && !own);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, loading: busy, isAdmin, isDeactivated, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
