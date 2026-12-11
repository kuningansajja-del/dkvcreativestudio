import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Copy, MailPlus, RefreshCw, ShieldCheck, UserCog, Users } from 'lucide-react';
import { inviteManagedUser, listManagedUsers, setManagedUserRole, type ManagedUser } from '../lib/admin';
import { errorMessage, formatDate, roleLabel } from '../lib/format';
import type { UserRole } from '../types/database';
import { Button, Card, EmptyState, FieldError, PageHeading, Skeleton } from '../components/Ui';
import { useToast } from '../components/ToastProvider';

const roles: UserRole[] = ['siswa','guru','admin'];

export function AdminUsersPage({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyUser, setBusyUser] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('siswa');
  const { notify } = useToast();

  const load = useCallback(async (targetPage: number) => {
    setLoading(true); setError('');
    try { const result = await listManagedUsers(targetPage); setUsers(result.users); setPage(result.page); setHasMore(result.hasMore); }
    catch (cause) { setError(errorMessage(cause)); setUsers([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(1); }, [load]);

  async function copyUserId(userId: string) {
    try { await navigator.clipboard.writeText(userId); notify('UUID akun disalin untuk enrollment kelas.'); }
    catch { notify('Clipboard tidak tersedia pada browser ini.', 'error'); }
  }

  async function changeRole(user: ManagedUser, nextRole: UserRole) {
    if (user.id === currentUserId) { notify('Peran akun sendiri tidak dapat diubah dari menu ini.', 'error'); return; }
    setBusyUser(user.id);
    try { await setManagedUserRole(user.id, nextRole); notify(`Role ${user.full_name || user.email} diperbarui menjadi ${roleLabel(nextRole)}.`); await load(page); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setBusyUser(''); }
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setInviteBusy(true); setInviteError('');
    try {
      await inviteManagedUser({ email: email.trim(), fullName: fullName.trim(), role });
      notify(`Undangan dikirim ke ${email.trim()}.`); setInviteOpen(false); setEmail(''); setFullName(''); setRole('siswa'); await load(1);
    } catch (cause) { setInviteError(errorMessage(cause)); }
    finally { setInviteBusy(false); }
  }

  return (
    <div className="animate-enter">
      <PageHeading eyebrow="SUPER ADMIN · USER DIRECTORY" title="Akun & role" description="Undang akun dan tetapkan akses melalui Edge Function tepercaya. Service role key tidak pernah dikirim ke browser." action={<Button variant="primary" onClick={() => setInviteOpen(true)} icon={<MailPlus size={15} />}>Undang pengguna</Button>} />
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-mint/15 bg-mint/[.06] text-mint"><Users size={17} /></div><div><p className="text-xs font-bold text-white">Direktori akun sekolah</p><p className="mt-1 text-[10px] text-muted">Daftar berasal dari Supabase Auth + profiles. Role berubah hanya melalui server.</p></div></div><Button onClick={() => void load(page)} disabled={loading} icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}>Muat ulang</Button></Card>

      {error ? <Card className="border-amber-400/20 bg-amber-400/[.025] p-5"><div className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/[.08] text-amber-200"><UserCog size={17} /></div><div><h2 className="text-sm font-bold text-white">Admin service belum tersedia</h2><p className="mt-2 text-xs leading-5 text-[#c4bdad]">{error}</p><p className="mt-2 text-[10px] leading-5 text-muted">Deploy <code className="rounded bg-black/25 px-1 py-0.5">supabase/functions/admin-manage-users</code> dan atur secret hanya di Supabase. Tidak ada fallback ke update role dari browser.</p><button className="mt-3 text-xs font-bold text-accent-soft" onClick={() => void load(page)}>Coba lagi</button></div></div></Card> : loading ? <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : users.length ? <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-line bg-white/[.025]"><th className="px-5 py-3 text-[9px] font-extrabold uppercase tracking-[.13em] text-[#838a94]">Pengguna</th><th className="px-5 py-3 text-[9px] font-extrabold uppercase tracking-[.13em] text-[#838a94]">Bergabung</th><th className="px-5 py-3 text-[9px] font-extrabold uppercase tracking-[.13em] text-[#838a94]">Konfirmasi email</th><th className="px-5 py-3 text-[9px] font-extrabold uppercase tracking-[.13em] text-[#838a94]">Role</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-line/70 last:border-0"><td className="px-5 py-4"><p className="text-xs font-bold text-white">{user.full_name || 'Nama belum diisi'}{user.id === currentUserId ? <span className="ml-2 rounded bg-white/[.07] px-1.5 py-0.5 text-[8px] font-bold text-[#aeb3bb]">AKUN SAYA</span> : null}</p><div className="mt-1 flex flex-wrap items-center gap-2"><p className="text-[10px] text-muted">{user.email}</p><button type="button" className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[9px] font-semibold text-[#848b95] hover:bg-white/[.05] hover:text-white" onClick={() => void copyUserId(user.id)} aria-label={`Salin UUID ${user.email}`} title="UUID untuk enrollment kelas"><Copy size={11} /> Salin ID</button></div></td><td className="px-5 py-4 text-[10px] text-[#b2b6bd]">{formatDate(user.created_at)}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${user.email_confirmed_at ? 'border border-mint/15 bg-mint/[.05] text-[#9fddc9]' : 'border border-amber-400/15 bg-amber-400/[.05] text-amber-200'}`}>{user.email_confirmed_at ? 'Terkonfirmasi' : 'Menunggu'}</span></td><td className="px-5 py-4"><select className="field max-w-[160px] py-2 text-[10px]" aria-label={`Role ${user.email}`} disabled={user.id === currentUserId || busyUser === user.id} value={user.role} onChange={(event) => void changeRole(user, event.target.value as UserRole)}>{roles.map((value) => <option key={value} value={value}>{roleLabel(value)}</option>)}</select></td></tr>)}</tbody></table></div><div className="flex items-center justify-between border-t border-line px-5 py-3"><p className="text-[10px] text-muted">Halaman {page} · daftar paginated</p><div className="flex gap-2"><Button className="px-3 py-2" disabled={page <= 1 || loading} onClick={() => void load(page - 1)} icon={<ChevronLeft size={14} />}>Sebelumnya</Button><Button className="px-3 py-2" disabled={!hasMore || loading} onClick={() => void load(page + 1)}>Berikutnya <ChevronRight size={14} /></Button></div></div></Card> : <Card><EmptyState icon={<ShieldCheck size={21} />} title="Belum ada akun pada halaman ini" description="Jika akun seharusnya tersedia, muat ulang daftar atau periksa service function dan policy admin." /></Card>}

      {inviteOpen ? <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.currentTarget === event.target) setInviteOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="invite-title" className="w-full max-w-lg rounded-t-2xl border border-line bg-[#15171b] p-5 shadow-panel sm:rounded-2xl sm:p-6"><p className="eyebrow">AUTH INVITATION</p><h2 id="invite-title" className="mt-2 text-lg font-bold text-white">Undang pengguna sekolah</h2><p className="mt-1 text-[11px] leading-5 text-muted">Supabase mengirim tautan undangan email. Akun belum dapat masuk sebelum menyelesaikan konfirmasi.</p><form onSubmit={invite} className="mt-5 space-y-4"><div><label className="label" htmlFor="invite-name">Nama lengkap</label><input id="invite-name" className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={100} /></div><div><label className="label" htmlFor="invite-email">Email</label><input id="invite-email" className="field" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></div><div><label className="label" htmlFor="invite-role">Role awal</label><select id="invite-role" className="field" value={role} onChange={(event) => setRole(event.target.value as UserRole)}>{roles.map((value) => <option key={value} value={value}>{roleLabel(value)}</option>)}</select><p className="mt-1.5 text-[10px] text-muted">Role Super Admin diberikan hanya oleh administrator yang sudah tepercaya.</p></div>{inviteError ? <FieldError>{inviteError}</FieldError> : null}<div className="flex justify-end gap-2 border-t border-line pt-4"><Button type="button" onClick={() => setInviteOpen(false)}>Batal</Button><Button type="submit" variant="primary" disabled={inviteBusy}>{inviteBusy ? 'Mengirim undangan…' : 'Kirim undangan'}</Button></div></form></section></div> : null}
    </div>
  );
}
