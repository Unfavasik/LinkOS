import { supabase, isSupabaseConfigured } from './supabase';
import { convertToWebp, getMaxRawImageBytes, isSupportedImageFile } from './imageConvert';
import {
  extractTeamStoragePath,
  getPublicVisibleTeamMembers,
  sanitizeAboutTeamInput,
  type AboutTeamDraft,
  type AboutTeamMember,
} from './aboutTeam';

const MEDIA_BUCKET = 'site-assets';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not connected.');
  }
  return supabase;
}

const SELECT_FIELDS =
  'id, name, role, focus, bio, image_url, is_public, is_founder, founder_quote, sort_order, created_at, updated_at';

/**
 * Public About page query: returns ONLY public rows (also enforced server-side by PostgreSQL RLS).
 */
export async function fetchPublicTeamMembers(): Promise<AboutTeamMember[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('about_team_members')
    .select(SELECT_FIELDS)
    .eq('is_public', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.warn('Could not load About team members:', error.message);
    return [];
  }
  return getPublicVisibleTeamMembers((data ?? []) as AboutTeamMember[]);
}

/**
 * Admin Panel query: returns both public and hidden members.
 */
export async function fetchAdminTeamMembers(): Promise<AboutTeamMember[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('about_team_members')
    .select(SELECT_FIELDS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as AboutTeamMember[];
}

/**
 * Converts any chosen image file to crisp portrait WebP and uploads it to Supabase Storage
 * under `site-assets/team/<key>_<ts>.webp`.
 */
export async function uploadTeamMemberPhotoWebp(
  file: File,
  memberKey = 'member',
): Promise<{ publicUrl: string; webpFile: File }> {
  const client = requireSupabase();

  if (!isSupportedImageFile(file)) {
    throw new Error('Please choose a valid image file (JPG, PNG, WebP, AVIF, or GIF).');
  }
  const maxRaw = getMaxRawImageBytes();
  if (file.size > maxRaw) {
    throw new Error('Image is too large (max 25 MB before WebP conversion).');
  }

  // Always convert to WebP before saving to Supabase Storage
  const webpFile = await convertToWebp(file, {
    maxSize: 960,
    square: false,
    quality: 0.86,
  });

  if (webpFile.type !== 'image/webp' || !webpFile.name.endsWith('.webp')) {
    throw new Error('Could not convert image to WebP format in this browser.');
  }

  const safeSlug =
    memberKey
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'member';
  const objectPath = `team/${safeSlug}_${Date.now()}.webp`;

  const { error: uploadError } = await client.storage.from(MEDIA_BUCKET).upload(objectPath, webpFile, {
    // Each upload gets a timestamped path; avoid upsert's extra SELECT/UPDATE RLS checks.
    upsert: false,
    contentType: 'image/webp',
    cacheControl: '31536000',
  });

  if (uploadError) {
    throw new Error(uploadError.message || 'Could not upload WebP photo to Supabase Storage.');
  }

  const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);
  if (!data?.publicUrl) {
    throw new Error('Uploaded photo did not return a public URL.');
  }

  return { publicUrl: data.publicUrl, webpFile };
}

export async function removeTeamPhotoFromStorage(publicUrl: string | null | undefined): Promise<void> {
  const path = extractTeamStoragePath(publicUrl);
  if (!path || !isSupabaseConfigured || !supabase) return;
  try {
    await supabase.storage.from(MEDIA_BUCKET).remove([path]);
  } catch {
    // Best-effort storage cleanup
  }
}

export async function createTeamMember(draft: AboutTeamDraft): Promise<AboutTeamMember> {
  const client = requireSupabase();
  const parsed = sanitizeAboutTeamInput(draft);
  if (!parsed.ok) throw new Error(parsed.error);

  if (parsed.value.is_founder) {
    await client.from('about_team_members').update({ is_founder: false }).eq('is_founder', true);
  }

  const { data, error } = await client
    .from('about_team_members')
    .insert({
      ...parsed.value,
      updated_at: new Date().toISOString(),
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) throw error;
  return data as AboutTeamMember;
}

export async function updateTeamMember(
  id: string,
  draft: AboutTeamDraft,
  previousImageUrl?: string | null,
): Promise<AboutTeamMember> {
  const client = requireSupabase();
  const parsed = sanitizeAboutTeamInput(draft);
  if (!parsed.ok) throw new Error(parsed.error);

  if (parsed.value.is_founder) {
    await client
      .from('about_team_members')
      .update({ is_founder: false })
      .eq('is_founder', true)
      .neq('id', id);
  }

  const { data, error } = await client
    .from('about_team_members')
    .update({
      ...parsed.value,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw error;

  if (previousImageUrl && previousImageUrl !== parsed.value.image_url) {
    void removeTeamPhotoFromStorage(previousImageUrl);
  }

  return data as AboutTeamMember;
}

export async function toggleTeamMemberVisibility(
  id: string,
  nextPublic: boolean,
): Promise<AboutTeamMember> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('about_team_members')
    .update({
      is_public: nextPublic,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw error;
  return data as AboutTeamMember;
}

export async function reorderTeamMembers(orderedIds: string[]): Promise<void> {
  const client = requireSupabase();
  await Promise.all(
    orderedIds.map((id, idx) =>
      client
        .from('about_team_members')
        .update({ sort_order: idx + 1, updated_at: new Date().toISOString() })
        .eq('id', id),
    ),
  );
}

export async function deleteTeamMember(member: Pick<AboutTeamMember, 'id' | 'image_url'>): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('about_team_members').delete().eq('id', member.id);
  if (error) throw error;
  if (member.image_url) {
    void removeTeamPhotoFromStorage(member.image_url);
  }
}
