import { useEffect, useMemo, useState } from 'react';
import { Award, Bell, BriefcaseBusiness, Building2, CalendarDays, Camera, ChartNoAxesCombined, ClipboardList, GraduationCap, Lightbulb, Medal, Settings, ShieldCheck, Sparkles } from 'lucide-react';
import { Card, EmptyState, PageHeading, Skeleton } from '../components/Ui';
import { Phase7ToolContent, type Phase7Tab } from '../components/phase7/Phase7Tools';
import { getPhase7Features, type Phase7Features } from '../lib/phase7';
import { errorMessage } from '../lib/format';
import { listClasses } from '../lib/classes';
import type { DkvClass, Phase7FeatureKey, Profile } from '../types/database';

const tabs: Array<{ id: Phase7Tab; label: string; icon: typeof Sparkles; feature?: Phase7FeatureKey; teachers?: boolean; admin?: boolean }> = [
  { id: 'tutor', label: 'AI Tutor', icon: Sparkles, feature: 'ai_tutor_enabled' },
  { id: 'career', label: 'Career Simulator', icon: BriefcaseBusiness, feature: 'career_simulator_enabled' },
  { id: 'freelance', label: 'Freelance Business', icon: Building2, feature: 'freelance_simulator_enabled' },
  { id: 'competitions', label: 'Competitions', icon: Medal, feature: 'competitions_enabled' },
  { id: 'certificates', label: 'Digital Certificate', icon: Award, feature: 'certificates_enabled' },
  { id: 'analytics', label: 'Competency Analytics', icon: ChartNoAxesCombined, feature: 'competency_analytics_enabled' },
  { id: 'reports', label: 'Teacher Reports', icon: ClipboardList, feature: 'teacher_reports_enabled', teachers: true },
  { id: 'achievement', label: 'Achievement Dashboard', icon: GraduationCap, feature: 'achievement_dashboard_enabled' },
  { id: 'equipment', label: 'Equipment', icon: Camera, feature: 'equipment_enabled' },
  { id: 'studio', label: 'Studio Booking', icon: CalendarDays, feature: 'studio_booking_enabled' },
  { id: 'notifications', label: 'Notifications', icon: Bell, feature: 'notifications_enabled' },
  { id: 'admin', label: 'System Admin', icon: Settings, admin: true },
];

