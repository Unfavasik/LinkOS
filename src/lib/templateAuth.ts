import { isSupabaseConfigured, supabase } from './supabase';

export async function hasAuthenticatedTemplateUser(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session?.user);
  } catch {
    return false;
  }
}

export function templateLoginPath(templateId: string): string {
  const previewPath = `/templates/preview/${encodeURIComponent(templateId)}`;
  return `/login?redirect=${encodeURIComponent(previewPath)}`;
}
