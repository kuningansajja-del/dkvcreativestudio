import { useState, type FormEvent } from 'react';
import { ExternalLink, FileText, Film, Link2, Pencil, Play, Plus, Search, Trash2, Video as VideoIcon, Eye, EyeOff } from 'lucide-react';
import { useToast } from '../ToastProvider';
import { Button, Card, EmptyState, FieldError } from '../Ui';
import { addVerifiedVideo, createSignedLmsUrl, searchVerifiedVideos } from '../../lib/lms';
import { errorMessage, formatDate } from '../../lib/format';
import type { LmsWorkspaceData } from '../../types/lms';
import type { LessonResource, VideoSearchResult } from '../../types/lms';

interface ContentPaneProps {
  classId: string;
  canManage: boolean;
  data: Pick<LmsWorkspaceData, 'lessons' | 'modules' | 'resources' | 'videos'>;
  onCreateResource: (lessonId: string) => void;
  onEditResource: (resource: LessonResource) => void;
  onToggleResource: (resourceId: string, published: boolean) => void;
  onDeleteResource: (resource: LessonResource) => void;
  onToggleVideo: (videoId: string, published: boolean) => void;
  onSetVideoLesson: (videoId: string, lessonId: string | null) => Promise<void>;
  onDeleteVideo: (videoId: string) => void;
  onReload: () => void;
}

type ContentSubtab = 'video' | 'resources';

export function ContentPane(props: ContentPaneProps) {
  const [subtab, setSubtab] = useState<ContentSubtab>('video');
  const [query, setQuery] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [searchResults, setSearchResults] = useState<VideoSearchResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [addingVideoId, setAddingVideoId] = useState('');
  const { notify } = useToast();

  async function search(event: FormEvent) {
    event.preventDefault(); setSearching(true); setSearchError(''); setSearchResults([]);
    try { setSearchResults(await searchVerifiedVideos(props.classId, query)); }
    catch (cause) { setSearchError(errorMessage(cause)); }
    finally { setSearching(false); }
  }

  async function add(video: VideoSearchResult) {
    setAddingVideoId(video.videoId); setSearchError('');
    try {
      await addVerifiedVideo({ classId: props.classId, lessonId: lessonId || null, video });
      notify('Video diverifikasi ulang oleh YouTube Data API dan disimpan sebagai draft kelas.');
      setSearchResults((current) => current.filter((result) => result.videoId !== video.videoId));
      props.onReload();
    } catch (cause) { setSearchError(errorMessage(cause)); }
    finally { setAddingVideoId(''); }
  }

  return <div className="space-y-5">
    <Card className="p-4 sm:p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-white">Library materi kelas</p><p className="mt-1 text-[11px] leading-5 text-muted">Video memakai pencarian dan verifikasi YouTube Data API di server. Sumber file disimpan di bucket privat.</p></div><div className="flex gap-1 rounded-xl border border-line bg-[#0d0f12] p-1"><button onClick={() => setSubtab('video')} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold ${subtab === 'video' ? 'bg-white/[.08] text-white' : 'text-muted hover:text-white'}`}><Film size={14} />Video</button><button onClick={() => setSubtab('resources')} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold ${subtab === 'resources' ? 'bg-white/[.08] text-white' : 'text-muted hover:text-white'}`}><FileText size={14} />Sumber belajar</button></div></div></Card>

    {subtab === 'video' ? <div className="space-y-5">
      {props.canManage ? <Card className="overflow-hidden"><div className="border-b border-line px-5 py-4 sm:px-6"><p className="text-sm font-bold text-white">Cari tutorial video yang terverifikasi</p><p className="mt-1 text-[10px] leading-5 text-muted">Hasil berasal dari YouTube Data API. Aplikasi tidak membuat judul, thumbnail, atau URL video sendiri.</p></div><form onSubmit={(event) => void search(event)} className="grid gap-3 p-4 sm:grid-cols-[1fr_220px_auto] sm:p-5"><div><label className="label" htmlFor="video-search">Kata pencarian</label><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#747a84]" /><input id="video-search" className="field py-2.5 pl-9 text-xs" value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={100} required placeholder="Contoh: dasar color grading video" /></div></div><div><label className="label" htmlFor="video-lesson">Kaitkan ke materi (opsional)</label><select id="video-lesson" className="field py-2.5 text-xs" value={lessonId} onChange={(event) => setLessonId(event.target.value)}><option value="">Library kelas</option>{props.data.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><div className="flex items-end"><Button type="submit" variant="primary" disabled={searching} className="w-full sm:w-auto" icon={<Search size={14} />}>{searching ? 'Mencari…' : 'Cari video'}</Button></div></form>{searchError ? <div className="px-4 pb-4 sm:px-5"><FieldError>{searchError}</FieldError><p className="mt-2 text-[10px] leading-4 text-[#8b919a]">Pencarian memerlukan Edge Function `youtube-video-library`, JWT valid, dan secret `YOUTUBE_API_KEY`. Belum ada hasil yang disimulasikan.</p></div> : null}{searchResults.length ? <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 sm:p-5">{searchResults.map((video) => <SearchResultCard key={video.videoId} video={video} busy={addingVideoId === video.videoId} onAdd={() => void add(video)} />)}</div> : null}{!searching && query.trim().length >= 2 && !searchError && searchResults.length === 0 ? <p className="px-5 pb-4 text-xs text-muted">Tidak ada video dari hasil API untuk pencarian ini.</p> : null}</Card> : null}

      {props.data.videos.length ? <div className="grid gap-4 lg:grid-cols-2">{props.data.videos.map((video) => <VideoCard key={video.id} video={video} canManage={props.canManage} lessons={props.data.lessons} modules={props.data.modules} onToggle={() => props.onToggleVideo(video.id, !video.published)} onSetLesson={(next) => props.onSetVideoLesson(video.id, next)} onDelete={() => props.onDeleteVideo(video.id)} />)}</div> : <Card><EmptyState icon={<VideoIcon size={21} />} title="Belum ada video tutorial" description={props.canManage ? 'Cari video melalui YouTube Data API. Tambahkan hasil yang relevan, lalu terbitkan untuk siswa.' : 'Guru belum menerbitkan video untuk kelas ini.'} /></Card>}
    </div> : <div className="space-y-4">
      {props.canManage ? <div className="flex justify-end"><Button variant="primary" onClick={() => props.onCreateResource(props.data.lessons[0]?.id ?? '')} disabled={!props.data.lessons.length} icon={<Plus size={14} />}>Tambah sumber belajar</Button></div> : null}
      {props.data.resources.length ? <div className="grid gap-3 md:grid-cols-2">{props.data.resources.map((resource) => <ResourceCard key={resource.id} resource={resource} lessonTitle={props.data.lessons.find((lesson) => lesson.id === resource.lesson_id)?.title ?? 'Materi'} canManage={props.canManage} onEdit={() => props.onEditResource(resource)} onToggle={() => props.onToggleResource(resource.id, !resource.published)} onDelete={() => props.onDeleteResource(resource)} />)}</div> : <Card><EmptyState icon={<FileText size={21} />} title="Belum ada sumber belajar" description={props.canManage ? props.data.lessons.length ? 'Tambahkan tautan HTTPS atau file privat ke sebuah materi.' : 'Buat setidaknya satu materi terlebih dahulu di tab Kurikulum.' : 'Guru belum membagikan sumber belajar untuk kelas ini.'} /></Card>}
    </div>}
  </div>;
}