export function Phase7Page({ profile }: { profile: Profile }) {
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [classId, setClassId] = useState('');
  const [activeTab, setActiveTab] = useState<Phase7Tab>(profile.role === 'siswa' ? 'achievement' : 'tutor');
  const [features, setFeatures] = useState<Phase7Features | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([listClasses(), getPhase7Features()])
      .then(([classRows, featureState]) => {
        if (!alive) return;
        setClasses(classRows);
        setClassId((current) => current && classRows.some((row) => row.id === current) ? current : classRows[0]?.id ?? '');
        setFeatures(featureState);
        setError('');
      })
      .catch((cause) => { if (alive) setError(errorMessage(cause)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const visibleTabs = useMemo(() => tabs.filter((tab) => (!tab.admin || profile.role === 'admin') && (!tab.teachers || profile.role !== 'siswa')), [profile.role]);
  useEffect(() => {
    if (!visibleTabs.some((tab) => tab.id === activeTab)) setActiveTab(profile.role === 'siswa' ? 'achievement' : 'tutor');
  }, [visibleTabs, activeTab, profile.role]);

  const selectedClass = classes.find((item) => item.id === classId);
  const selectedTab = visibleTabs.find((tab) => tab.id === activeTab) ?? visibleTabs[0];
  const isTeacher = profile.role === 'admin' || profile.role === 'guru';

  return <div className="animate-enter">
    <PageHeading eyebrow="PHASE 7 · FUTURE SKILLS HUB" title="Creative Growth Studio" description="AI coaching, simulasi karier, bukti kompetensi, prestasi, fasilitas, dan administrasi—terikat pada akun serta kelas yang benar-benar Anda akses." action={
      <label className="flex min-w-[220px] flex-col gap-1.5"><span className="text-[9px] font-bold uppercase tracking-[.16em] text-muted">Konteks kelas</span><select className="field py-2.5 text-xs" value={classId} onChange={(event) => setClassId(event.target.value)} aria-label="Pilih kelas">{classes.map((item) => <option key={item.id} value={item.id}>{item.name}{item.school_name ? ` · ${item.school_name}` : ''}</option>)}</select></label>
    } />

    {features?.maintenanceMessage ? <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-amber-100"><ShieldCheck size={17} className="mt-0.5 shrink-0" /><div><p className="text-xs font-bold">Pengumuman administrator</p><p className="mt-1 text-[11px] leading-5">{features.maintenanceMessage}</p></div></div> : null}

    {loading ? <div className="space-y-4"><Skeleton className="h-12" /><Skeleton className="h-[360px]" /></div> : error ? <Card className="border-red-400/20 p-5"><div className="flex items-start gap-3 text-red-200"><ShieldCheck size={18} className="mt-0.5" /><div><h2 className="text-sm font-bold">Phase 7 belum dapat membaca backend</h2><p className="mt-2 text-xs leading-5">{error}</p><p className="mt-2 text-[10px] leading-5 text-muted">Periksa migration Phase 7, RLS, akun/enrollment, dan konfigurasi Supabase. Fitur tidak mengisi data dummy saat koneksi gagal.</p><button className="mt-3 text-xs font-bold text-white underline" onClick={() => window.location.reload()}>Muat ulang</button></div></div></Card> : classes.length === 0 ? <Card><EmptyState icon={<GraduationCap size={21} />} title={profile.role === 'siswa' ? 'Belum terhubung ke kelas' : 'Buat atau pilih kelas terlebih dahulu'} description={profile.role === 'siswa' ? 'Simulasi, kompetisi, peminjaman alat, analitik, dan booking memerlukan enrollment aktif agar data tetap terisolasi.' : 'Tambahkan kelas melalui Manajemen Kelas. Data Phase 7 selalu dibatasi per kelas.'} action={<a href="/" className="btn-secondary">Kembali ke dashboard</a>} /></Card> : <>
      <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-panel/70 px-4 py-3"><div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.06] text-accent"><Lightbulb size={17} /></span><div className="min-w-0"><p className="truncate text-xs font-bold text-white">{selectedClass?.name ?? 'Kelas dipilih'}</p><p className="mt-1 truncate text-[10px] text-muted">{selectedClass?.school_name || 'Konteks kelas aktif · data tidak dicampur antar-kelas'}</p></div></div><div className="flex shrink-0 items-center gap-2 rounded-full border border-mint/15 bg-mint/[.05] px-2.5 py-1.5 text-[9px] font-bold text-mint"><span className="h-1.5 w-1.5 rounded-full bg-mint" />{isTeacher ? (profile.role === 'admin' ? 'ADMINISTRATOR' : 'GURU SUPERVISOR') : 'SISWA ENROLLED'}</div></div>

      <nav className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" aria-label="Phase 7 features">
        {visibleTabs.map((tab) => { const Icon = tab.icon; const selected = tab.id === activeTab; const enabled = !tab.feature || features?.flags[tab.feature] !== false; return <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} aria-current={selected ? 'page' : undefined} className={`flex min-h-[62px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${selected ? 'border-accent/30 bg-accent/[.09] text-white' : 'border-line bg-panel/70 text-[#aeb3bc] hover:border-[#444951] hover:bg-white/[.04]'} ${!enabled ? 'opacity-60' : ''}`}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-accent/[.12] text-accent' : 'bg-white/[.04] text-[#818791]'}`}><Icon size={15} /></span><span className="min-w-0"><span className="block text-[10px] font-bold leading-4">{tab.label}</span>{!enabled ? <span className="mt-0.5 block text-[8px] text-amber-200">Dinonaktifkan Admin</span> : null}</span></button>; })}
      </nav>

      {activeTab === 'admin' && profile.role !== 'admin' ? <Card><EmptyState icon={<ShieldCheck size={20} />} title="Akses administrator dibatasi" description="Pengaturan sistem hanya tersedia untuk akun Super Admin." /></Card> : !classId ? <Card><EmptyState icon={<GraduationCap size={20} />} title="Pilih kelas" description="Pilih kelas untuk membuka fitur Phase 7." /></Card> : <Phase7ToolContent tab={selectedTab.id} profile={profile} classId={classId} features={features!} onFeaturesChanged={setFeatures} />}
      </>}
  </div>;
}
