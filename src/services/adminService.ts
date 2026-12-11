import { compressImageToWebP } from '@/lib/imageCompress';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile, SiteSettings, UserRole } from '@/types';

export async function uploadPublicMedia(folder: string, file: File): Promise<{
  publicUrl: string;
  storagePath: string;
}> {
  const webpFile = await compressImageToWebP(file);
  const safeName = webpFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const storagePath = `${folder}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from('public-media')
    .upload(storagePath, webpFile, { contentType: 'image/webp', upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('public-media').getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

export async function uploadClientDocument(userId: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const storagePath = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from('client-documents')
    .upload(storagePath, file, { upsert: true });
  if (error) throw new Error(error.message);
  return storagePath;
}

export async function getClientDocumentSignedUrl(storagePath: string): Promise<string | null> {
  if (!storagePath) return null;
  const { data, error } = await supabase.storage
    .from('client-documents')
    .createSignedUrl(storagePath, 300);
  if (error) return null;
  return data.signedUrl;
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Profile[];
}

export async function manageUserRole(
  targetUserId: string,
  newRole: UserRole,
  isActive: boolean
): Promise<Profile> {
  const { data, error } = await supabase.rpc('admin_manage_user_role', {
    p_target_user_id: targetUserId,
    p_new_role: newRole,
    p_is_active: isActive,
  });
  if (error) throw new Error(error.message);
  return data as Profile;
}

export async function updateSiteSettings(
  updates: Partial<SiteSettings> & { updated_by?: string | null }
): Promise<SiteSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as SiteSettings;
}
