import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile } from '../types/database';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  recoveryMode: boolean;
  updatePassword: (password: string) => Promise<void>;
  completeRecovery: () => void;
  refreshProfile: () => Promise<void>;
  updateName: (fullName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    setProfileError(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,role,created_at,updated_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      setProfile(null);
      setProfileError(error.message);
      return;
    }
    if (!data) {
      setProfile(null);
      setProfileError('Profil akun belum tersedia. Minta administrator sekolah memeriksa trigger pembuatan profil.');
      return;
    }
    setProfile(data);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    void supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) setProfileError(error.message);
      const nextSession = data.session;
      setSession(nextSession);
      if (nextSession?.user.id) await loadProfile(nextSession.user.id);
      else setProfile(null);
      if (mounted) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      if (event === 'SIGNED_OUT') setRecoveryMode(false);
      const nextUserId = nextSession?.user.id;
      setSession(nextSession);
      if (!nextUserId) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
        return;
      }
      setProfile((current) => current?.id === nextUserId ? current : null);
      setLoading(true);
      // Keep network requests outside the auth callback to avoid locking the Supabase auth client.
      queueMicrotask(() => {
        if (mounted) void loadProfile(nextUserId).finally(() => mounted && setLoading(false));
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) throw error;
    return { needsEmailConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const completeRecovery = useCallback(() => setRecoveryMode(false), []);

  const refreshProfile = useCallback(async () => {
    if (session?.user.id) await loadProfile(session.user.id);
  }, [loadProfile, session?.user.id]);

  const updateName = useCallback(async (fullName: string) => {
    if (!supabase || !session?.user.id) throw new Error('Sesi pengguna tidak aktif.');
    const { data, error } = await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', session.user.id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Profil tidak ditemukan atau perubahan tidak diizinkan.');
    await loadProfile(session.user.id);
  }, [loadProfile, session?.user.id]);

  const value = useMemo<AuthContextValue>(() => ({
    configured: isSupabaseConfigured,
    loading,
    session,
    profile,
    profileError,
    signIn,
    signUp,
    signOut,
    resetPassword,
    recoveryMode,
    updatePassword,
    completeRecovery,
    refreshProfile,
    updateName,
  }), [loading, session, profile, profileError, signIn, signUp, signOut, resetPassword, recoveryMode, updatePassword, completeRecovery, refreshProfile, updateName]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  return value;
}
