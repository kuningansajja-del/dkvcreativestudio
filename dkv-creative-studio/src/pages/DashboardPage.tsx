import { useEffect, useState, type ReactNode } from 'react';
import { Activity, ArrowRight, ArrowUpRight, BookOpenCheck, Camera, CheckCircle2, CircleDashed, Factory, GraduationCap, Layers3, Plus, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { listClasses } from '../lib/classes';
import { formatDate, roleLabel } from '../lib/format';
import type { DkvClass, Profile } from '../types/database';
import { Button, Card, EmptyState, PageHeading, Skeleton } from '../components/Ui';

type View = 'dashboard' | 'classes' | 'account' | 'users' | 'lms' | 'labs' | 'projects' | 'factory' | 'phase7' | 'showcase';

export function DashboardPage({ profile, preview = false, onNavigate }: { profile?: Profile; preview?: boolean; onNavigate?: (view: View) => void }) {
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [loading, setLoading] = useState(!preview && Boolean(profile));
  const [error, setError] = useState('');

  useEffect(() => {
    if (preview || !profile) { setLoading(false); return; }
    let alive = true;
    setLoading(true); setError('');
    void listClasses().then((rows) => { if (alive) setClasses(rows); }).catch((cause: unknown) => { if (alive) setError(cause instanceof Error ? cause.message : 'Kelas belum dapat dimuat.'); }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [profile, preview]);

  const greeting = profile?.full_name?.trim().split(/\s+/)[0] || 'Kawan Kreatif';
  const canManage = profile?.role === 'admin' || profile?.role === 'guru';

  return (
    <div className="animate-enter">
      <PageHeading eyebrow={preview ? 'READ-ONLY PREVIEW' : 'CREATIVE WORKSPACE'} title={`Selamat datang${profile ? `, ${greeting}` : ''}.`} description={preview ? 'Pratinjau layout Phase 1. Tidak ada akun demo, data siswa, maupun metrik contoh yang dimuat.' : 'Pusat kerja untuk kelas, pembelajaran, produksi visual, dan evaluasi kompetensi.'} action={profile && canManage ? <Button variant="primary" onClick={() => onNavigate?.('classes')} icon={<Plus size={15} />}>Buat kelas</Button> : undefined} />

      <section className="relative mb-6 overflow-hidden rounded-2xl border border-[#38271f] bg-gradient-to-br from-[#211a17] via-[#171514] to-[#101114] p-5 sm:p-7">
        <div className="absolute -right-8 -top-14 h-48 w-48 rounded-full bg-accent/10 blur-[70px]" />
        <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/[.08] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.15em] text-[#ff9b78]"><span className="h-1.5 w-1.5 rounded-full bg-accent" />Phase 1–7 · Learning, Production & Future Skills</span><h2 className="mt-4 text-2xl font-bold leading-tight text-white sm:text-3xl">Ruang kerja produksi,<br className="hidden sm:block" /> dibangun untuk pembelajaran nyata.</h2><p className="mt-3 max-w-xl text-xs leading-6 text-[#afb2b8]">Learning Studio dan Teaching Factory menghubungkan asesmen, produksi, dan portfolio kelas. Future Skills Hub menambahkan AI Tutor server-side, simulasi karier/freelance, kompetisi, sertifikat digital, analitik kompetensi, laporan Guru, prestasi siswa, inventaris alat, booking studio, notifikasi, dan kontrol administrator. Migration dan provider AI wajib diverifikasi di staging sebelum digunakan.</p></div>
          <div className="flex flex-wrap gap-2">{!preview ? <><Button variant="primary" onClick={() => onNavigate?.('phase7')} icon={<Sparkles size={15} />}>Future Skills Hub</Button><Button variant="secondary" onClick={() => onNavigate?.('factory')} icon={<Factory size={15} />}>Teaching Factory</Button><Button variant="secondary" onClick={() => onNavigate?.('projects')} icon={<Layers3 size={15} />}>Creative Projects</Button><Button variant="secondary" onClick={() => onNavigate?.('lms')} icon={<BookOpenCheck size={15} />}>Learning Studio</Button><Button variant="secondary" onClick={() => onNavigate?.('showcase')} icon={<ArrowUpRight size={15} />}>Showcase publik</Button><Button variant="secondary" onClick={() => onNavigate?.('classes')} icon={<Users size={15} />}>Buka kelas</Button></> : null}<a className="btn-primary" href="/legacy.html">Studio lama · mode lokal <ArrowUpRight size={15} /></a></div>
        </div>
      </section>

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan platform">
        <MetricCard icon={<Users size={17} />} label="Kelas yang dapat diakses" value={preview ? '—' : loading ? null : error ? '—' : String(classes.length)} detail={preview ? 'Preview tidak memuat data' : profile?.role === 'siswa' ? 'Sesuai pendaftaran akun' : 'Dari Supabase · sesuai RLS'} tone="orange" />
        <MetricCard icon={<ShieldCheck size={17} />} label="Role aktif" value={preview ? '—' : profile ? roleLabel(profile.role) : '—'} detail={preview ? 'Tidak ada role simulasi' : 'Bersumber dari profil database'} tone="mint" />
        <MetricCard icon={<BookOpenCheck size={17} />} label="Materi & asesmen" value="Learning Studio" detail="Dikelola per kelas · menu sidebar" tone="blue" />
        <MetricCard icon={<Activity size={17} />} label="Progres belajar" value="Self-reported" detail="Bukan nilai atau bukti asesmen" tone="purple" />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_.85fr]">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6"><div><p className="text-sm font-bold text-white">Kelas & komunitas</p><p className="mt-1 text-[11px] text-muted">{preview ? 'Data sengaja tidak dimuat pada pratinjau.' : 'Query memakai sesi Supabase; policy RLS perlu diterapkan dan diuji di project sekolah.'}</p></div>{!preview ? <button onClick={() => onNavigate?.('classes')} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#c8cbd1] hover:text-accent-soft">Semua kelas <ArrowRight size={13} /></button> : null}</div>
            {preview ? <EmptyState icon={<Users size={20} />} title="Kelas belum dimuat" description="Login dan konfigurasi database diperlukan untuk menampilkan kelas asli." /> : loading ? <div className="space-y-3 p-5"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : error ? <EmptyState icon={<CircleDashed size={20} />} title="Koneksi kelas perlu diperiksa" description={error} action={<button onClick={() => window.location.reload()} className="text-xs font-bold text-accent-soft">Muat ulang</button>} /> : classes.length ? <div className="divide-y divide-line">{classes.slice(0, 4).map((item) => <ClassRow key={item.id} item={item} />)}</div> : <EmptyState icon={<GraduationCap size={21} />} title={profile?.role === 'siswa' ? 'Belum terdaftar di kelas' : 'Belum ada kelas'} description={profile?.role === 'siswa' ? 'Minta guru sekolah menambahkan akun ini ke kelas.' : 'Buat kelas pertama agar daftar peserta dan aktivitas belajar dapat dikelola.'} action={canManage ? <Button variant="secondary" onClick={() => onNavigate?.('classes')} icon={<Plus size={14} />}>Buat kelas</Button> : undefined} />}
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6"><div><p className="text-sm font-bold text-white">Learning pulse</p><p className="mt-1 text-[11px] text-muted">Ringkasan progres berbasis aktivitas nyata.</p></div><span className="rounded-md border border-line px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#9ba0a9]">Phase 2 + 3</span></div>
            <EmptyState icon={<Layers3 size={20} />} title="Belum ada data pembelajaran" description="Materi, tugas, kuis, serta peta evidence kompetensi Phase 2–3 akan tampil setelah migration diterapkan dan workflow kelas berisi data nyata. Tidak ada nilai dummy." />
          </Card>
        </div>

        <aside className="space-y-5">
          <Card className="p-5 sm:p-6"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-mint/15 bg-mint/[.06] text-mint"><ShieldCheck size={18} /></div><div><p className="text-sm font-bold text-white">Akses & keamanan</p><p className="mt-1 text-[10px] text-muted">Identitas dan kebijakan</p></div></div><div className="mt-5 space-y-3"><StatusLine label="Sesi autentikasi" value={preview ? 'Tidak aktif' : 'Aktif'} good={!preview} /><StatusLine label="Role dari DB" value={preview ? '—' : profile ? roleLabel(profile.role) : '—'} good={!preview} /><StatusLine label="RLS" value="Perlu diuji di project" good={false} /><StatusLine label="Sinkronisasi perangkat" value="Belum tersedia" good={false} /></div><p className="mt-4 border-t border-line pt-4 text-[10px] leading-5 text-muted">Key server tidak pernah dikirim ke browser. Data kelas tetap dibatasi policy database.</p></Card>

          <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-5 py-4"><div><p className="text-sm font-bold text-white">Roadmap platform</p><p className="mt-1 text-[10px] text-muted">Implementasi bertahap</p></div><Camera size={17} className="text-accent" /></div><div className="space-y-1 p-3"><Roadmap number="01" title="Foundation & autentikasi" status={preview ? 'Preview' : 'Staging pending'} /><Roadmap number="02" title="LMS & assessment" status="Source siap · backend pending" /><Roadmap number="03" title="Creative Competency Academies" status="10 modul authored · staging pending" active /><Roadmap number="04" title="Virtual labs" status="10 simulator interaktif" active /><Roadmap number="05" title="Creative projects & portfolio" status="Source siap · staging pending" active /><Roadmap number="06" title="Teaching Factory · Creative Media Production" status="Source siap · staging pending" active /><Roadmap number="07" title="Future Skills Hub · AI, career, studio & analytics" status="Source siap · staging pending" active /></div></Card>
        </aside>
      </div>

      <p className="mt-6 flex items-start gap-2 text-[10px] leading-5 text-[#737984]"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-mint" />{preview ? 'Pratinjau menampilkan struktur antarmuka saja; semua record sengaja dikosongkan.' : `Akun dibuat ${formatDate(profile?.created_at ?? new Date().toISOString())}. Data akademik belum dimigrasikan dari versi lama.`}</p>
    </div>
  );
}

function MetricCard({ icon, label, value, detail, tone }: { icon: ReactNode; label: string; value: string | null; detail: string; tone: 'orange' | 'mint' | 'blue' | 'purple' }) {
  const tones = { orange: 'border-accent/15 bg-accent/[.07] text-accent', mint: 'border-mint/15 bg-mint/[.06] text-mint', blue: 'border-blue-400/15 bg-blue-400/[.06] text-blue-300', purple: 'border-violet-400/15 bg-violet-400/[.06] text-violet-300' };
  return <Card className="p-4"><div className="flex items-center justify-between"><div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${tones[tone]}`}>{icon}</div><span className="h-1.5 w-1.5 rounded-full bg-[#646a73]" /></div><p className="mt-4 text-[10px] font-semibold text-muted">{label}</p>{value === null ? <Skeleton className="mt-2 h-6 w-24" /> : <p className={`mt-1 text-lg font-bold tracking-tight ${value === 'Belum tersedia' ? 'text-[#a1a6af]' : 'text-white'}`}>{value}</p>}<p className="mt-1 text-[9px] text-[#767c86]">{detail}</p></Card>;
}

function ClassRow({ item }: { item: DkvClass }) {
  return <div className="flex items-center gap-3 px-5 py-3.5 sm:px-6"><div className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[#0c0e10] text-[#b6bbc3]"><GraduationCap size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-white">{item.name}</p><p className="mt-1 truncate text-[10px] text-muted">{item.school_name || 'Nama sekolah belum diisi'} · dibuat {formatDate(item.created_at)}</p></div><span className="rounded-full border border-mint/15 bg-mint/[.05] px-2.5 py-1 text-[9px] font-bold text-[#a9dfce]">Aktif</span></div>;
}

function StatusLine({ label, value, good }: { label: string; value: string; good: boolean }) {
  return <div className="flex items-center justify-between gap-3"><span className="text-[11px] text-[#9298a2]">{label}</span><span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${good ? 'text-[#a8e0ce]' : 'text-[#9298a2]'}`}><span className={`h-1.5 w-1.5 rounded-full ${good ? 'bg-mint' : 'bg-[#626872]'}`} />{value}</span></div>;
}

function Roadmap({ number, title, status, active = false }: { number: string; title: string; status: string; active?: boolean }) {
  return <div className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${active ? 'bg-white/[.035]' : ''}`}><span className={`font-mono text-[9px] ${active ? 'text-accent' : 'text-[#666c75]'}`}>{number}</span><span className={`flex-1 text-[10px] ${active ? 'font-bold text-white' : 'text-[#a1a6ae]'}`}>{title}</span><span className={`text-[8px] font-semibold ${active ? 'text-accent-soft' : 'text-[#707680]'}`}>{status}</span></div>;
}
