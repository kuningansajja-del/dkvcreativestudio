import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthScreen, PasswordUpdateScreen } from './auth/AuthScreen';
import { SetupScreen } from './auth/SetupScreen';
import { useAuth } from './auth/AuthProvider';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AppShell } from './components/AppShell';
import { AccountPage } from './pages/AccountPage';
import { ClassesPage } from './pages/ClassesPage';
import { LmsPage } from './pages/LmsPage';
import { DashboardPage } from './pages/DashboardPage';
import { VirtualLabPage } from './pages/VirtualLabPage';
const ProjectsPage = lazy(async () => ({ default: (await import('./pages/ProjectsPage')).ProjectsPage }));
const ShowcasePage = lazy(async () => ({ default: (await import('./pages/ShowcasePage')).ShowcasePage }));
const TeachingFactoryPage = lazy(async () => ({ default: (await import('./pages/TeachingFactoryPage')).TeachingFactoryPage }));
const Phase7Page = lazy(async () => ({ default: (await import('./pages/Phase7Page')).Phase7Page }));
import { ToastProvider } from './components/ToastProvider';
import { LoadingScreen } from './components/LoadingScreen';

type View = 'dashboard' | 'classes' | 'account' | 'users' | 'lms' | 'labs' | 'projects' | 'factory' | 'phase7' | 'showcase';

function pathView(): View {
  if (window.location.pathname === '/showcase') return 'showcase';
  if (window.location.pathname === '/projects') return 'projects';
  if (window.location.pathname === '/factory') return 'factory';
  if (window.location.pathname === '/phase7') return 'phase7';
  return 'dashboard';
}

export function App() {
  const auth = useAuth();
  const [preview, setPreview] = useState(false);
  const [view, setView] = useState<View>(pathView);

  function navigate(next: View) {
    setView(next);
    const pathname = next === 'showcase' ? '/showcase' : next === 'projects' ? '/projects' : next === 'factory' ? '/factory' : next === 'phase7' ? '/phase7' : '/';
    if (window.location.pathname !== pathname) window.history.pushState({ view: next }, '', pathname);
  }

  useEffect(() => {
    const handlePopState = () => setView(pathView());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (auth.loading && auth.configured) return <LoadingScreen label="Memeriksa sesi sekolah…" />;
  if (view === 'showcase') return <ToastProvider><Suspense fallback={<LoadingScreen label="Memuat showcase publik…" />}><ShowcasePage onBack={() => navigate('dashboard')} /></Suspense></ToastProvider>;
  if (auth.recoveryMode) return <ToastProvider><PasswordUpdateScreen /></ToastProvider>;
  if (!auth.configured) {
    return <ToastProvider>{preview ? <AppShell preview onNavigate={navigate} view={view}>{view === 'labs' ? <VirtualLabPage /> : <DashboardPage preview onNavigate={navigate} />}</AppShell> : <SetupScreen onPreview={() => setPreview(true)} onShowcase={() => navigate('showcase')} />}</ToastProvider>;
  }
  if (!auth.session && preview) return <ToastProvider><AppShell preview onNavigate={navigate} view={view}>{view === 'labs' ? <VirtualLabPage /> : <DashboardPage preview onNavigate={navigate} />}</AppShell></ToastProvider>;
  if (!auth.session) return <ToastProvider><AuthScreen onPreview={() => setPreview(true)} onShowcase={() => navigate('showcase')} /></ToastProvider>;
  if (!auth.profile) {
    return <ToastProvider><ProfileErrorScreen message={auth.profileError} onRetry={auth.refreshProfile} onSignOut={auth.signOut} /></ToastProvider>;
  }

  const page = view === 'classes'
    ? <ClassesPage profile={auth.profile} />
    : view === 'lms'
      ? <LmsPage profile={auth.profile} onNavigate={() => navigate('classes')} />
      : view === 'labs'
        ? <VirtualLabPage />
        : view === 'projects'
          ? <Suspense fallback={<div className="space-y-4"><LoadingScreen label="Memuat workspace proyek…" /></div>}><ProjectsPage profile={auth.profile} onNavigate={navigate} /></Suspense>
          : view === 'factory'
            ? <Suspense fallback={<div className="space-y-4"><LoadingScreen label="Memuat Teaching Factory…" /></div>}><TeachingFactoryPage profile={auth.profile} /></Suspense>
            : view === 'phase7'
              ? <Suspense fallback={<div className="space-y-4"><LoadingScreen label="Memuat Future Skills Hub…" /></div>}><Phase7Page profile={auth.profile} /></Suspense>
            : view === 'account'
            ? <AccountPage profile={auth.profile} />
            : view === 'users' && auth.profile.role === 'admin'
              ? <AdminUsersPage currentUserId={auth.profile.id} />
              : <DashboardPage profile={auth.profile} onNavigate={navigate} />;

  return <ToastProvider><AppShell profile={auth.profile} view={view} onNavigate={navigate} onSignOut={auth.signOut}>{page}</AppShell></ToastProvider>;
}

function ProfileErrorScreen({ message, onRetry, onSignOut }: { message: string | null; onRetry: () => Promise<void>; onSignOut: () => Promise<void> }) {
  return <main className="flex min-h-screen items-center justify-center bg-ink px-5"><div className="surface w-full max-w-lg rounded-2xl p-7"><p className="eyebrow">PROFILE ACCESS</p><h1 className="mt-3 text-xl font-bold text-white">Profil akun belum dapat dibaca</h1><p className="mt-3 text-sm leading-6 text-muted">Aplikasi tidak menebak role. Periksa schema/RLS dan trigger profil; setelah diperbaiki, muat ulang profil.</p>{message ? <p className="mt-4 rounded-xl border border-red-400/20 bg-red-500/[.06] p-3 text-xs leading-5 text-red-200">{message}</p> : null}<div className="mt-5 flex gap-2"><button className="btn-primary" onClick={() => void onRetry()}>Coba lagi</button><button className="btn-secondary" onClick={() => void onSignOut()}>Keluar</button></div></div></main>;
}
