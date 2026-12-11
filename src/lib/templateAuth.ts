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

export function templateSetupPath(templateId: string): string {
  return `/dashboard/websites/new?template=${encodeURIComponent(templateId)}`;
}

export function templateLoginPath(templateId: string): string {
  const setupPath = templateSetupPath(templateId);
  return `/login?redirect=${encodeURIComponent(setupPath)}`;
}
