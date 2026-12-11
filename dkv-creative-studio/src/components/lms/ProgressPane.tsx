import { useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, ClipboardCheck, GraduationCap, LoaderCircle, UserRound } from 'lucide-react';
import { Card, EmptyState, FieldError } from '../Ui';
import { errorMessage } from '../../lib/format';
import { listClassMembers } from '../../lib/members';
import type { ClassMember } from '../../lib/members';
import type { LmsWorkspaceData } from '../../types/lms';

interface ProgressPaneProps {
  classId: string;
  canManage: boolean;
  data: Pick<LmsWorkspaceData, 'lessons' | 'modules' | 'classProgress' | 'studentProgress'>;
}

export function ProgressPane({ classId, canManage, data }: ProgressPaneProps) {
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [rosterLoading, setRosterLoading] = useState(canManage);
  const [rosterError, setRosterError] = useState('');

  useEffect(() => {
    if (!canManage) { setRosterLoading(false); return; }
    let alive = true; setRosterLoading(true); setRosterError('');
    void listClassMembers(classId).then((rows) => { if (alive) setMembers(rows.filter((item) => item.role === 'siswa')); }).catch((cause) => { if (alive) setRosterError(errorMessage(cause)); }).finally(() => alive && setRosterLoading(false));
    return () => { alive = false; };
  }, [classId, canManage]);

  const publishedLessons = data.lessons.filter((lesson) => lesson.published && data.modules.some((module) => module.id === lesson.module_id && module.published));
  if (canManage) {
    const progressByStudent = new Map<string, typeof data.classProgress>();
    for (const row of data.classProgress) progressByStudent.set(row.progress.student_id, [...(progressByStudent.get(row.progress.student_id) ?? []), row]);
    return <div className="space-y-4"><Card className="p-4 sm:p-5"><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><Activity size={17} /></div><div><p className="text-sm font-bold text-white">Progress kelas</p><p className="mt-1 text-[10px] leading-5 text-muted">Progress lesson bersifat self-reported. Data tidak diperlakukan sebagai bukti kompetensi atau nilai asesmen.</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-3"><Stat label="Siswa terdaftar" value={rosterLoading ? '…' : String(members.length)} /><Stat label="Lesson terbit" value={String(publishedLessons.length)} /><Stat label="Record progress" value={String(data.classProgress.length)} /></div></Card>
      {rosterError ? <FieldError>{rosterError}</FieldError> : null}
      {rosterLoading ? <Card className="flex items-center gap-2 p-5 text-xs text-muted"><LoaderCircle size={14} className="animate-spin" />Memuat roster dari database…</Card> : members.length ? <Card className="overflow-hidden"><div className="border-b border-line px-4 py-3 sm:px-5"><p className="text-xs font-bold text-white">Ringkasan per siswa</p></div><div className="divide-y divide-line">{members.map((member) => { const rows = progressByStudent.get(member.user_id) ?? []; const completed = rows.filter((row) => row.progress.status === 'completed').length; const percent = publishedLessons.length ? Math.min(100, Math.round((completed / publishedLessons.length) * 100)) : 0; return <div key={member.user_id} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_1.2fr_auto] sm:items-center sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-[#0e1012] text-[10px] font-bold text-[#c5c9d0]">{member.full_name.slice(0,1).toUpperCase() || 'S'}</span><div className="min-w-0"><p className="truncate text-[11px] font-semibold text-white">{member.full_name}</p><p className="text-[9px] text-muted">{rows.length} lesson dicatat</p></div></div><div><div className="mb-1.5 flex items-center justify-between text-[9px]"><span className="text-muted">Lesson selesai (mandiri)</span><span className="font-mono text-[#d4d7dc]">{completed}/{publishedLessons.length}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-gradient-to-r from-accent to-[#ffae7d] transition-all" style={{ width: `${percent}%` }} /></div></div><span className="text-[10px] font-bold text-white">{publishedLessons.length ? `${percent}%` : '—'}</span></div>;})}</div></Card> : <Card><EmptyState icon={<UserRound size={21} />} title="Belum ada siswa di kelas" description="Tambah akun siswa melalui Manajemen Kelas agar daftar progres dapat ditampilkan." /></Card>}
      {data.classProgress.length ? <Card className="overflow-hidden"><div className="border-b border-line px-4 py-3 sm:px-5"><p className="text-xs font-bold text-white">Aktivitas lesson terakhir</p></div><div className="divide-y divide-line">{data.classProgress.slice(0, 20).map((row) => <div key={row.progress.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${row.progress.status === 'completed' ? 'bg-mint/[.08] text-mint' : 'bg-white/[.04] text-muted'}`}>{row.progress.status === 'completed' ? <CheckCircle2 size={15} /> : <Activity size={15} />}</span><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-white">{row.studentName} <span className="font-normal text-muted">· {row.lessonTitle}</span></p><p className="mt-1 text-[8px] text-muted">Diperbarui {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(row.progress.updated_at))}</p></div><span className="text-[9px] font-bold text-[#bdc2ca]">{row.progress.progress_percent}%</span></div>)}</div></Card> : null}</div>;
  }

  const completed = data.studentProgress.filter((item) => item.status === 'completed');
  const completedIds = new Set(completed.map((item) => item.lesson_id));
  const percent = publishedLessons.length ? Math.round((completedIds.size / publishedLessons.length) * 100) : 0;
  const moduleSummary = useMemo(() => data.modules.filter((module) => module.published).map((module) => {
    const lessons = publishedLessons.filter((lesson) => lesson.module_id === module.id);
    const done = lessons.filter((lesson) => completedIds.has(lesson.id)).length;
    return { module, total: lessons.length, done, percent: lessons.length ? Math.round(done / lessons.length * 100) : 0 };
  }), [data.modules, publishedLessons, completedIds]);
  return <div className="space-y-4"><Card className="overflow-hidden"><div className="bg-gradient-to-r from-accent/[.1] via-transparent to-transparent p-5 sm:p-7"><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/[.09] text-accent"><GraduationCap size={18} /></div><div className="min-w-0 flex-1"><p className="text-sm font-bold text-white">Progres belajarmu</p><p className="mt-1 text-[10px] leading-5 text-muted">Penanda lesson yang kamu selesaikan. Ini catatan aktivitas pribadi, bukan nilai atau bukti asesmen Guru.</p></div><span className="text-xl font-black text-white">{publishedLessons.length ? `${percent}%` : '—'}</span></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-gradient-to-r from-accent to-[#ffae7d] transition-all" style={{ width: `${percent}%` }} /></div><p className="mt-2 text-[9px] text-[#9298a2]">{completedIds.size} dari {publishedLessons.length} lesson diterbitkan ditandai selesai</p></div></Card>
    {publishedLessons.length ? <div className="grid gap-3 md:grid-cols-2">{moduleSummary.map(({ module, total, done, percent: modulePercent }) => <Card key={module.id} className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-xs font-bold text-white">{module.title}</h3><p className="mt-1 text-[9px] text-muted">{done}/{total} lesson selesai · progres mandiri</p></div><span className="text-xs font-bold text-accent-soft">{modulePercent}%</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${modulePercent}%` }} /></div></Card>)}</div> : <Card><EmptyState icon={<ClipboardCheck size={21} />} title="Belum ada lesson terbit" description="Setelah Guru menerbitkan materi di kelas, progres akan muncul di sini." /></Card>}
    <Card className="p-4"><p className="text-[10px] leading-5 text-muted">Nilai tugas dan kuis, beserta feedback resmi Guru, tersedia pada tab Tugas dan Kuis. Penanda progres ini tidak mengubah nilai akademik.</p></Card>
  </div>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-line bg-[#101215] px-3 py-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-lg font-bold text-white">{value}</p></div>;
}
