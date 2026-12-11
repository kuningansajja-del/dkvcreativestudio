import { useState, type ReactNode } from 'react';
import { Aperture, ArrowUpRight, BookOpen, BriefcaseBusiness, ChevronDown, Clapperboard, Factory, GraduationCap, Image, Layers3, LayoutDashboard, LogOut, Menu, ScanEye, Settings2, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { useToast } from './ToastProvider';
import { initials, roleLabel } from '../lib/format';
import type { Profile, UserRole } from '../types/database';

type View = 'dashboard' | 'classes' | 'account' | 'users' | 'lms' | 'labs' | 'projects' | 'factory' | 'phase7' | 'showcase';
interface AppShellProps {
  children: ReactNode;
  profile?: Profile;
  preview?: boolean;
  view: View;
  onNavigate: (view: View) => void;
  onSignOut?: () => Promise<void>;
}

export function AppShell({ children, profile, preview = false, view, onNavigate, onSignOut }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { notify } = useToast();
  const role: UserRole | null = profile?.role ?? null;

  async function exit() {
    try { await onSignOut?.(); }
    catch (error) { notify(error instanceof Error ? error.message : 'Tidak dapat mengakhiri sesi.', 'error'); }
  }

  const nav = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'labs' as const, label: 'Virtual Labs', icon: ScanEye },
    ...(!preview ? [{ id: 'lms' as const, label: 'Learning Studio', icon: GraduationCap }] : []),
    ...(!preview ? [{ id: 'classes' as const, label: role === 'siswa' ? 'Kelas Saya' : 'Manajemen Kelas', icon: Users }] : []),
    ...(!preview ? [{ id: 'projects' as const, label: 'Creative Projects', icon: BriefcaseBusiness }] : []),
    ...(!preview ? [{ id: 'factory' as const, label: 'Teaching Factory', icon: Factory }] : []),
    ...(!preview ? [{ id: 'phase7' as const, label: 'Future Skills Hub', icon: Sparkles }] : []),
    { id: 'showcase' as const, label: 'Portfolio Showcase', icon: Image },
    ...(!preview && role === 'admin' ? [{ id: 'users' as const, label: 'Akun & Role', icon: ShieldCheck }] : []),
    ...(!preview ? [{ id: 'account' as const, label: 'Profil Saya', icon: Settings2 }] : []),
  ];
  const viewLabel: Record<View, string> = { dashboard: 'Dashboard', classes: role === 'siswa' ? 'Kelas Saya' : 'Manajemen Kelas', account: 'Profil Saya', users: 'Akun & Role', lms: 'Learning Studio', labs: 'Virtual Labs', projects: 'Creative Projects', factory: 'Teaching Factory', phase7: 'Future Skills Hub', showcase: 'Portfolio Showcase' };
  const handleNavigate = (next: View) => { onNavigate(next); setMobileOpen(false); setUserMenuOpen(false); };

  return (
    <div className="min-h-screen bg-ink text-white">
      {mobileOpen ? <button className="fixed inset-0 z-40 bg-black/70 md:hidden" aria-label="Tutup navigasi" onClick={() => setMobileOpen(false)} /> : null}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-line bg-[#101215] transition-transform duration-200 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[78px] items-center justify-between border-b border-line px-5">
          <a href="#dashboard" onClick={(event) => { event.preventDefault(); handleNavigate('dashboard'); }} className="flex items-center gap-3 rounded-lg focus-visible:outline-offset-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-lg shadow-orange-950/20"><Aperture size={21} /></span>
            <span><span className="block text-[11px] font-black tracking-[.08em]">DKV <em className="not-italic text-accent">STUDIO</em></span><span className="mt-1 block text-[8px] font-bold uppercase tracking-[.16em] text-[#858b94]">Visual Learning</span></span>
          </a>
          <button className="rounded-lg p-2 text-muted hover:bg-white/[.06] md:hidden" onClick={() => setMobileOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>

        <div className="scrollbar-dark flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#69707a]">Workspace</p>
          <nav className="space-y-1" aria-label="Navigasi utama">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return <button key={item.id} onClick={() => handleNavigate(item.id)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${active ? 'border border-accent/15 bg-accent/[.09] text-white' : 'border border-transparent text-[#a2a7af] hover:bg-white/[.04] hover:text-white'}`} aria-current={active ? 'page' : undefined}><Icon size={17} className={active ? 'text-accent' : 'text-[#7d838c] group-hover:text-[#bdc1c8]'} /><span className="flex-1">{item.label}</span>{active ? <span className="h-1.5 w-1.5 rounded-full bg-accent" /> : null}</button>;
            })}
          </nav>

          <div className="my-5 border-t border-line" />
          <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#69707a]">Learning pathways</p>
          <div className="space-y-1">
            <RoadmapItem icon={<BookOpen size={16} />} label="LMS & Assessment" phase="PHASE 2" />
            <RoadmapItem icon={<Clapperboard size={16} />} label="Creative Competency Academies" phase="PHASE 3" />
            <RoadmapItem icon={<GraduationCap size={16} />} label="Virtual labs" phase="PHASE 4" />
            <RoadmapItem icon={<Layers3 size={16} />} label="Creative projects & portfolio" phase="PHASE 5" />
            <RoadmapItem icon={<Factory size={16} />} label="Teaching Factory · Media Production" phase="PHASE 6" />
            <RoadmapItem icon={<Sparkles size={16} />} label="Future Skills · Analytics & Studio" phase="PHASE 7" />
          </div>
          <p className="mt-3 px-3 text-[10px] leading-5 text-[#68707a]">Source LMS Phase 2 dan 10 akademi Phase 3 tersedia; migration dan RLS masih perlu diverifikasi di staging sekolah.</p>
        </div>

        <div className="border-t border-line p-3">
          <a href="/legacy.html" className="mb-3 flex items-center justify-between rounded-xl border border-line bg-[#0d0f12] px-3 py-2.5 text-[11px] font-semibold text-[#b4b8bf] transition hover:border-[#454950] hover:text-white"><span>Studio lama · local-first</span><ArrowUpRight size={14} /></a>
          <div className="flex items-center gap-3 rounded-xl bg-white/[.035] p-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#292c31] text-[11px] font-bold text-white">{profile ? initials(profile.full_name) : 'UI'}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-white">{profile?.full_name || 'Preview tanpa akun'}</p><p className="mt-0.5 truncate text-[10px] text-muted">{role ? roleLabel(role) : 'No data / no session'}</p></div>
            {onSignOut ? <button className="rounded-lg p-2 text-[#8c929c] hover:bg-white/[.08] hover:text-white" onClick={() => void exit()} aria-label="Keluar"><LogOut size={15} /></button> : null}
          </div>
        </div>
      </aside>

      <div className="min-h-screen md:ml-[252px]">
        <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-line bg-[#0b0c0e]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg border border-line bg-panel p-2 text-[#c5c8ce] md:hidden" onClick={() => setMobileOpen(true)} aria-label="Buka menu"><Menu size={17} /></button>
            <div className="min-w-0"><div className="flex items-center gap-2 text-[10px] text-[#737984]"><span>DKV Creative Studio</span><span>/</span><span className="truncate text-[#c2c5cb]">{viewLabel[view]}</span></div><p className="mt-1 truncate text-xs font-semibold text-white sm:text-sm">{preview ? 'Pratinjau produk · tanpa akun / data' : 'Studio Produksi Kreatif'}</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-bold tracking-wide sm:inline-flex ${preview ? 'border-amber-400/20 bg-amber-400/[.06] text-amber-200' : 'border-mint/15 bg-mint/[.05] text-[#a7e4d0]'}`}><span className={`h-1.5 w-1.5 rounded-full ${preview ? 'bg-amber-300' : 'bg-mint'}`} />{preview ? 'PREVIEW · NO DATA' : 'AUTH SESSION ACTIVE'}</span>
            {profile ? <div className="relative"><button className="flex items-center gap-2 rounded-xl border border-line bg-panel px-2 py-1.5 text-left hover:border-[#41464d]" onClick={() => setUserMenuOpen((value) => !value)} aria-expanded={userMenuOpen} aria-label="Buka menu akun"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#34383f] text-[10px] font-bold">{initials(profile.full_name)}</span><span className="hidden max-w-[120px] truncate text-[11px] font-semibold sm:block">{profile.full_name.split(' ')[0]}</span><ChevronDown size={13} className="text-muted" /></button>{userMenuOpen ? <div className="absolute right-0 top-12 w-48 rounded-xl border border-line bg-[#17191d] p-1.5 shadow-panel"><button className="w-full rounded-lg px-3 py-2 text-left text-xs text-[#d8dbe0] hover:bg-white/[.06]" onClick={() => handleNavigate('account')}>Profil akun</button><button className="w-full rounded-lg px-3 py-2 text-left text-xs text-red-200 hover:bg-red-500/10" onClick={() => void exit()}>Keluar dari sesi</button></div> : null}</div> : <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-[10px] font-bold text-muted">UI</span>}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-9">{children}</main>
        <footer className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-5 text-[10px] text-[#707680] sm:px-6 lg:px-9"><span>DKV Creative Studio · Belajar Visual, Berkarya Profesional.</span><span>{preview ? 'Pratinjau tidak mengakses data siswa.' : 'Kebijakan akses server harus diuji sebelum go-live.'}</span></footer>
      </div>
    </div>
  );
}

function RoadmapItem({ icon, label, phase }: { icon: ReactNode; label: string; phase: string }) {
  return <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-[#747b84]"><span>{icon}</span><span className="flex-1 text-[11px]">{label}</span><span className="rounded bg-white/[.04] px-1.5 py-1 font-mono text-[8px] text-[#858b95]">{phase}</span></div>;
}
