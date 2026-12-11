import { supabase } from './supabase';
import type { DkvClass } from '../types/database';

export async function listClasses(): Promise<DkvClass[]> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase
    .from('classes')
    .select('id,name,school_name,created_by,created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, memberCount: undefined }));
}

export async function countClassMembers(classId: string): Promise<number> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { count, error } = await supabase
    .from('class_memberships')
    .select('user_id', { count: 'exact', head: true })
    .eq('class_id', classId);
  if (error) throw error;
  return count ?? 0;
}

export async function createClass(input: { name: string; schoolName: string; createdBy: string }): Promise<DkvClass> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase
    .from('classes')
    .insert({ name: input.name, school_name: input.schoolName, created_by: input.createdBy })
    .select('id,name,school_name,created_by,created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function updateClass(classId: string, input: { name: string; schoolName: string }): Promise<DkvClass> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase
    .from('classes')
    .update({ name: input.name, school_name: input.schoolName })
    .eq('id', classId)
    .select('id,name,school_name,created_by,created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteClass(classId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.from('classes').delete().eq('id', classId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Kelas tidak ditemukan atau akses untuk menghapusnya ditolak.');
}
