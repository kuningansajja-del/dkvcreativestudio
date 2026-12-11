import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Camera, Eye, EyeOff, Film, KeyRound, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { Button } from '../components/Ui';
import { errorMessage } from '../lib/format';

export function PasswordUpdateScreen() {
  const { updatePassword, completeRecovery, signOut } = useAuth();
  const [done, setDone] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice('');
    if (password.length < 8) { setError('Password baru minimal 8 karakter.'); return; }
    if (password !== confirm) { setError('Konfirmasi password belum sama.'); return; }
    setBusy(true);
    try { await updatePassword(password); setPassword(''); setConfirm(''); setDone(true); setNotice('Password berhasil diperbarui.'); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }

  return <main className="app-grid flex min-h-screen items-center justify-center px-4 py-10"><section className="surface w-full max-w-md rounded-3xl p-6 shadow-panel sm:p-8"><BrandLockup /><p className="eyebrow mt-8">ACCOUNT RECOVERY</p><h1 className="mt-2 text-2xl font-bold text-white">Atur password baru</h1><p className="mt-2 text-sm leading-6 text-muted">Tautan pemulihan Supabase memberi sesi sementara untuk memperbarui password akun ini.</p>{done ? <div className="mt-6 space-y-4"><div className="rounded-xl border border-mint/20 bg-mint/[.06] p-3 text-xs text-[#b7ead8]" role="status">{notice}</div><Button type="button" variant="primary" className="w-full" onClick={completeRecovery}>Lanjut ke workspace</Button></div> : <form className="mt-6 space-y-4" onSubmit={submit}><div><label className="label" htmlFor="new-password">Password baru</label><input id="new-password" className="field" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} /></div><div><label className="label" htmlFor="confirm-password">Ulangi password baru</label><input id="confirm-password" className="field" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} maxLength={128} /></div>{error ? <div className="rounded-xl border border-red-400/20 bg-red-500/[.06] p-3 text-xs text-red-200" role="alert">{error}</div> : null}{notice ? <div className="rounded-xl border border-mint/20 bg-mint/[.06] p-3 text-xs text-[#b7ead8]" role="status">{notice}</div> : null}<Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Memperbarui…' : 'Simpan password baru'}</Button></form>}<button className="mt-4 w-full text-center text-xs font-semibold text-[#a1a6af] hover:text-white" onClick={() => void signOut()}>Batalkan dan keluar</button></section></main>;
}

