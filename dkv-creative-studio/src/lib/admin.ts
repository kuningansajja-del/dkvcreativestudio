import { supabase } from './supabase';
import type { UserRole } from '../types/database';

export interface ManagedUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  email_confirmed_at: string | null;
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.functions.invoke('admin-manage-users', { body });
  if (error) throw new Error(error.message || 'Admin service belum terpasang.');
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}

export function listManagedUsers(page = 1) {
  return invoke<{ users: ManagedUser[]; page: number; hasMore: boolean }>({ action: 'list', page });
}

export function setManagedUserRole(userId: string, role: UserRole) {
  return invoke<{ success: boolean }>({ action: 'set-role', userId, role });
}

export function inviteManagedUser(input: { email: string; fullName: string; role: UserRole }) {
  return invoke<{ success: boolean; email: string }>({ action: 'invite', ...input });
}
