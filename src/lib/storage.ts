import { supabase } from './supabase';
import type { Analysis } from '../types';
async function account() {
 if (!supabase) throw new Error('Account access is not configured yet.');
 const { data, error } = await supabase.auth.getUser();
 if (error) throw error;
 if (!data.user) throw new Error('Please sign in to continue.');
 return { client: supabase, userId: data.user.id };
}
export async function listAnalyses(): Promise<Analysis[]> {
 const { client, userId } = await account();
 const { data, error } = await client.from('analyses').select('*').eq('user_id', userId).order('updated_at', { ascending: false });
 if (error) throw error;
 return data;
}
export async function saveAnalysis(analysis: Analysis): Promise<Analysis> {
 const { client, userId } = await account();
 if (analysis.user_id && analysis.user_id !== userId) throw new Error('This analysis belongs to another account.');
 const { data, error } = await client.from('analyses').upsert({ ...analysis, user_id: userId }).select().single();
 if (error) throw error;
 return data;
}
export async function deleteAnalysis(id: string) {
 const { client, userId } = await account();
 const { data, error } = await client.from('analyses').delete().eq('id', id).eq('user_id', userId).select('id');
 if (error) throw error;
 if (!data?.length) throw new Error('This analysis is no longer available.');
}
