import { useState, type FormEvent, type ReactNode } from 'react';
import { BadgeCheck, Copy, KeyRound, Mail, Shield, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { Button, Card, PageHeading } from '../components/Ui';
import { formatDate, roleLabel } from '../lib/format';
import type { Profile } from '../types/database';

export function AccountPage({ profile }: { profile: Profile }) {
  const { session, updateName } = useAuth();
  const { notify } = useToast();
  const [name, setName] = useState(profile.full_name);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) { notify('Nama minimal 2 karakter.', 'error'); return; }
    setBusy(true);
    try { await updateName(name); notify('Profil diperbarui pada database.'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Profil gagal disimpan.', 'error'); }
    finally { setBusy(false); }
  }

  async function copyId() {
    try { await navigator.clipboard.writeText(profile.id); notify('User ID disalin.'); }
    catch { notify('Clipboard tidak tersedia pada browser ini.', 'error'); }
  }

  return <div className="animate-enter"><PageHeading eyebrow="ACCOUNT & IDENTITY" title="Profil akun" description="Nama profil dapat diperbarui. Email autentikasi dan role dikelola dengan kebijakan sekolah." /><div className="grid gap-5 xl:grid-cols-[1fr_.8fr]"><Card className="p-5 sm:p-7"><div className="mb-6 flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/15 bg-accent/[.07] text-accent"><UserRound size={20} /></div><div><p className="text-sm font-bold text-white">Informasi profil</p><p className="mt-1 text-[10px] text-muted">Disimpan ke public.profiles</p></div></div><form onSubmit={save} className="space-y-4"><div><label className="label" htmlFor="profile-name">Nama tampilan</label><input id="profile-name" className="field" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} minLength={2} required /></div><div><label className="label" htmlFor="profile-email">Email autentikasi</label><div className="relative"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#747a84]" /><input id="profile-email" className="field pl-10 text-[#9da2ab]" value={session?.user.email || ''} readOnly aria-readonly="true" /></div><p className="mt-1.5 text-[10px] text-[#727882]">Email hanya dapat diubah melalui alur autentikasi Supabase.</p></div><Button type="submit" variant="primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan profil'}</Button></form></Card><Card className="p-5 sm:p-7"><p className="text-sm font-bold text-white">Akses & keamanan</p><p className="mt-1 text-[11px] text-muted">Role tidak diubah dari browser.</p><div className="mt-5 space-y-4"><InfoRow icon={<Shield size={15} />} label="Role database" value={roleLabel(profile.role)} /><InfoRow icon={<BadgeCheck size={15} />} label="Akun" value="Autentikasi Supabase" /><InfoRow icon={<KeyRound size={15} />} label="Dibuat" value={formatDate(profile.created_at)} /></div><div className="mt-5 rounded-xl border border-line bg-[#0d0f12] p-3.5"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#747a84]">User ID</p><p className="mt-1 truncate font-mono text-[10px] text-[#c1c5cc]">{profile.id}</p></div><button className="rounded-lg border border-line p-2 text-muted hover:text-white" onClick={() => void copyId()} aria-label="Salin user ID"><Copy size={14} /></button></div></div><p className="mt-4 text-[10px] leading-5 text-[#777d86]">Role diprovisikan oleh Super Admin melalui Supabase Edge Function atau tooling tepercaya. Tidak ada pemilih role mandiri.</p></Card></div></div>;
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="flex items-center gap-3"><span className="text-[#868c95]">{icon}</span><span className="flex-1 text-[11px] text-muted">{label}</span><span className="text-[11px] font-semibold text-white">{value}</span></div>;
}
