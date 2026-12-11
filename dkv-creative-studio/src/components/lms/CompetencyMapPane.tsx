import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Award, BookOpenCheck, ClipboardCheck, LoaderCircle, Save } from 'lucide-react';
import { Card, EmptyState, FieldError } from '../Ui';
import { errorMessage, formatDate } from '../../lib/format';
import { listClassMembers } from '../../lib/members';
import type { ClassMember } from '../../lib/members';
import type { DkvAcademyCode } from '../../types/academies';
import type { CompetencyEvidenceType, CompetencyMasteryLevel, LmsWorkspaceData } from '../../types/lms';
import { ACADEMY_CATALOG } from '../../lib/academyCatalog';

interface CompetencyMapPaneProps {
  classId: string;
  studentId: string;
  canManage: boolean;
  data: Pick<LmsWorkspaceData, 'academyAssignments' | 'lessonCompetencies' | 'competencyAssessments' | 'modules' | 'lessons' | 'studentProgress' | 'classProgress' | 'teacherSubmissions' | 'quizAttempts'>;
  onSaveAssessment: (input: { academyCode: DkvAcademyCode; studentId: string; competencyCode: string; sourceType: CompetencyEvidenceType; sourceId: string; masteryLevel: CompetencyMasteryLevel; score: number; feedback: string }) => Promise<boolean>;
}

interface EvidenceCandidate {
  key: string;
  studentId: string;
  studentName: string;
  sourceType: CompetencyEvidenceType;
  sourceId: string;
  label: string;
  submittedAt: string;
}

const LEVEL_LABELS: Record<CompetencyMasteryLevel, string> = {
  1: '1 · Mulai berkembang',
  2: '2 · Berkembang',
  3: '3 · Terbukti',
  4: '4 · Mahir / transfer',
};

export function CompetencyMapPane({ classId, studentId, canManage, data, onSaveAssessment }: CompetencyMapPaneProps) {
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [rosterLoading, setRosterLoading] = useState(canManage);
  const [rosterError, setRosterError] = useState('');

  useEffect(() => {
    if (!canManage) { setRosterLoading(false); return; }
    let alive = true;
    setMembers([]); setRosterLoading(true); setRosterError('');
    void listClassMembers(classId).then((rows) => { if (alive) setMembers(rows.filter((member) => member.role === 'siswa')); })
      .catch((cause) => { if (alive) setRosterError(errorMessage(cause)); })
      .finally(() => { if (alive) setRosterLoading(false); });
    return () => { alive = false; };
  }, [classId, canManage]);

  const runs = useMemo(() => data.academyAssignments.filter((run) => {
    const module = data.modules.find((item) => item.id === run.module_id);
    return Boolean(module && (canManage || module.published));
  }), [canManage, data.academyAssignments, data.modules]);

  if (!runs.length) return <Card><EmptyState icon={<Award size={22} />} title="Peta kompetensi belum tersedia" description={canManage ? 'Tugaskan salah satu Akademi DKV di tab Akademi DKV. Setiap lesson akan dipetakan otomatis ke outcome kompetensinya.' : 'Guru belum menerbitkan paket akademi untuk kelas ini.'} /></Card>;

  return <div className="space-y-4">
    <Card className="p-4 sm:p-5"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><Award size={17} /></span><div><p className="text-sm font-bold text-white">Peta kompetensi DKV</p><p className="mt-1 max-w-3xl text-[10px] leading-5 text-muted">Progress lesson adalah penanda belajar mandiri. Status kompetensi “terbukti” hanya muncul dari bukti kuis/tugas/proyek yang sudah ditinjau Guru dan ditautkan ke outcome tertentu.</p><div className="mt-3 flex flex-wrap gap-2 text-[8px] text-[#a6acb6]"><span className="rounded-md border border-line px-2 py-1">Lesson progress · mandiri</span><span className="rounded-md border border-line px-2 py-1">Evidence review · Guru</span><span className="rounded-md border border-line px-2 py-1">Skala 1–4 + skor/rubrik</span></div></div></div>{canManage ? <div className="mt-4 grid gap-3 sm:grid-cols-3"><Stat label="Akademi pada kelas" value={String(runs.length)} /><Stat label="Siswa terdaftar" value={rosterLoading ? '…' : String(members.length)} /><Stat label="Bukti kompetensi" value={String(data.competencyAssessments.length)} /></div> : null}</Card>
    {rosterError ? <FieldError>{rosterError}</FieldError> : null}
    {rosterLoading ? <Card className="flex items-center gap-2 p-4 text-[10px] text-muted"><LoaderCircle size={13} className="animate-spin" />Memuat roster kelas…</Card> : null}
    <div className="space-y-4">{runs.map((run) => {
      const academy = ACADEMY_CATALOG.find((item) => item.code === run.academy_code);
      const module = data.modules.find((item) => item.id === run.module_id);
      if (!academy || !module) return null;
      const academyLessons = data.lessons.filter((lesson) => lesson.module_id === module.id && (canManage || lesson.published));
      const evidence = makeEvidenceCandidates(run.quiz_id, run.task_assignment_id, run.project_assignment_id, data);
      return <AcademyMap key={run.id} academyCode={run.academy_code} title={academy.title} moduleTitle={module.title} modulePublished={module.published} studentId={studentId} canManage={canManage} competencies={academy.competencies} lessons={academyLessons} lessonCompetencies={data.lessonCompetencies} studentProgress={data.studentProgress} classProgress={data.classProgress} assessments={data.competencyAssessments.filter((item) => item.academy_code === run.academy_code)} members={members} evidence={evidence} onSaveAssessment={onSaveAssessment} />;
    })}</div>
  </div>;
}

