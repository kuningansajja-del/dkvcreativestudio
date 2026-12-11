import { useState } from 'react';
import { ArrowUpRight, Check, Clipboard, Database, KeyRound, ShieldCheck, Terminal } from 'lucide-react';
import { Button, Card } from '../components/Ui';

export function SetupScreen({ onPreview, onShowcase }: { onPreview: () => void; onShowcase: () => void }) {
  const [copied, setCopied] = useState(false);
  const command = 'cp .env.example .env.local';
  async function copyCommand() {
    try { await navigator.clipboard.writeText(command); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { setCopied(false); }
  }

  return (
    <main className="app-grid flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-5xl animate-enter">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-white"><KeyRound size={20} /></div><div><p className="text-sm font-black tracking-wide text-white">DKV CREATIVE STUDIO</p><p className="text-[10px] text-muted">Belajar Visual, Berkarya Profesional.</p></div></div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" />Supabase belum dikonfigurasi</span>
        </div>

        <Card className="overflow-hidden shadow-panel">
          <div className="grid lg:grid-cols-[1.1fr_.9fr]">
            <div className="p-6 sm:p-9 lg:p-11">
              <p className="eyebrow mb-3">PHASE 1 · FOUNDATION</p>
              <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">Sambungkan project sekolah untuk mengaktifkan autentikasi.</h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-muted">Aplikasi tidak membuat akun, role, atau metrik contoh. Isi konfigurasi Supabase agar login, profil, dan data kelas memakai database persisten.</p>
              <div className="mt-8 space-y-4">
                <SetupStep number="01" icon={<Database size={17} />} title="Siapkan Supabase project" description="Jalankan supabase-schema.sql sebagai administrator project. SQL ini membuat Auth profile, role catalog, kelas, dan kebijakan RLS." />
                <SetupStep number="02" icon={<Terminal size={17} />} title="Pasang konfigurasi lokal" description="Buat .env.local lalu isi URL project dan publishable/anon key dari Supabase Project Settings → API." />
                <div className="ml-[46px] flex flex-wrap items-center gap-2 rounded-xl border border-line bg-[#0b0c0e] p-2.5">
                  <code className="flex-1 px-2 font-mono text-xs text-[#d5d7dc]">{command}</code>
                  <Button type="button" variant="quiet" className="py-1.5 text-xs" onClick={copyCommand} icon={copied ? <Check size={14} /> : <Clipboard size={14} />}>{copied ? 'Tersalin' : 'Salin'}</Button>
                </div>
                <SetupStep number="03" icon={<ShieldCheck size={17} />} title="Jangan masukkan service_role key" description="Key rahasia hanya boleh berada pada Supabase Edge Function/server. Browser menggunakan anon/publishable key dan RLS." />
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button type="button" variant="primary" onClick={onPreview} icon={<ArrowUpRight size={16} />}>Lihat pratinjau tanpa data</Button>
                <Button type="button" variant="secondary" onClick={onShowcase}>Lihat showcase publik</Button>
                <a className="btn-secondary" href="/legacy.html">Buka studio lama · mode lokal</a>
              </div>
              <p className="mt-5 text-[11px] leading-5 text-[#8d929b]">Pratinjau tidak mengaktifkan login dan tidak menampilkan data siswa. Halaman studio lama tetap tersedia sebagai demo local-first yang terpisah.</p>
            </div>
            <div className="relative hidden overflow-hidden border-l border-line bg-[#0c0e10] p-9 lg:block">
              <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-[90px]" />
              <div className="relative flex h-full flex-col justify-between">
                <div><p className="eyebrow">ACCESS CONTROL</p><h2 className="mt-3 text-2xl font-bold leading-snug">Role berasal dari database.<br /><span className="text-[#8f959e]">Bukan dari selector di browser.</span></h2></div>
                <div className="space-y-3">
                  <RoleSetup role="SUPER ADMIN" access="Administrasi pengguna & konfigurasi" tone="text-accent" />
                  <RoleSetup role="GURU" access="Kelas, materi & evaluasi" tone="text-blue-300" />
                  <RoleSetup role="SISWA" access="Belajar, tugas & portofolio" tone="text-mint" />
                </div>
                <div className="rounded-2xl border border-line bg-white/[.025] p-4"><p className="text-xs font-bold text-white">RLS · Row Level Security</p><p className="mt-1.5 text-[11px] leading-5 text-muted">Setelah schema diterapkan, query memakai sesi pengguna. Kebijakan database membatasi akses per akun dan kelas; uji RLS sebelum go-live.</p></div>
              </div>
            </div>
          </div>
        </Card>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#737882]"><span>Foundation UI · React · TypeScript · Tailwind CSS · Supabase-ready</span><span>Belum ada koneksi database aktif</span></div>
      </div>
    </main>
  );
}

function SetupStep({ number, icon, title, description }: { number: string; icon: React.ReactNode; title: string; description: string }) {
  return <div className="flex gap-3"><div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-[#bdc1c8]">{icon}</div><div><p className="text-xs font-bold text-white"><span className="mr-2 font-mono text-accent">{number}</span>{title}</p><p className="mt-1 text-[11px] leading-5 text-muted">{description}</p></div></div>;
}

function RoleSetup({ role, access, tone }: { role: string; access: string; tone: string }) {
  return <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-[#15171a] px-4 py-3"><div><p className={`text-[10px] font-extrabold tracking-[.14em] ${tone}`}>{role}</p><p className="mt-1 text-[11px] text-[#a4a9b1]">{access}</p></div><ShieldCheck size={16} className="shrink-0 text-[#68707a]" /></div>;
}