function SearchResultCard({ video, busy, onAdd }: { video: VideoSearchResult; busy: boolean; onAdd: () => void }) {
  return <article className="overflow-hidden rounded-2xl border border-line bg-[#101215]"><img src={video.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-video w-full bg-[#08090a] object-cover" /><div className="p-4"><p className="line-clamp-2 text-xs font-bold leading-5 text-white">{video.title}</p><p className="mt-1 text-[10px] text-muted">{video.channelTitle}{video.durationSeconds ? ` · ${durationLabel(video.durationSeconds)}` : ''}</p><p className="mt-2 text-[9px] text-[#737984]">Terverifikasi {formatDate(video.verifiedAt)}</p><div className="mt-3 flex justify-end"><Button variant="secondary" disabled={busy} onClick={onAdd} icon={<Plus size={13} />}>{busy ? 'Menyimpan…' : 'Tambah ke kelas'}</Button></div></div></article>;
}

function VideoCard({ video, canManage, lessons, modules, onToggle, onSetLesson, onDelete }: { video: LmsWorkspaceData['videos'][number]; canManage: boolean; lessons: LmsWorkspaceData['lessons']; modules: LmsWorkspaceData['modules']; onToggle: () => void; onSetLesson: (lessonId: string | null) => Promise<void>; onDelete: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [lessonBusy, setLessonBusy] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const verified = /^[A-Za-z0-9_-]{11}$/.test(video.provider_video_id);
  const lessonOptions = lessons.filter((lesson) => modules.some((module) => module.id === lesson.module_id && module.class_id === video.class_id));
  return <article className="overflow-hidden rounded-2xl border border-line bg-panel"><div className="relative aspect-video bg-[#08090a]">{playing && verified ? <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${video.provider_video_id}?autoplay=1&rel=0`} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <>{imageFailed ? <div className="flex h-full w-full items-center justify-center text-[#525862]"><Film size={30} /></div> : <img src={video.thumbnail_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} className="h-full w-full object-cover" />}<button type="button" onClick={() => setPlaying(true)} disabled={!verified} aria-label={`Putar ${video.title}`} className="absolute inset-0 flex items-center justify-center bg-black/20 transition hover:bg-black/40 disabled:cursor-not-allowed"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white"><Play size={19} fill="currentColor" /></span></button></>}</div><div className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="line-clamp-2 text-xs font-bold leading-5 text-white">{video.title}</p><p className="mt-1 truncate text-[10px] text-muted">{video.channel_title}{video.duration_seconds ? ` · ${durationLabel(video.duration_seconds)}` : ''}</p></div>{canManage ? <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${video.published ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{video.published ? 'TERBIT' : 'DRAFT'}</span> : null}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><a href={video.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#c4c8cf] hover:text-accent-soft">Buka di YouTube <ExternalLink size={12} /></a><span className="text-[9px] text-[#737984]">API check · {formatDate(video.verified_at)}</span></div>{canManage ? <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3"><label className="sr-only" htmlFor={`video-lesson-${video.id}`}>Kaitkan video ke materi</label><select id={`video-lesson-${video.id}`} disabled={lessonBusy} className="field min-w-0 flex-1 py-2 text-[10px]" value={video.lesson_id ?? ''} onChange={async (event) => { setLessonBusy(true); try { await Promise.resolve(onSetLesson(event.target.value || null)); } finally { setLessonBusy(false); } }}><option value="">Library kelas</option>{lessonOptions.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select><button className="rounded-lg border border-line p-2 text-muted hover:text-white" onClick={onToggle} aria-label={video.published ? 'Tarik video dari siswa' : 'Terbitkan video'} title={video.published ? 'Tarik video' : 'Terbitkan'}>{video.published ? <EyeOff size={14} /> : <Eye size={14} />}</button><button className="rounded-lg border border-line p-2 text-muted hover:bg-red-500/10 hover:text-red-200" onClick={onDelete} aria-label="Hapus video"><Trash2 size={14} /></button></div> : null}</div></article>;
}

function ResourceCard({ resource, lessonTitle, canManage, onEdit, onToggle, onDelete }: { resource: LessonResource; lessonTitle: string; canManage: boolean; onEdit: () => void; onToggle: () => void; onDelete: () => void }) {
  return <article className="rounded-2xl border border-line bg-panel p-4"><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-[#0d0f12] text-accent">{resource.resource_type === 'link' ? <Link2 size={17} /> : <FileText size={17} />}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-xs font-bold text-white">{resource.title}</h3><p className="mt-1 truncate text-[10px] text-muted">Materi · {lessonTitle}</p></div>{canManage ? <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${resource.published ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{resource.published ? 'TERBIT' : 'DRAFT'}</span> : null}</div>{resource.description ? <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-[10px] leading-5 text-[#a7acb5]">{resource.description}</p> : null}<div className="mt-3">{resource.resource_type === 'link' && resource.url ? <a href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10px] font-semibold text-white hover:border-[#555b65]">Buka tautan <ExternalLink size={12} /></a> : resource.storage_path ? <SignedFileButton path={resource.storage_path} label="Buka file privat" /> : <p className="text-[10px] text-muted">Path file tidak tersedia.</p>}</div></div></div>{canManage ? <div className="mt-4 flex justify-end gap-2 border-t border-line pt-3"><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onEdit} aria-label="Edit sumber"><Pencil size={14} /></button><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onToggle} aria-label={resource.published ? 'Tarik sumber dari siswa' : 'Terbitkan sumber'} title={resource.published ? 'Tarik publikasi' : 'Terbitkan'}>{resource.published ? <EyeOff size={14} /> : <Eye size={14} />}</button><button className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-200" onClick={onDelete} aria-label="Hapus sumber"><Trash2 size={14} /></button></div> : null}</article>;
}

function SignedFileButton({ path, label }: { path: string; label: string }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { notify } = useToast();
  async function createUrl() {
    setBusy(true); setError('');
    try { setUrl(await createSignedLmsUrl(path, 90)); }
    catch (cause) { const message = errorMessage(cause); setError(message); notify(message, 'error'); }
    finally { setBusy(false); }
  }
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10px] font-semibold text-white hover:border-[#555b65]">Buka file <ExternalLink size={12} /></a>;
  return <div><button className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10px] font-semibold text-white hover:border-[#555b65] disabled:opacity-50" onClick={() => void createUrl()} disabled={busy}><ExternalLink size={12} />{busy ? 'Menyiapkan…' : label}</button>{error ? <p className="mt-1 text-[9px] text-red-200">{error}</p> : null}</div>;
}

function durationLabel(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours ? `${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}` : `${minutes}:${String(seconds).padStart(2,'0')}`;
}