function AcademyMap({ academyCode, title, moduleTitle, modulePublished, studentId, canManage, competencies, lessons, lessonCompetencies, studentProgress, classProgress, assessments, members, evidence, onSaveAssessment }: {
  academyCode: DkvAcademyCode; title: string; moduleTitle: string; modulePublished: boolean; studentId: string; canManage: boolean;
  competencies: Array<{ code: string; title: string; statement: string; domain: string }>;
  lessons: LmsWorkspaceData['lessons']; lessonCompetencies: LmsWorkspaceData['lessonCompetencies']; studentProgress: LmsWorkspaceData['studentProgress']; classProgress: LmsWorkspaceData['classProgress'];
  assessments: LmsWorkspaceData['competencyAssessments']; members: ClassMember[]; evidence: EvidenceCandidate[]; onSaveAssessment: CompetencyMapPaneProps['onSaveAssessment'];
}) {
  const ownProgressIds = new Set(studentProgress.filter((item) => item.status === 'completed').map((item) => item.lesson_id));
  const latestByStudentAndCompetency = new Map<string, typeof assessments[number]>();
  [...assessments].sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at)).forEach((assessment) => {
    const key = `${assessment.student_id}:${assessment.competency_code}`;
    if (!latestByStudentAndCompetency.has(key)) latestByStudentAndCompetency.set(key, assessment);
  });

  return <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-white/[.025] to-transparent px-4 py-4 sm:px-5"><div><p className="text-xs font-bold text-white">{title}</p><p className="mt-1 text-[9px] text-muted">{moduleTitle} · {competencies.length} outcome · {modulePublished ? 'terbit' : 'draft guru'}</p></div><span className="rounded-md border border-line px-2 py-1 font-mono text-[8px] text-accent-soft">{academyCode}</span></div>
    <div className="divide-y divide-line">{competencies.map((competency) => {
      const mappedLessonIds = lessonCompetencies.filter((link) => link.competency_code === competency.code && lessons.some((lesson) => lesson.id === link.lesson_id)).map((link) => link.lesson_id);
      const ownMappedDone = mappedLessonIds.filter((lessonId) => ownProgressIds.has(lessonId)).length;
      const ownAssessment = latestByStudentAndCompetency.get(`${studentId}:${competency.code}`);
      const assessmentRows = canManage ? members.map((member) => ({
        member,
        assessment: latestByStudentAndCompetency.get(`${member.user_id}:${competency.code}`) ?? null,
        completed: mappedLessonIds.filter((lessonId) => classProgress.some((row) => row.progress.student_id === member.user_id && row.progress.lesson_id === lessonId && row.progress.status === 'completed')).length,
      })) : [];
      return <section key={competency.code} className="p-4 sm:p-5"><div className="flex flex-wrap items-start gap-2"><span className="rounded-md bg-accent/[.09] px-2 py-1 font-mono text-[8px] font-bold text-accent-soft">{competency.code}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-[10px] font-bold text-white">{competency.title}</h3><span className="text-[8px] text-muted">{competency.domain}</span></div><p className="mt-1 text-[9px] leading-4 text-muted">{competency.statement}</p></div></div>
        {canManage ? <>
          <div className="mt-3 rounded-lg border border-line bg-[#101215] px-3 py-2 text-[9px] text-muted">Terpetakan ke <b className="text-white">{mappedLessonIds.length}</b> lesson · bukti siap ditinjau <b className="text-white">{evidence.length}</b> · kompetensi dinilai <b className="text-white">{assessmentRows.filter((row) => row.assessment).length}/{members.length}</b> siswa</div>
          {members.length ? <div className="mt-3 grid gap-2 md:grid-cols-2">{assessmentRows.map(({ member, assessment, completed }) => <div key={member.user_id} className="flex items-center gap-2 rounded-lg border border-line bg-black/[.06] px-3 py-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-[#101215] text-[9px] font-bold text-[#c5c9d0]">{member.full_name.slice(0,1).toUpperCase() || 'S'}</span><div className="min-w-0 flex-1"><p className="truncate text-[9px] font-semibold text-white">{member.full_name}</p><p className="text-[8px] text-muted">Belajar {completed}/{mappedLessonIds.length} · {assessment ? `${LEVEL_LABELS[assessment.mastery_level as CompetencyMasteryLevel]} · ${assessment.score}/100` : 'Belum ada review'}</p></div>{assessment ? <span className="text-[8px] text-[#767d87]">{formatDate(assessment.reviewed_at)}</span> : null}</div>)}</div> : <p className="mt-3 text-[9px] text-muted">Belum ada siswa di roster kelas.</p>}
          <EvidenceAssessmentForm academyCode={academyCode} competencyCode={competency.code} evidence={evidence} existing={assessments.filter((item) => item.competency_code === competency.code)} onSave={onSaveAssessment} />
        </> : <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1.2fr]">
          <div className="rounded-xl border border-line bg-[#101215] p-3"><div className="flex items-center gap-2 text-[9px] font-bold text-white"><BookOpenCheck size={12} className="text-accent" />Progress lesson</div><p className="mt-2 text-lg font-bold text-white">{ownMappedDone}<span className="text-xs font-medium text-muted"> / {mappedLessonIds.length}</span></p><p className="mt-1 text-[8px] leading-4 text-muted">Lesson terkait yang ditandai selesai sendiri; ini bukan bukti kompetensi.</p>{mappedLessonIds.length ? <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(ownMappedDone / mappedLessonIds.length * 100)}%` }} /></div> : <p className="mt-2 text-[8px] text-amber-200">Mapping lesson belum tersedia untuk kelas ini.</p>}</div>
          <div className="rounded-xl border border-line bg-[#101215] p-3"><div className="flex items-center gap-2 text-[9px] font-bold text-white"><Award size={12} className="text-mint" />Review kompetensi Guru</div>{ownAssessment ? <><div className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded-md bg-mint/[.08] px-2 py-1 text-[8px] font-bold text-[#a8e0ce]">{LEVEL_LABELS[ownAssessment.mastery_level as CompetencyMasteryLevel]}</span><span className="text-[9px] font-bold text-white">{ownAssessment.score}/100</span><span className="text-[8px] text-muted">· {formatDate(ownAssessment.reviewed_at)}</span></div>{ownAssessment.feedback ? <p className="mt-2 whitespace-pre-wrap text-[9px] leading-4 text-[#b9bec7]">{ownAssessment.feedback}</p> : null}<p className="mt-2 text-[8px] text-muted">Sumber: {sourceLabel(ownAssessment.source_type)}</p></> : <p className="mt-2 text-[9px] leading-4 text-muted">Belum ada bukti yang ditinjau Guru untuk outcome ini. Kirim tugas/kerjakan kuis yang relevan.</p>}</div>
        </div>}
      </section>;
    })}</div>
  </Card>;
}

function EvidenceAssessmentForm({ academyCode, competencyCode, evidence, existing, onSave }: { academyCode: DkvAcademyCode; competencyCode: string; evidence: EvidenceCandidate[]; existing: LmsWorkspaceData['competencyAssessments']; onSave: CompetencyMapPaneProps['onSaveAssessment'] }) {
  const [selectedKey, setSelectedKey] = useState('');
  const [level, setLevel] = useState<CompetencyMasteryLevel>(2);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const selected = evidence.find((item) => item.key === selectedKey);
  const prior = selected ? existing.find((item) => item.student_id === selected.studentId && item.source_type === selected.sourceType && item.source_id === selected.sourceId) : undefined;

  useEffect(() => {
    if (!selected) { setScore(''); setFeedback(''); setLevel(2); return; }
    setScore(prior ? String(prior.score) : '');
    setFeedback(prior?.feedback ?? '');
    setLevel((prior?.mastery_level as CompetencyMasteryLevel | undefined) ?? 2);
  }, [selectedKey, prior?.id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const parsed = Number(score);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return;
    setSaving(true);
    try {
      const saved = await onSave({ academyCode, studentId: selected.studentId, competencyCode, sourceType: selected.sourceType, sourceId: selected.sourceId, masteryLevel: level, score: parsed, feedback });
      if (saved) setSelectedKey('');
    } finally { setSaving(false); }
  }

  return <form onSubmit={submit} className="mt-3 rounded-xl border border-accent/15 bg-accent/[.025] p-3"><div className="flex items-center gap-2 text-[9px] font-bold text-white"><ClipboardCheck size={12} className="text-accent" />Catat evidence-based review</div>{evidence.length ? <><div className="mt-2"><label className="label text-[8px]" htmlFor={`evidence-${competencyCode}`}>Evidence sudah dinilai pada LMS</label><select id={`evidence-${competencyCode}`} className="field py-2 text-[9px]" value={selectedKey} onChange={(event) => setSelectedKey(event.target.value)}><option value="">Pilih siswa dan bukti…</option>{evidence.map((item) => <option key={item.key} value={item.key}>{item.studentName} · {item.label} · {formatDate(item.submittedAt)}</option>)}</select></div>{selected ? <><div className="mt-2 grid gap-2 sm:grid-cols-2"><div><label className="label text-[8px]" htmlFor={`level-${competencyCode}`}>Level kompetensi</label><select id={`level-${competencyCode}`} className="field py-2 text-[9px]" value={level} onChange={(event) => setLevel(Number(event.target.value) as CompetencyMasteryLevel)}>{Object.entries(LEVEL_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div><div><label className="label text-[8px]" htmlFor={`score-${competencyCode}`}>Skor bukti (0–100)</label><input id={`score-${competencyCode}`} className="field py-2 text-[9px]" type="number" min={0} max={100} step="0.01" value={score} onChange={(event) => setScore(event.target.value)} required /></div></div><div className="mt-2"><label className="label text-[8px]" htmlFor={`feedback-${competencyCode}`}>Catatan Guru</label><textarea id={`feedback-${competencyCode}`} className="field min-h-16 resize-y text-[9px]" maxLength={3000} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Tuliskan bukti yang terlihat dan langkah berikutnya." /></div><div className="mt-2 flex items-center justify-between gap-2"><span className="text-[8px] text-muted">{prior ? 'Menyimpan perubahan akan memperbarui review sumber ini.' : 'Review dapat ditautkan ke sumber yang sama untuk revisi.'}</span><button type="submit" disabled={saving || score===''} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-[8px] font-bold text-white transition hover:bg-accent/80 disabled:cursor-not-allowed disabled:opacity-50"><Save size={11} />{saving ? 'Menyimpan…' : prior ? 'Perbarui review' : 'Simpan review'}</button></div></> : <p className="mt-2 text-[8px] leading-4 text-muted">Pilih bukti untuk siswa. Evidence hanya tersedia setelah Guru meninjau kuis atau submission terkait.</p>}</> : <p className="mt-2 text-[8px] leading-4 text-muted">Belum ada kuis/tugas/proyek yang ditinjau. Tinjau lebih dulu pada tab Kuis atau Tugas; status lesson mandiri tidak dapat dijadikan bukti kompetensi.</p>}</form>;
}

function makeEvidenceCandidates(quizId: string, taskId: string, projectId: string, data: CompetencyMapPaneProps['data']): EvidenceCandidate[] {
  const candidates: EvidenceCandidate[] = [];
  for (const row of data.quizAttempts) {
    if (row.attempt.quiz_id !== quizId || row.attempt.status !== 'reviewed') continue;
    candidates.push({ key: `quiz:${row.attempt.student_id}:${quizId}`, studentId: row.attempt.student_id, studentName: row.studentName, sourceType: 'quiz', sourceId: quizId, label: `Kuis · ${row.quizTitle} (${row.attempt.score ?? '—'}/100)`, submittedAt: row.attempt.submitted_at });
  }
  for (const row of data.teacherSubmissions) {
    if (row.submission.status !== 'reviewed') continue;
    const assignmentId = row.submission.assignment_id;
    const sourceType: CompetencyEvidenceType | null = assignmentId === taskId ? 'task' : assignmentId === projectId ? 'project' : null;
    if (!sourceType) continue;
    candidates.push({ key: `${sourceType}:${row.submission.student_id}:${assignmentId}`, studentId: row.submission.student_id, studentName: row.studentName, sourceType, sourceId: assignmentId, label: `${sourceType === 'task' ? 'Tugas' : 'Proyek'} · ${row.assignmentTitle} (${row.submission.score ?? '—'}/${row.maxScore})`, submittedAt: row.submission.submitted_at });
  }
  return candidates.sort((a,b) => b.submittedAt.localeCompare(a.submittedAt));
}

function sourceLabel(source: CompetencyEvidenceType) { return source === 'quiz' ? 'Kuis' : source === 'task' ? 'Tugas' : 'Proyek'; }
function Stat({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-line bg-[#101215] px-3 py-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-lg font-bold text-white">{value}</p></div>; }
