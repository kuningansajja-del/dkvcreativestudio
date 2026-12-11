import { useEffect, useState } from 'react';
import { ArrowLeft, Camera, CheckCircle2, Film, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button, Card, EmptyState, FieldError, Skeleton } from '../components/Ui';
import { errorMessage, formatDate } from '../lib/format';
import { listPublicShowcase, type PublicShowcaseEntry } from '../lib/projects';
import { PROJECT_TEMPLATES } from '../lib/projectCatalog';

export function ShowcasePage({ onBack }: { onBack: () => void }) {
  const [entries, setEntries] = useState<PublicShowcaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    void listPublicShowcase().then((rows) => { if (alive) setEntries(rows); }).catch((cause) => { if (alive) setError(errorMessage(cause)); }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [reloadKey]);

  return <main className="min-h-screen bg-ink text-white">
    <header className="sticky top-0 z-20 border-b border-line bg-[#0b0c0e]/90 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-9"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white"><Camera size={19} /></span><div><p className="text-[10px] font-black tracking-[.1em]">DKV <em className="not-italic text-accent">CREATIVE STUDIO</em></p><p className="mt-1 text-[8px] font-bold uppercase tracking-[.16em] text-muted">Public showcase</p></div></div><Button variant="secondary" onClick={onBack} icon={<ArrowLeft size={14} />}>Kembali ke studio</Button></div></header>
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-9">
      <section className="relative overflow-hidden rounded-3xl border border-[#38271f] bg-gradient-to-br from-[#211a17] via-[#171514] to-[#101114] p-6 sm:p-10"><div className="absolute -right-8 -top-14 h-56 w-56 rounded-full bg-accent/10 blur-[80px]" /><div className="relative max-w-3xl"><div className="inline-flex items-center gap-2 rounded-full border border-mint/20 bg-mint/[.06] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.14em] text-[#a8e0ce]"><ShieldCheck size={12} />Karya pilihan · review Guru</div><h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">Karya kreatif siswa.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-[#b8bdc5]">Showcase menampilkan karya yang telah ditinjau dan diterbitkan Guru. Setiap anggota tim memberi persetujuan terlebih dahulu; materi proses dan data akun tetap privat.</p><div className="mt-6 flex flex-wrap gap-2 text-[9px] text-muted"><span className="rounded-lg border border-white/10 bg-black/15 px-3 py-2">Fotografi & fotojurnalistik</span><span className="rounded-lg border border-white/10 bg-black/15 px-3 py-2">Film & videografi</span><span className="rounded-lg border border-white/10 bg-black/15 px-3 py-2">Live streaming</span></div></div></section>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">KARYA TERBIT</p><h2 className="mt-2 text-xl font-bold text-white">Portfolio pilihan</h2><p className="mt-1 text-[10px] text-muted">Metadata terbatas dan cover berumur pendek dibagikan dari endpoint publik tersanitasi.</p></div><Button variant="secondary" onClick={() => setReloadKey((value) => value + 1)} disabled={loading} icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}>Muat ulang</Button></div>
      {error ? <div className="mt-5"><FieldError>{error}</FieldError><p className="mt-2 text-[9px] leading-5 text-muted">Showcase memerlukan Phase 5 migration dan Edge Function `creative-showcase` yang telah dideploy. Belum ada karya contoh/dummy yang ditampilkan.</p></div> : null}
      {loading ? <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Skeleton className="h-[340px]" /><Skeleton className="h-[340px]" /><Skeleton className="h-[340px]" /></div> : entries.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{entries.map((entry) => <ShowcaseCard key={entry.id} entry={entry} />)}</div> : !error ? <Card className="mt-5"><EmptyState icon={<Film size={20} />} title="Belum ada karya yang diterbitkan" description="Karya hanya muncul setelah tahap produksi, asesmen, refleksi, presentasi, consent seluruh anggota, review dan publikasi oleh Guru selesai." /></Card> : null}
      <footer className="mt-12 border-t border-line py-5 text-[9px] leading-5 text-muted">DKV Creative Studio · Karya ditampilkan dengan persetujuan anggota dan pemeriksaan Guru. Materi dapat ditarik kapan saja jika consent dicabut atau Guru membatalkan publikasi.</footer>
    </div>
  </main>;
}

function ShowcaseCard({ entry }: { entry: PublicShowcaseEntry }) {
  const template = PROJECT_TEMPLATES.find((item) => item.code === entry.projectType);
  const [imageFailed, setImageFailed] = useState(false);
  return <Card className="group overflow-hidden border border-line transition hover:border-accent/25">
    <div className="relative aspect-[4/3] overflow-hidden bg-[#111316]">{imageFailed ? <div className="flex h-full w-full items-center justify-center text-[#626872]"><Camera size={28} /></div> : <img className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025]" src={entry.coverUrl} alt={`Cover karya ${entry.title}`} loading="lazy" onError={() => setImageFailed(true)} />}<span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-mint/20 bg-[#0b0c0e]/85 px-2.5 py-1.5 text-[8px] font-bold text-[#a8e0ce] backdrop-blur"><CheckCircle2 size={11} />Disetujui Guru</span></div>
    <div className="p-4 sm:p-5"><p className="text-[8px] font-extrabold uppercase tracking-[.14em] text-accent">{template?.shortTitle ?? 'Proyek kreatif'}</p><h3 className="mt-2 text-base font-bold leading-snug text-white">{entry.title}</h3><p className="mt-2 line-clamp-5 whitespace-pre-wrap text-[10px] leading-6 text-[#b3b8c0]">{entry.description}</p>{entry.creditLine ? <p className="mt-3 border-t border-line pt-3 text-[9px] leading-5 text-[#d2d5db]">Kredit: {entry.creditLine}</p> : null}<div className="mt-4 flex items-center justify-between gap-2 text-[8px] text-muted"><span>{template?.collaboration === 'group' ? 'Proyek kelompok' : 'Proyek individual'}</span><span>Terbit {formatDate(entry.publishedAt)}</span></div></div>
  </Card>;
}
