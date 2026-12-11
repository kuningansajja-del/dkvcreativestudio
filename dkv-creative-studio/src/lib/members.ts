import { supabase } from './supabase';
import type { UserRole } from '../types/database';

export interface ClassMember {
  user_id: string;
  full_name: string;
  role: UserRole | null;
  joined_at: string;
}

export async function listClassMembers(classId: string): Promise<ClassMember[]> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data: memberships, error } = await supabase
    .from('class_memberships')
    .select('user_id,joined_at')
    .eq('class_id', classId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  if (!memberships?.length) return [];
  const ids = memberships.map((membership) => membership.user_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id,full_name,role')
    .in('id', ids);
  if (profilesError) throw profilesError;
  const byId = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  return memberships.map((membership) => {
    const profile = byId.get(membership.user_id);
    return { user_id: membership.user_id, full_name: profile?.full_name ?? 'Profil tidak dapat dibaca', role: profile?.role ?? null, joined_at: membership.joined_at };
  });
}

export async function addClassMember(classId: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.from('class_memberships').insert({ class_id: classId, user_id: userId });
  if (error) throw error;
}

export async function removeClassMember(classId: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.from('class_memberships').delete().eq('class_id', classId).eq('user_id', userId).select('user_id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Enrollment tidak ditemukan atau akses untuk menghapusnya ditolak.');
}
