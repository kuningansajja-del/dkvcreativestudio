import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Bot, BriefcaseBusiness, Check, CircleHelp, Clock3, MessageSquareText, Plus, RefreshCw, Send, Trash2, Trophy } from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '../Ui';
import { useToast } from '../ToastProvider';
import { errorMessage, formatDate } from '../../lib/format';
import { askAITutor, deleteTutorSession, listCareerAttempts, listFreelanceRuns, listTutorProjects, listTutorSessions, listTutorTurns, saveCareerAttempt, saveFreelanceRun, type CareerAttempt, type FreelanceRun, type TutorProject, type TutorSession, type TutorTurn } from '../../lib/phase7';
import type { Profile } from '../../types/database';

const idr = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);

export function AiTutorTool({ profile, classId }: { profile: Profile; classId: string }) {
  const [sessions, setSessions] = useState<TutorSession[]>([]);
  const [projects, setProjects] = useState<TutorProject[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [projectId, setProjectId] = useState('');
  const [includeProjectContext, setIncludeProjectContext] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { notify } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [nextSessions, nextProjects] = await Promise.all([listTutorSessions(classId), listTutorProjects(classId)]);
      setSessions(nextSessions); setProjects(nextProjects);
      setSessionId((current) => current && nextSessions.some((item) => item.id === current) ? current : '');
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }, [classId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    setSessionId(''); setTurns([]); setProjectId(''); setIncludeProjectContext(false); setQuestion(''); setError('');
  }, [classId]);
  useEffect(() => {
    if (!sessionId) { setTurns([]); return; }
    let alive = true;
    void listTutorTurns(sessionId).then((rows) => alive && setTurns(rows)).catch((cause) => alive && setError(errorMessage(cause)));
    return () => { alive = false; };
  }, [sessionId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;
    setSending(true); setError('');
    try {
      const result = await askAITutor({ question: text, classId, projectId: projectId || null, includeProjectContext, sessionId: sessionId || null });
      setQuestion(''); setSessionId(result.sessionId);
      const [nextTurns, nextSessions] = await Promise.all([listTutorTurns(result.sessionId), listTutorSessions(classId)]);
      setTurns(nextTurns); setSessions(nextSessions);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setSending(false); }
  }
  async function removeSession() {
    if (!sessionId || !window.confirm('Hapus percakapan AI Tutor ini dari riwayat akun Anda?')) return;
    try { await deleteTutorSession(sessionId); setSessionId(''); setTurns([]); await load(); notify('Riwayat percakapan dihapus.'); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
  }

  return <div className="space-y-4">
    <Card className="overflow-hidden"><div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[.06] text-violet-200"><Bot size={19} /></span><div><p className="text-sm font-bold text-white">AI Tutor · coach proses kreatif</p><p className="mt-1 text-[10px] text-muted">Socratic hints untuk fotografi, film, produksi, hak cipta, dan alur proyek.</p></div></div><div className="flex gap-2"><Button variant="secondary" onClick={() => { setSessionId(''); setTurns([]); setError(''); }} icon={<Plus size={14} />}>Percakapan baru</Button><Button variant="quiet" onClick={() => void load()} disabled={loading} icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}>Muat</Button></div></div>
      <div className="grid min-h-[410px] md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-b border-line bg-[#101215] p-3 md:border-b-0 md:border-r"><p className="px-2 py-1 text-[9px] font-bold uppercase tracking-[.15em] text-[#777e88]">Riwayat pribadi</p>{loading ? <div className="mt-3 space-y-2"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : sessions.length ? <div className="mt-2 max-h-[190px] space-y-1 overflow-y-auto md:max-h-[360px]">{sessions.map((item) => <button key={item.id} type="button" onClick={() => { setSessionId(item.id); setProjectId(item.project_id ?? ''); setIncludeProjectContext(false); }} className={`w-full rounded-lg px-2.5 py-2 text-left ${sessionId === item.id ? 'bg-accent/[.10] text-white' : 'text-[#a4aab3] hover:bg-white/[.04]'}`}><span className="block truncate text-[10px] font-semibold">{item.title}</span><span className="mt-1 block text-[8px] text-[#707781]">{formatDate(item.updated_at)}</span></button>)}</div> : <p className="px-2 py-4 text-[10px] leading-5 text-muted">Belum ada percakapan tersimpan.</p>}</aside>
        <div className="flex min-w-0 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 md:max-h-[400px]" aria-live="polite">{turns.length ? turns.map((turn) => <div key={turn.id} className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[92%] rounded-2xl px-3.5 py-3 text-[11px] leading-6 ${turn.role === 'user' ? 'bg-accent/[.12] text-white' : 'border border-line bg-[#111316] text-[#d3d6dc]'}`}><p className="mb-1 text-[8px] font-bold uppercase tracking-[.14em] text-[#9096a0]">{turn.role === 'user' ? profile.full_name : 'AI Tutor'}</p><p className="whitespace-pre-wrap">{turn.content}</p></div></div>) : <EmptyState icon={<MessageSquareText size={20} />} title="Mulai dari pertanyaan proyek" description="Contoh: Bagaimana menguji arah cahaya untuk foto produk tanpa membeli alat tambahan?" />}{sending ? <div className="flex items-center gap-2 text-[10px] text-muted"><span className="h-2 w-2 animate-pulse rounded-full bg-violet-300" />Tutor sedang menyusun petunjuk…</div> : null}</div>
          <form onSubmit={send} className="border-t border-line bg-[#101215] p-3 sm:p-4"><div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"><label className="flex min-w-0 flex-col gap-1 text-[9px] font-semibold text-muted">Konteks proyek (opsional)<select className="field py-2 text-[10px]" value={projectId} onChange={(event) => { const next = event.target.value; if (next !== projectId) { setSessionId(''); setTurns([]); setIncludeProjectContext(false); } setProjectId(next); }}><option value="">Tidak mengaitkan proyek</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title} · {project.status}</option>)}</select></label>{projectId ? <label className="flex items-center gap-2 self-end rounded-lg border border-line px-3 py-2 text-[9px] text-[#c0c5cd]"><input type="checkbox" checked={includeProjectContext} onChange={(event) => setIncludeProjectContext(event.target.checked)} />Kirim brief proyek ke AI</label> : null}</div><div className="flex items-end gap-2"><textarea className="field min-h-[62px] flex-1 resize-y text-[11px] leading-5" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Tulis pertanyaan belajar… Hindari data pribadi." maxLength={2500} required /><Button type="submit" variant="primary" className="h-10 shrink-0 px-3" disabled={sending || !question.trim()} icon={<Send size={14} />}>{sending ? 'Memikirkan…' : 'Kirim'}</Button></div>{error ? <p role="alert" className="mt-2 text-[10px] leading-5 text-red-200">{error}</p> : null}<div className="mt-3 flex flex-col justify-between gap-2 text-[9px] leading-4 text-[#737a84] sm:flex-row"><p>Jawaban AI dapat keliru dan bukan penilaian Guru. Maks. 40 pertanyaan/hari per akun.</p>{sessionId ? <button type="button" onClick={() => void removeSession()} className="inline-flex items-center gap-1 text-[#858b95] hover:text-red-200"><Trash2 size={11} />Hapus percakapan</button> : null}</div></form>
        </div>
      </div>
    </Card>
    <div className="rounded-xl border border-amber-300/15 bg-amber-300/[.04] p-3 text-[9px] leading-5 text-amber-100/80"><strong>Privasi AI:</strong> pertanyaan disimpan sebagai riwayat pribadi akun. Pertanyaan dan—hanya jika Anda mencentang opsi di atas—judul/brief proyek akan dikirim ke penyedia AI yang dikonfigurasi sekolah. Jangan masukkan data pribadi, rahasia klien, atau konten yang belum berizin.</div>
  </div>;
}

type CareerOption = { id: string; label: string; score: number; feedback: string };
type CareerScenario = { code: string; title: string; prompt: string; options: CareerOption[] };
type CareerTrack = { id: string; label: string; icon: string; summary: string; scenarios: CareerScenario[] };
const careerTracks: CareerTrack[] = [
  { id: 'photographer', label: 'Photographer / Visual Storyteller', icon: '📷', summary: 'Brief, akses subjek, pengambilan gambar, dan serah-terima karya.', scenarios: [
    { code: 'photo-rights', title: 'Permintaan penggunaan ulang', prompt: 'Klien ingin memakai foto siswa untuk iklan berbayar, sedangkan izin awal hanya untuk presentasi kelas. Apa langkah profesional?', options: [{ id: 'extend-consent', label: 'Jelaskan batas izin, minta persetujuan tertulis baru, dan tawarkan opsi tanpa menampilkan wajah.', score: 100, feedback: 'Tepat: izin harus sesuai tujuan, media, jangka waktu, dan subjek yang terlibat.' }, { id: 'publish-now', label: 'Kirim file saja karena klien sudah membayar simulasi proyek.', score: 10, feedback: 'Pembayaran tidak otomatis memperluas hak penggunaan atau consent.' }, { id: 'ignore-request', label: 'Diamkan pesan sampai kampanye berjalan.', score: 35, feedback: 'Respons profesional menjelaskan batas penggunaan sebelum karya dipakai.' }] },
    { code: 'photo-schedule', title: 'Cuaca mengubah jadwal', prompt: 'Pemotretan outdoor terancam hujan. Klien perlu hasil konsisten dan kru memiliki jadwal terbatas. Apa keputusan terbaik?', options: [{ id: 'backup-plan', label: 'Konfirmasi prioritas brief, tawarkan waktu cadangan/lokasi indoor, lalu minta persetujuan perubahan jadwal.', score: 100, feedback: 'Bagus: pilihan disepakati sebelum biaya dan jadwal berubah.' }, { id: 'rush-anyway', label: 'Tetap memotret tanpa memberi tahu siapa pun.', score: 20, feedback: 'Risiko kualitas dan keselamatan perlu dibicarakan sejak awal.' }, { id: 'cancel-only', label: 'Batalkan seluruh proyek tanpa alternatif.', score: 45, feedback: 'Komunikasikan risiko, tetapi tawarkan opsi yang realistis dan terukur.' }] },
  ]},
  { id: 'film-producer', label: 'Film Crew / Producer', icon: '🎬', summary: 'Koordinasi kru, perizinan, kontinuitas, jadwal, dan keputusan produksi.', scenarios: [
    { code: 'film-location', title: 'Lokasi belum berizin', prompt: 'Lokasi menarik untuk film pendek, tetapi izin belum jelas dan jadwal syuting besok. Bagaimana mengelola risiko?', options: [{ id: 'confirm-permission', label: 'Tunda penggunaan lokasi sampai izin terkonfirmasi; siapkan lokasi cadangan dan informasikan kru.', score: 100, feedback: 'Tepat: akses dan keselamatan menjadi prasyarat sebelum set-up.' }, { id: 'film-discreetly', label: 'Datang lebih pagi agar tidak terlihat pengelola lokasi.', score: 0, feedback: 'Hindari mengakali izin; itu berisiko bagi kru, karya, dan sekolah.' }, { id: 'ask-after', label: 'Rekam dahulu lalu meminta izin setelah film selesai.', score: 15, feedback: 'Persetujuan perlu diperoleh sebelum perekaman/penggunaan.' }] },
    { code: 'film-handoff', title: 'Keterlambatan file kamera', prompt: 'Editor belum menerima footage dari operator kamera. Tahap rough cut akan dimulai sore ini. Apa tindakan produser?', options: [{ id: 'handoff-check', label: 'Periksa media, checksum/backup, status transfer, dan sepakati waktu handoff baru tanpa menghapus sumber asli.', score: 100, feedback: 'Alur handoff dan backup yang jelas mencegah kehilangan materi.' }, { id: 'delete-cards', label: 'Format kartu agar ruang kerja kru lain tersedia.', score: 0, feedback: 'Jangan menghapus media sebelum salinan diverifikasi.' }, { id: 'blame-editor', label: 'Menyalahkan editor di grup tanpa mengecek kendala.', score: 20, feedback: 'Koordinasi dimulai dengan status yang dapat diverifikasi dan langkah berikutnya.' }] },
  ]},
  { id: 'post-production', label: 'Editor / Post-production', icon: '🖥️', summary: 'Versi, umpan balik, hak materi, warna, suara, dan final delivery.', scenarios: [
    { code: 'edit-feedback', title: 'Feedback saling bertentangan', prompt: 'Dua reviewer meminta perubahan edit yang berlawanan. Bagaimana menjaga scope dan keputusan tetap terarah?', options: [{ id: 'resolve-priority', label: 'Rangkum perbedaan, kaitkan pada tujuan brief, lalu minta satu keputusan dari approver yang ditunjuk.', score: 100, feedback: 'Bagus: satu decision-maker dan versi perubahan yang terdokumentasi.' }, { id: 'apply-both', label: 'Terapkan semua feedback sekaligus tanpa mengecek kontradiksi.', score: 30, feedback: 'Perubahan bertentangan dapat merusak tujuan dan menambah revisi.' }, { id: 'pick-favorite', label: 'Pilih feedback reviewer yang paling disukai.', score: 15, feedback: 'Gunakan brief, hierarki approval, dan alasan yang dapat dilacak.' }] },
    { code: 'edit-music', title: 'Musik referensi tidak berlisensi', prompt: 'Klien mengirim lagu populer sebagai referensi dan meminta audio yang sama untuk video publik. Apa alternatifnya?', options: [{ id: 'licensed-option', label: 'Jelaskan risiko hak cipta dan usulkan musik berlisensi/berizin atau komposisi orisinal.', score: 100, feedback: 'Tepat: referensi estetika tidak berarti izin untuk memakai rekamannya.' }, { id: 'use-short', label: 'Gunakan potongan singkat agar pasti aman.', score: 5, feedback: 'Durasi singkat tidak otomatis membuat penggunaan bebas izin.' }, { id: 'remove-audio', label: 'Hapus semua audio tanpa mengabari klien.', score: 40, feedback: 'Tawarkan solusi yang memenuhi brief dan sepakati sebelum final.' }] },
  ]},
  { id: 'creative-business', label: 'Creative Entrepreneur', icon: '💼', summary: 'Komunikasi, revisi, nilai kerja, dan relasi profesional.', scenarios: [
    { code: 'scope-creep', title: 'Tambahan di luar kesepakatan', prompt: 'Klien meminta 20 variasi tambahan setelah quotation disetujui. Bagaimana Anda merespons?', options: [{ id: 'scope-change', label: 'Catat tambahan, estimasi dampak waktu/biaya, lalu ajukan change order untuk disetujui.', score: 100, feedback: 'Perubahan scope terdokumentasi menjaga hubungan dan batas kerja.' }, { id: 'free-everything', label: 'Kerjakan semua tambahan gratis agar klien senang.', score: 20, feedback: 'Sikap membantu baik, tetapi scope dan kapasitas perlu dikomunikasikan.' }, { id: 'refuse-angrily', label: 'Menolak dengan marah dan mengakhiri komunikasi.', score: 10, feedback: 'Sampaikan batas secara jelas, profesional, dan berikan opsi.' }] },
    { code: 'business-payment', title: 'Keterlambatan pembayaran', prompt: 'Simulasi invoice melewati tanggal jatuh tempo. Langkah komunikasi profesional apa yang Anda ambil?', options: [{ id: 'polite-followup', label: 'Periksa kesepakatan, kirim pengingat sopan dengan nomor dokumen dan langkah konfirmasi.', score: 100, feedback: 'Baik: rujuk dokumentasi dan ikuti alur eskalasi yang disepakati.' }, { id: 'public-post', label: 'Unggah identitas klien ke media sosial.', score: 0, feedback: 'Jangan mengekspos data pribadi/komersial. Gunakan jalur internal.' }, { id: 'ignore-terms', label: 'Tambahkan denda baru tanpa persetujuan sebelumnya.', score: 10, feedback: 'Ketentuan baru tidak boleh diberlakukan sepihak.' }] },
  ]},
];

export function CareerSimulatorTool({ classId }: { profile: Profile; classId: string }) {
  const [trackId, setTrackId] = useState(careerTracks[0].id);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [reflection, setReflection] = useState('');
  const [attempts, setAttempts] = useState<CareerAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [chosen, setChosen] = useState<CareerOption | null>(null);
  const { notify } = useToast();
  const track = careerTracks.find((item) => item.id === trackId) ?? careerTracks[0];
  const scenario = track.scenarios[scenarioIndex % track.scenarios.length];

  const load = useCallback(async () => { setLoading(true); try { setAttempts(await listCareerAttempts(classId)); } catch (cause) { notify(errorMessage(cause), 'error'); } finally { setLoading(false); } }, [classId, notify]);
  useEffect(() => { void load(); }, [load]);
  function selectTrack(id: string) { setTrackId(id); setScenarioIndex(0); setChosen(null); setReflection(''); }
  async function choose(option: CareerOption) {
    if (chosen || saving) return;
    setChosen(option); setSaving(true);
    try {
      await saveCareerAttempt({ classId, careerTrack: track.id, scenarioCode: scenario.code, selectedOption: option.id, score: option.score, reflection });
      await load(); notify('Keputusan simulator tersimpan sebagai refleksi belajar.');
    } catch (cause) { setChosen(null); notify(errorMessage(cause), 'error'); }
    finally { setSaving(false); }
  }

  return <div className="space-y-4"><Card className="overflow-hidden"><div className="border-b border-line px-5 py-4"><p className="text-sm font-bold text-white">Creative Career Simulator</p><p className="mt-1 text-[10px] leading-5 text-muted">Latihan keputusan profesional berbasis skenario. Hasil bersifat formatif, tidak menentukan nilai atau kelayakan kerja.</p></div><div className="grid gap-4 p-4 lg:grid-cols-[280px_minmax(0,1fr)]"><div className="space-y-2">{careerTracks.map((item) => <button key={item.id} onClick={() => selectTrack(item.id)} className={`w-full rounded-xl border px-3 py-3 text-left ${trackId === item.id ? 'border-accent/25 bg-accent/[.06]' : 'border-line bg-[#101215] hover:border-[#454a52]'}`}><div className="flex gap-2.5"><span className="text-lg">{item.icon}</span><span><span className="block text-[10px] font-bold text-white">{item.label}</span><span className="mt-1 block text-[9px] leading-4 text-muted">{item.summary}</span></span></div></button>)}</div><div className="rounded-2xl border border-line bg-[#101215] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full border border-violet-300/15 bg-violet-300/[.05] px-2.5 py-1 text-[9px] font-bold text-violet-100">{track.label}</span><span className="inline-flex items-center gap-1.5 text-[9px] text-muted"><Clock3 size={12} />Skenario {scenarioIndex % track.scenarios.length + 1} / {track.scenarios.length}</span></div><h3 className="mt-4 text-base font-bold text-white">{scenario.title}</h3><p className="mt-2 text-[11px] leading-6 text-[#c0c5cd]">{scenario.prompt}</p><div className="mt-4 space-y-2">{scenario.options.map((option) => <button key={option.id} type="button" onClick={() => void choose(option)} disabled={Boolean(chosen) || saving} className={`w-full rounded-xl border p-3 text-left text-[10px] leading-5 transition ${chosen?.id === option.id ? 'border-mint/30 bg-mint/[.07] text-white' : chosen ? 'border-line bg-[#15171a] text-[#777e88]' : 'border-line bg-[#15171a] text-[#d1d4da] hover:border-accent/30 hover:bg-accent/[.04]'}`}><span className="flex items-start gap-2"><span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/15">{chosen?.id === option.id ? <Check size={11} /> : null}</span>{option.label}</span></button>)}</div>{chosen ? <div className="mt-3 rounded-xl border border-mint/15 bg-mint/[.04] p-3"><p className="text-[10px] font-bold text-mint">Pilihan tersimpan · {chosen.score}/100 · refleksi formatif</p><p className="mt-1 text-[10px] leading-5 text-[#c8d5d0]">{chosen.feedback}</p><button type="button" className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-white" onClick={() => { setScenarioIndex((value) => value + 1); setChosen(null); setReflection(''); }}>Skenario berikutnya <ArrowRight size={12} /></button></div> : <div className="mt-4"><label className="label" htmlFor="career-reflection">Catatan refleksi opsional</label><textarea id="career-reflection" className="field min-h-[65px] text-[10px]" value={reflection} onChange={(event) => setReflection(event.target.value)} maxLength={1200} placeholder="Apa risiko atau pertimbangan yang Anda perhatikan?" /></div>}</div></div></Card>
    <Card><div className="border-b border-line px-4 py-3"><p className="text-xs font-bold text-white">Riwayat latihan Anda</p><p className="mt-1 text-[9px] text-muted">Hanya pemilik akun dapat membaca jawaban dan refleksinya.</p></div>{loading ? <div className="space-y-2 p-4"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : attempts.length ? <div className="divide-y divide-line">{attempts.slice(0,8).map((attempt) => <div key={attempt.id} className="flex items-center gap-3 px-4 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-300/[.07] text-violet-100"><Trophy size={14} /></span><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-bold text-white">{careerTracks.find((item) => item.id === attempt.career_track)?.label ?? attempt.career_track} · {attempt.scenario_code.replaceAll('-', ' ')}</p><p className="mt-1 text-[9px] text-muted">Pilihan: {attempt.selected_option.replaceAll('-', ' ')} · {formatDate(attempt.created_at)}</p></div><span className="text-[10px] font-bold text-mint">{Math.round(attempt.score)}/100</span></div>)}</div> : <EmptyState icon={<CircleHelp size={20} />} title="Belum ada percobaan" description="Pilih skenario untuk melatih keputusan profesional." />}</Card>
  </div>;
}

export function FreelanceSimulatorTool({ classId }: { profile: Profile; classId: string }) {
  const [serviceCode, setServiceCode] = useState('product-photography');
  const [hours, setHours] = useState('12');
  const [quote, setQuote] = useState('1800000');
  const [cost, setCost] = useState('350000');
  const [decision, setDecision] = useState<FreelanceRun['scope_decision']>('change-order');
  const [reflection, setReflection] = useState('');
  const [runs, setRuns] = useState<FreelanceRun[]>([]);
  const [latest, setLatest] = useState<FreelanceRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();
  const target = Math.max(0, Number(hours || 0) * 50000 + Number(cost || 0) * 1.25);
  const load = useCallback(async () => { setLoading(true); try { setRuns(await listFreelanceRuns(classId)); } catch (cause) { notify(errorMessage(cause), 'error'); } finally { setLoading(false); } }, [classId, notify]);
  useEffect(() => { void load(); }, [load]);
  async function runSimulation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true);
    try {
      await saveFreelanceRun({ classId, serviceCode, estimatedHours: Number(hours), quoteAmount: Number(quote), directCost: Number(cost), scopeDecision: decision, reflection });
      const next = await listFreelanceRuns(classId); setRuns(next); setLatest(next[0] ?? null); notify('Simulasi bisnis disimpan. Angka ini hanya latihan, bukan penawaran nyata.');
    } catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSaving(false); }
  }
  const latestResult = latest ?? runs[0];

  return <div className="grid gap-4 xl:grid-cols-[1fr_.8fr]"><Card className="overflow-hidden"><div className="border-b border-line px-5 py-4"><p className="text-sm font-bold text-white">Freelance Business Simulator</p><p className="mt-1 text-[10px] leading-5 text-muted">Latihan menghitung tenaga, biaya, scope, dan komunikasi revisi. Semua nominal hanya angka simulasi.</p></div><form onSubmit={runSimulation} className="space-y-4 p-4 sm:p-5"><div><label className="label" htmlFor="freelance-service">Jenis jasa latihan</label><select id="freelance-service" className="field" value={serviceCode} onChange={(event) => setServiceCode(event.target.value)}><option value="product-photography">Fotografi produk</option><option value="short-video">Video pendek</option><option value="visual-identity">Identitas visual</option><option value="event-coverage">Liputan acara</option><option value="live-stream">Live streaming</option></select></div><div className="grid gap-3 sm:grid-cols-3"><div><label className="label" htmlFor="hours">Estimasi jam kerja</label><input id="hours" className="field" type="number" min="1" max="500" value={hours} onChange={(event) => setHours(event.target.value)} required /></div><div><label className="label" htmlFor="direct-cost">Biaya langsung (Rp simulasi)</label><input id="direct-cost" className="field" type="number" min="0" max="500000000" step="10000" value={cost} onChange={(event) => setCost(event.target.value)} required /></div><div><label className="label" htmlFor="quote-amount">Nilai quotation simulasi</label><input id="quote-amount" className="field" type="number" min="1" max="1000000000" step="10000" value={quote} onChange={(event) => setQuote(event.target.value)} required /></div></div><div className="rounded-xl border border-line bg-[#101215] p-3"><div className="flex items-center justify-between text-[10px]"><span className="text-muted">Target latihan transparan</span><strong className="text-white">{idr(target)}</strong></div><p className="mt-1 text-[9px] leading-4 text-[#727984]">Rumus pelatihan: jam × Rp50.000 + biaya langsung × 1,25. Bukan standar harga pasar atau nasihat finansial.</p></div><div><label className="label" htmlFor="scope-decision">Klien meminta tambahan di luar scope. Respons Anda?</label><select id="scope-decision" className="field" value={decision} onChange={(event) => setDecision(event.target.value as FreelanceRun['scope_decision'])}><option value="change-order">Buat change order dengan dampak waktu/biaya</option><option value="decline">Tolak dengan sopan dan jelaskan batas scope</option><option value="absorb">Serap tambahan ke pekerjaan tanpa perubahan</option></select></div><div><label className="label" htmlFor="freelance-reflection">Refleksi strategi</label><textarea id="freelance-reflection" className="field min-h-[80px]" value={reflection} onChange={(event) => setReflection(event.target.value)} maxLength={1200} placeholder="Mengapa strategi ini paling sesuai? Apa yang akan Anda komunikasikan?" /></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3"><p className="max-w-lg text-[9px] leading-4 text-muted">Jangan gunakan hasil simulator sebagai quotation, invoice, atau perjanjian transaksi sungguhan.</p><Button type="submit" variant="primary" disabled={saving || Number(hours) < 1 || Number(quote) < 1}>{saving ? 'Menghitung…' : 'Jalankan simulasi'}</Button></div></form></Card>
    <div className="space-y-4"><Card className="p-5"><div className="flex items-center justify-between"><div><p className="text-xs font-bold text-white">Hasil terbaru</p><p className="mt-1 text-[9px] text-muted">Skor formatif server-side</p></div><BriefcaseBusiness size={18} className="text-accent" /></div>{latestResult ? <><div className="mt-5 grid grid-cols-2 gap-3"><Stat label="Skor latihan" value={`${Math.round(latestResult.score)}/100`} /><Stat label="Margin simulasi" value={idr(latestResult.simulated_profit)} /><Stat label="Target rumus" value={idr(latestResult.estimated_hours * 50000 + latestResult.direct_cost * 1.25)} /><Stat label="Scope" value={latestResult.scope_decision.replaceAll('-', ' ')} /></div><p className="mt-4 text-[9px] leading-5 text-muted">Skor bukan penilaian kompetensi resmi. Gunakan refleksi untuk membahas etika, komunikasi, kapasitas, dan dokumentasi.</p></> : loading ? <Skeleton className="mt-5 h-32" /> : <EmptyState icon={<BriefcaseBusiness size={19} />} title="Belum ada hasil" description="Isi asumsi latihan dan jalankan simulator." />}</Card><Card><div className="border-b border-line px-4 py-3"><p className="text-xs font-bold text-white">Riwayat simulasi</p></div>{loading ? <div className="p-4"><Skeleton className="h-12" /></div> : runs.length ? <div className="divide-y divide-line">{runs.slice(0,6).map((run) => <div key={run.id} className="flex items-center gap-3 px-4 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/[.08] text-accent"><BriefcaseBusiness size={14} /></span><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-bold text-white">{run.service_code.replaceAll('-', ' ')}</p><p className="mt-1 text-[9px] text-muted">{run.estimated_hours} jam · {formatDate(run.created_at)}</p></div><span className="text-[10px] font-bold text-mint">{Math.round(run.score)}</span></div>)}</div> : <EmptyState icon={<Clock3 size={18} />} title="Belum ada simulasi" description="Hasil tiap putaran tersimpan hanya untuk akun Anda." />}</Card></div>
  </div>;
}

function Stat({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-line bg-[#101215] p-3"><p className="text-[8px] font-bold uppercase tracking-[.13em] text-muted">{label}</p><p className="mt-1 truncate text-[12px] font-bold text-white">{value}</p></div>; }
