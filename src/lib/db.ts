import { supabase, isDemoMode } from './supabase';

export async function dbFetchAll<T>(table: string, orderBy = 'created_at', ascending = false): Promise<T[]> {
  if (isDemoMode) return [];
  const { data, error } = await supabase.from(table).select('*').order(orderBy, { ascending });
  if (error) { console.warn(`Failed to fetch ${table}:`, error.message); return []; }
  return (data || []) as T[];
}

export async function dbInsert<T>(table: string, row: Record<string, unknown>): Promise<T | null> {
  if (isDemoMode) return null;
  const { data, error } = await supabase.from(table).insert(row as any).select().single();
  if (error) { console.warn(`Failed to insert into ${table}:`, error.message); return null; }
  return data as T;
}

export async function dbUpdate(table: string, id: string, updates: Record<string, unknown>): Promise<boolean> {
  if (isDemoMode) return true;
  const { error } = await supabase.from(table).update(updates as any).eq('id', id);
  if (error) { console.warn(`Failed to update ${table}:`, error.message); return false; }
  return true;
}

export async function dbDelete(table: string, id: string): Promise<boolean> {
  if (isDemoMode) return true;
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) { console.warn(`Failed to delete from ${table}:`, error.message); return false; }
  return true;
}