export function AuthScreen({ onPreview, onShowcase }: { onPreview: () => void; onShowcase: () => void }) {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else {
        const result = await signUp(email.trim(), password, fullName);
        if (result.needsEmailConfirmation) {
          setNotice('Akun berhasil didaftarkan. Periksa email untuk mengonfirmasi akun sebelum masuk. Role awal otomatis Siswa.');
          setMode('login');
          setPassword('');
        } else {
          setNotice('Akun siswa berhasil dibuat. Profil dibuat dari database; role tidak dapat dipilih sendiri.');
        }
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    setBusy(true); setError(''); setNotice('');
    try {
      if (!email.trim()) throw new Error('Masukkan email akun terlebih dahulu.');
      await resetPassword(email.trim());
      setNotice('Jika alamat tersebut terdaftar, tautan reset password akan dikirim melalui email.');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink lg:grid lg:grid-cols-[1.04fr_.96fr]">
      <section className="relative hidden min-h-screen overflow-hidden border-r border-white/10 lg:block">
        <img src="/studio-hero.jpg" alt="Ruang produksi visual dengan kamera dan pencahayaan studio" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#101114]/90 via-[#101114]/55 to-[#101114]/95" />
        <div className="absolute inset-0 app-grid opacity-40" />
        <div className="relative flex min-h-screen flex-col justify-between p-10 xl:p-14">
          <BrandLockup />
          <div className="max-w-xl pb-10">
            <div className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-[#d1d4da]"><span className="h-px w-8 bg-accent" /> Creative learning workspace</div>
            <h1 className="text-5xl font-bold leading-[1.08] tracking-[-.04em] text-white xl:text-6xl">Belajar visual.<br /><span className="text-accent">Berkarya profesional.</span></h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-[#c1c4cb]">Ruang belajar produksi kreatif untuk membangun kompetensi kamera, cahaya, cerita, kolaborasi, dan karya yang bertanggung jawab.</p>
            <div className="mt-10 grid grid-cols-3 gap-3">
              <FeaturePill icon={<Camera size={16} />} label="Photography" />
              <FeaturePill icon={<Film size={16} />} label="Film & Video" />
              <FeaturePill icon={<Sparkles size={16} />} label="Creative Lab" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#8f949d]"><span>SMK DKV · Learning platform foundation</span><span>01 / 06 · Foundation</span></div>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px] animate-enter">
          <div className="mb-8 lg:hidden"><BrandLockup /></div>
          <div className="mb-7">
            <p className="eyebrow mb-3">{mode === 'login' ? 'WELCOME BACK' : 'STUDENT ACCESS'}</p>
            <h2 className="text-3xl font-bold tracking-tight text-white">{mode === 'login' ? 'Masuk ke studio' : 'Buat akun siswa'}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{mode === 'login' ? 'Gunakan akun sekolah yang terdaftar di Supabase Auth.' : 'Akun pendaftaran mandiri dibuat sebagai Siswa. Guru dan Super Admin diundang administrator.'}</p>
          </div>

          <div className="surface rounded-[24px] p-5 shadow-panel sm:p-7">
            <div className="mb-6 grid grid-cols-2 rounded-xl border border-line bg-[#0d0f12] p-1" role="tablist" aria-label="Jenis autentikasi">
              <button type="button" onClick={() => { setMode('login'); setError(''); setNotice(''); }} className={`rounded-lg px-3 py-2.5 text-xs font-bold transition ${mode === 'login' ? 'bg-[#25282d] text-white shadow' : 'text-muted hover:text-white'}`} role="tab" aria-selected={mode === 'login'}>Masuk</button>
              <button type="button" onClick={() => { setMode('signup'); setError(''); setNotice(''); }} className={`rounded-lg px-3 py-2.5 text-xs font-bold transition ${mode === 'signup' ? 'bg-[#25282d] text-white shadow' : 'text-muted hover:text-white'}`} role="tab" aria-selected={mode === 'signup'}>Daftar siswa</button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === 'signup' ? <div><label className="label" htmlFor="fullName">Nama lengkap</label><input id="fullName" className="field" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={100} placeholder="Nama siswa" /></div> : null}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <div className="relative"><Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#727781]" /><input id="email" className="field pl-11" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} placeholder="nama@sekolah.sch.id" /></div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><label className="label mb-0" htmlFor="password">Password</label>{mode === 'login' ? <button type="button" className="text-[11px] font-semibold text-[#b5bac2] hover:text-accent-soft" onClick={forgotPassword} disabled={busy}>Lupa password?</button> : null}</div>
                <div className="relative"><KeyRound size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#727781]" /><input id="password" className="field pl-11 pr-12" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} placeholder="Minimal 8 karakter" /><button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8d929b] hover:text-white" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
              </div>
              {error ? <div className="rounded-xl border border-red-400/20 bg-red-500/[.07] px-3 py-2.5 text-xs leading-5 text-red-200" role="alert">{error}</div> : null}
              {notice ? <div className="rounded-xl border border-mint/20 bg-mint/[.06] px-3 py-2.5 text-xs leading-5 text-[#b7ead8]" role="status">{notice}</div> : null}
              <Button type="submit" variant="primary" className="mt-2 w-full py-3" disabled={busy} icon={busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : <ArrowRight size={16} />}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk ke dashboard' : 'Daftar akun siswa'}</Button>
            </form>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-line bg-[#0d0f12] p-3.5 text-[11px] leading-5 text-[#9ba0a9]"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-mint" /><p>Role dan akses dibaca dari profil database. Form ini tidak memberi pilihan role atau hak admin di sisi browser.</p></div>
          </div>
          <div className="mt-5 flex flex-col items-center justify-between gap-3 text-[11px] text-[#8e939c] sm:flex-row"><button type="button" className="font-semibold hover:text-white" onClick={onPreview}>Pratinjau UI tanpa data</button><button type="button" className="font-semibold hover:text-accent-soft" onClick={onShowcase}>Lihat showcase publik</button><a href="/legacy.html" className="font-semibold hover:text-accent-soft">Buka studio lama · mode lokal</a></div>
          <p className="mt-8 text-center text-[10px] text-[#686d76]">DKV Creative Studio · Belajar Visual, Berkarya Profesional.</p>
        </div>
      </section>
    </main>
  );
}

function BrandLockup() {
  return <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-white shadow-lg shadow-orange-950/30"><Camera size={22} strokeWidth={2.2} /></div><div><p className="text-sm font-black tracking-[.08em] text-white">DKV <span className="text-accent">CREATIVE STUDIO</span></p><p className="mt-1 text-[9px] font-bold uppercase tracking-[.18em] text-[#9fa4ad]">Visual Learning Academy</p></div></div>;
}

function FeaturePill({ icon, label }: { icon: ReactNode; label: string }) {
  return <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-[11px] font-semibold text-[#e2e4e8] backdrop-blur-sm">{icon}<span>{label}</span></div>;
}
