import type { UserRole } from '../types/database';

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'DK';
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

export function roleLabel(role: UserRole | null): string {
  if (role === 'admin') return 'Super Admin';
  if (role === 'guru') return 'Guru';
  return role === 'siswa' ? 'Siswa' : 'Profil tidak tersedia';
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message);
  return 'Terjadi kesalahan. Silakan coba kembali.';
}
