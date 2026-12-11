import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, GraduationCap, Pencil, Plus, RefreshCw, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { countClassMembers, createClass, deleteClass, listClasses, updateClass } from '../lib/classes';
import { addClassMember, listClassMembers, removeClassMember, type ClassMember } from '../lib/members';
import { errorMessage, formatDate, roleLabel } from '../lib/format';
import type { DkvClass, Profile } from '../types/database';
import { Button, Card, EmptyState, FieldError, PageHeading, Skeleton } from '../components/Ui';
import { useToast } from '../components/ToastProvider';

interface ClassDraft { id?: string; name: string; schoolName: string }

export function ClassesPage({ profile }: { profile: Profile }) {
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingClass, setDeletingClass] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<ClassDraft | null>(null);
  const [expandedClass, setExpandedClass] = useState('');
  const canManage = profile.role === 'admin' || profile.role === 'guru';
  const { notify } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const rows = await listClasses();
      if (canManage && rows.length) {
        const enriched = await Promise.all(rows.map(async (item) => {
          try { return { ...item, memberCount: await countClassMembers(item.id) }; }
          catch { return { ...item, memberCount: null }; }
        }));
        setClasses(enriched);
      } else setClasses(rows);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }, [canManage]);

  useEffect(() => { void load(); }, [load]);

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const name = draft.name.trim();
    if (name.length < 2) { notify('Nama kelas minimal 2 karakter.', 'error'); return; }
    setSaving(true);
    try {
      if (draft.id) {
        await updateClass(draft.id, { name, schoolName: draft.schoolName.trim() });
        notify('Informasi kelas berhasil diperbarui.');
      } else {
        await createClass({ name, schoolName: draft.schoolName.trim(), createdBy: profile.id });
        notify('Kelas berhasil dibuat di Supabase.');
      }
      setDraft(null);
      await load();
    } catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSaving(false); }
  }

  async function removeClass(item: DkvClass) {
    const message = `Hapus permanen kelas “${item.name}”? Enrollment dan data belajar kelas akan terhapus; akun siswa tidak dihapus, portfolio kehilangan kaitan kelas. Migration LMS menolak penghapusan bila file privat masih tertaut—hapus/export file melalui alur berizin terlebih dahulu.`;
    if (!window.confirm(message)) return;
    setDeletingClass(item.id);
    try {
      await deleteClass(item.id);
      if (expandedClass === item.id) setExpandedClass('');
      notify('Kelas dihapus sesuai kebijakan database.');
      await load();
    } catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setDeletingClass(''); }
  }

  const filtered = classes.filter((item) => `${item.name} ${item.school_name ?? ''}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="animate-enter">
      <PageHeading eyebrow="CLASS MANAGEMENT" title={profile.role === 'siswa' ? 'Kelas Saya' : 'Manajemen Kelas'} description={profile.role === 'siswa' ? 'Kelas dimuat memakai sesi Supabase. Policy RLS perlu diterapkan dan diuji pada project sekolah.' : 'Buat/perbarui kelas dan kelola enrollment. Hak akses server dibatasi oleh RLS setelah schema diterapkan.'} action={canManage ? <Button variant="primary" onClick={() => setDraft({ name: '', schoolName: '' })} icon={<Plus size={15} />}>Buat kelas</Button> : undefined} />

      <Card className="mb-5 p-4 sm:p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="flex flex-1 items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-[#0c0e10] text-[#a4a9b1]"><Building2 size={17} /></span><div><p className="text-xs font-bold text-white">Kelas berbasis database</p><p className="mt-1 text-[10px] text-muted">{canManage ? `${classes.length} kelas terjangkau · ${profile.role === 'admin' ? 'cakupan administrator' : 'kelas yang dikelola'}` : 'Tidak dapat mengakses kelas lain tanpa enrollment.'}</p></div></div><div className="relative w-full sm:max-w-[280px]"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#747a84]" /><input className="field py-2.5 pl-9 text-xs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari kelas…" aria-label="Cari kelas" /></div><Button variant="secondary" onClick={() => void load()} disabled={loading} icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}>Muat ulang</Button></div></Card>

      {error ? <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/[.06] p-4 text-xs leading-5 text-red-200" role="alert"><p className="font-bold">Kelas gagal dimuat</p><p className="mt-1">{error}</p><button className="mt-3 font-bold text-white underline underline-offset-2" onClick={() => void load()}>Coba lagi</button></div> : null}

      {loading ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3"><Skeleton className="h-44" /><Skeleton className="h-44" /><Skeleton className="h-44" /></div> : filtered.length ? <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">{filtered.map((item) => <ClassCard key={item.id} item={item} canManage={canManage} canManageStaff={profile.role === 'admin'} expanded={expandedClass === item.id} onEdit={() => setDraft({ id: item.id, name: item.name, schoolName: item.school_name || '' })} onMembers={() => setExpandedClass((current) => current === item.id ? '' : item.id)} onMembersChanged={() => void load()} deleting={deletingClass === item.id} onDelete={() => void removeClass(item)} />)}</div> : error ? null : query ? <EmptyState icon={<Search size={20} />} title="Tidak ada hasil" description={`Tidak ada kelas yang cocok dengan “${query}”.`} /> : <Card><EmptyState icon={<GraduationCap size={22} />} title={profile.role === 'siswa' ? 'Belum ada kelas terdaftar' : 'Belum ada kelas'} description={profile.role === 'siswa' ? 'Hubungi guru agar akun sekolah ini ditambahkan sebagai anggota kelas.' : 'Buat kelas pertama. Data akan disimpan ke tabel classes dan dibatasi dengan RLS.'} action={canManage ? <Button variant="primary" onClick={() => setDraft({ name: '', schoolName: '' })} icon={<Plus size={14} />}>Buat kelas</Button> : undefined} /></Card>}

      {draft ? <ClassEditor draft={draft} busy={saving} onChange={setDraft} onClose={() => setDraft(null)} onSubmit={saveDraft} /> : null}
    </div>
  );
}

function ClassCard({ item, canManage, canManageStaff, expanded, onEdit, onMembers, onMembersChanged, deleting, onDelete }: { item: DkvClass; canManage: boolean; canManageStaff: boolean; expanded: boolean; onEdit: () => void; onMembers: () => void; onMembersChanged: () => void; deleting: boolean; onDelete: () => void }) {
  return <div className="space-y-3"><Card className="group overflow-hidden transition hover:border-[#3b3f46]"><div className="h-1 bg-gradient-to-r from-accent via-[#ff936a] to-transparent" /><div className="p-5"><div className="flex items-start justify-between gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/15 bg-accent/[.07] text-accent"><GraduationCap size={20} /></div>{canManage ? <div className="flex gap-1"><button className="rounded-lg p-2 text-[#858b94] transition hover:bg-white/[.06] hover:text-white" onClick={onEdit} aria-label={`Edit ${item.name}`} title="Edit kelas"><Pencil size={15} /></button><button className="rounded-lg p-2 text-[#858b94] transition hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50" onClick={onDelete} disabled={deleting} aria-label={`Hapus ${item.name}`} title={deleting ? 'Menghapus kelas…' : 'Hapus kelas'}><Trash2 size={15} /></button></div> : <span className="rounded-full border border-mint/15 bg-mint/[.05] px-2.5 py-1 text-[9px] font-bold text-[#a5decf]">Terdaftar</span>}</div><h2 className="mt-5 text-base font-bold text-white">{item.name}</h2><p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted"><Building2 size={13} />{item.school_name || 'Nama sekolah belum diisi'}</p><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><span className="text-[10px] text-[#8a9099]">Dibuat {formatDate(item.created_at)}</span>{canManage ? <button onClick={onMembers} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold text-[#c3c7ce] hover:bg-white/[.05] hover:text-white"><Users size={13} />{item.memberCount === null ? 'Peserta tidak tersedia' : `${item.memberCount ?? 0} peserta`} <span className="text-accent">· Kelola</span></button> : <span className="text-[9px] font-semibold text-[#9ed7c6]">Akses tersedia</span>}</div></div></Card>{canManage && expanded ? <MemberManager classId={item.id} canManageStaff={canManageStaff} onChanged={onMembersChanged} /> : null}</div>;
}

function MemberManager({ classId, canManageStaff, onChanged }: { classId: string; canManageStaff: boolean; onChanged: () => void }) {
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState('');
  const [formError, setFormError] = useState('');
  const { notify } = useToast();
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setMembers(await listClassMembers(classId)); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }, [classId]);
  useEffect(() => { void load(); }, [load]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = userId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) { setFormError('Masukkan UUID akun siswa yang valid. ID dapat diberikan oleh Super Admin.'); return; }
    setSaving(true); setFormError('');
    try { await addClassMember(classId, id); setUserId(''); await load(); onChanged(); notify('Siswa berhasil ditambahkan ke kelas.'); }
    catch (cause) { setFormError(errorMessage(cause)); }
    finally { setSaving(false); }
  }

  async function remove(member: ClassMember) {
    if (!window.confirm(`Keluarkan ${member.full_name} dari kelas ini? Progress dan akun tidak dihapus.`)) return;
    try { await removeClassMember(classId, member.user_id); await load(); onChanged(); notify('Enrollment kelas dihapus. Akun siswa tetap aktif.'); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
  }

  return <Card className="border-[#34383f] bg-[#111316] p-4">
    <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold text-white">Anggota kelas</p><p className="mt-1 text-[10px] text-muted">Enrollment mengubah akses kelas, bukan menghapus akun.</p></div><button className="text-[10px] font-semibold text-[#9298a2] hover:text-white" onClick={() => void load()} disabled={loading}>Muat ulang</button></div>
    {error ? <p className="mt-3 rounded-lg border border-red-400/20 bg-red-500/[.06] p-2.5 text-[10px] leading-5 text-red-200" role="alert">{error}</p> : loading ? <div className="mt-4 space-y-2"><Skeleton className="h-10" /><Skeleton className="h-10" /></div> : members.length ? <div className="mt-3 max-h-56 space-y-1 overflow-y-auto">{members.map((member) => <div key={member.user_id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[.03]"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#272a30] text-[9px] font-bold text-white">{member.full_name.slice(0,1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-white">{member.full_name}</p><p className="text-[9px] text-muted">{roleLabel(member.role)} · joined {formatDate(member.joined_at)}</p></div>{member.role === 'siswa' || canManageStaff ? <button className="rounded-md px-2 py-1 text-[9px] font-semibold text-[#9298a2] hover:bg-red-500/10 hover:text-red-200" onClick={() => void remove(member)}>Keluarkan</button> : <span className="px-2 py-1 text-[9px] text-[#757c85]">Butuh admin untuk ubah staf</span>}</div>)}</div> : <p className="mt-4 rounded-lg border border-dashed border-line px-3 py-4 text-center text-[10px] text-muted">Belum ada enrollment pada kelas ini.</p>}
    <form onSubmit={add} className="mt-4 border-t border-line pt-3"><label className="label" htmlFor={`student-id-${classId}`}>Tambah akun siswa · UUID</label><div className="flex gap-2"><input id={`student-id-${classId}`} className="field min-w-0 flex-1 py-2.5 font-mono text-[10px]" value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="00000000-0000-0000-0000-000000000000" required maxLength={36} /><Button type="submit" variant="primary" disabled={saving} className="shrink-0 px-3" icon={<UserPlus size={14} />}>{saving ? 'Menambah…' : 'Tambah'}</Button></div>{formError ? <FieldError>{formError}</FieldError> : null}<p className="mt-2 text-[9px] leading-4 text-[#727882]">Guru hanya dapat menambahkan akun ber-role Siswa. UUID harus berasal dari akun sekolah yang sudah terdaftar; email tidak dicari/ditampilkan di sini.</p></form>
  </Card>;
}

function ClassEditor({ draft, busy, onChange, onClose, onSubmit }: { draft: ClassDraft; busy: boolean; onChange: (draft: ClassDraft) => void; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const [error, setError] = useState('');
  return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.currentTarget === event.target) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="class-editor-title" className="w-full max-w-lg rounded-t-2xl border border-line bg-[#15171b] p-5 shadow-panel sm:rounded-2xl sm:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="eyebrow">CLASS WORKSPACE</p><h2 id="class-editor-title" className="mt-2 text-lg font-bold text-white">{draft.id ? 'Perbarui kelas' : 'Buat kelas baru'}</h2><p className="mt-1 text-[11px] text-muted">Akses kelas akan mengikuti role dan policy RLS.</p></div><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onClose} aria-label="Tutup dialog"><X size={17} /></button></div><form onSubmit={(event) => { event.preventDefault(); if (draft.name.trim().length < 2) { setError('Nama kelas minimal 2 karakter.'); return; } setError(''); onSubmit(event); }} className="space-y-4"><div><label className="label" htmlFor="class-name">Nama kelas <span className="text-accent">*</span></label><input id="class-name" className="field" value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} placeholder="Contoh: XI DKV 1" required minLength={2} maxLength={80} /></div><div><label className="label" htmlFor="school-name">Nama sekolah</label><input id="school-name" className="field" value={draft.schoolName} onChange={(event) => onChange({ ...draft, schoolName: event.target.value })} placeholder="Contoh: SMK Negeri …" maxLength={140} /></div>{error ? <FieldError>{error}</FieldError> : null}<div className="flex justify-end gap-2 border-t border-line pt-4"><Button type="button" onClick={onClose}>Batal</Button><Button type="submit" variant="primary" disabled={busy}>{busy ? 'Menyimpan…' : draft.id ? 'Simpan perubahan' : 'Buat kelas'}</Button></div></form></section></div>;
}
