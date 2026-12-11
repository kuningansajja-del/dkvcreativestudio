import { Aperture } from 'lucide-react';

export function LoadingScreen({ label = 'Memuat studio…' }: { label?: string }) {
  return <main className="flex min-h-screen items-center justify-center bg-ink"><div className="text-center"><div className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-accent/10 text-accent"><Aperture size={28} /></div><p className="mt-4 text-sm font-semibold text-white">{label}</p><p className="mt-1 text-xs text-muted">Menghubungkan sesi dan memeriksa akses.</p></div></main>;
}
