import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Globe,
  Instagram,
  Loader2,
  Lock,
  MapPin,
  Smile,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import type { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { appUrl, isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  extractMetadataUsername,
  normalizeAccountUsername,
  sanitizeAccountUsernameInput,
  validateAccountUsername,
} from '../../lib/accountUsername';
import { shouldPersistAccountUsername } from '../../lib/editProfileState';
import { useAccountUsernameAvailability } from '../../hooks/useAccountUsernameAvailability';
import { useSmartBack } from '../../hooks/useSmartBack';
import { iosToast } from '../../lib/iosToastStore';
import { UploadProgressBar, useUploadProgress } from '../../components/UploadProgressBar';
import { AvatarCropModal } from '../../components/common/AvatarCropModal';
import { getMaxRawImageBytes } from '../../lib/imageConvert';
import { validateAvatarCandidate } from '../../lib/avatarCropMath';
import { usePlanEntitlements } from '../../lib/planLimits';
import { useAppTheme } from '../../lib/appTheme';
import {
  JONNA_AVATARS,
  getDeterministicJonnaAvatar,
  isLegacyDefaultAvatar,
  isPresetAvatarUrl,
  resolveAvatarUrl,
} from '../../lib/avatars';

const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', label: 'India' },
  { code: '+880', flag: '🇧🇩', label: 'Bangladesh' },
  { code: '+1', flag: '🇺🇸', label: 'USA' },
  { code: '+44', flag: '🇬🇧', label: 'UK' },
  { code: '+971', flag: '🇦🇪', label: 'UAE' },
  { code: '+966', flag: '🇸🇦', label: 'Saudi Arabia' },
];

const ROLES = [
  'Student',
  'Business Owner',
  'Freelancer',
  'Creator',
  'Shop Owner',
  'Other',
];

const BIO_MAX_LENGTH = 220;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function stripCountryCode(value: string): string {
  return value.replace(/^(\+\d{1,3})\s?/, '').trim();
}

type AccountView = 'account' | 'public';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export const EditProfilePage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();

  if (!profile) return null;
  return <AccountProfileForm key={profile.id} profile={profile} setProfile={setProfile} />;
};

const AccountProfileForm: React.FC<{
  profile: Profile;
  setProfile: (p: Profile) => void;
}> = ({ profile, setProfile }) => {
  const { entitlements } = usePlanEntitlements(profile);
  const { isDark } = useAppTheme();
  const goBack = useSmartBack('/dashboard');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fullNameInputRef = useRef<HTMLInputElement>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const usernameTouchedRef = useRef(false);
  const savedTimerRef = useRef<number | null>(null);
  const latestProfileRef = useRef<Profile>(profile);

  useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);

  const initialUsername = normalizeAccountUsername(
    profile.account_username || StorageService.getActiveUser()?.username || profile.username || '',
  );
  const initialSavedUsername = normalizeAccountUsername(
    profile.account_username || StorageService.getActiveUser()?.username || '',
  );

  const [view, setView] = useState<AccountView>('account');
  const [editingField, setEditingField] = useState<'fullName' | 'username' | null>(null);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showEmailSheet, setShowEmailSheet] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const [fullName, setFullName] = useState(profile.business_name || '');
  const [username, setUsername] = useState(initialUsername);
  const [savedUsername, setSavedUsername] = useState(initialSavedUsername);
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [email] = useState(profile.email || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [role, setRole] = useState(profile.role || '');
  const [website, setWebsite] = useState(profile.website || '');
  const [userLocation, setUserLocation] = useState(
    [profile.city, profile.state, profile.country].filter(Boolean).join(', '),
  );
  const [github, setGithub] = useState(profile.github || '');
  const [instagram, setInstagram] = useState(profile.instagram || '');
  const [youtube, setYoutube] = useState(profile.youtube || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const [countryCode, setCountryCode] = useState(() => {
    const match = (profile.phone || '').match(/^(\+\d{1,3})/);
    return match ? match[1] : '+91';
  });

  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  const up = useUploadProgress();
  const uploading = up.active;

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (editingField === 'fullName') {
      const t = window.setTimeout(() => {
        fullNameInputRef.current?.focus();
        fullNameInputRef.current?.select();
      }, 20);
      return () => window.clearTimeout(t);
    }
    if (editingField === 'username') {
      const t = window.setTimeout(() => {
        usernameInputRef.current?.focus();
        usernameInputRef.current?.select();
      }, 20);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [editingField]);

  const usernameAvailability = useAccountUsernameAvailability(username, {
    enabled: editingField === 'username' || username !== savedUsername,
    currentUsername: savedUsername,
  });
  const usernameState = usernameAvailability.status;
  const usernameFeedback =
    usernameState === 'taken'
      ? 'This username is already taken.'
      : usernameAvailability.message;

  // Hydrate authoritative username from Supabase on mount
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!isSupabaseConfigured || !supabase || !profile.user_id) return;
      try {
        const [{ data: upRow }, { data: authData }] = await Promise.all([
          supabase
            .from('user_profiles')
            .select('username')
            .eq('user_id', profile.user_id)
            .maybeSingle(),
          supabase.auth.getUser(),
        ]);
        if (!alive) return;
        const fromDb = upRow?.username ? normalizeAccountUsername(String(upRow.username)) : '';
        const fromMeta = extractMetadataUsername(authData?.user?.user_metadata);
        const authoritative = fromDb || fromMeta;
        if (authoritative) {
          setSavedUsername(authoritative);
          if (!usernameTouchedRef.current) {
            setUsername(authoritative);
          }
          const active = StorageService.getActiveUser();
          if (active && active.id === profile.user_id && active.username !== authoritative) {
            StorageService.setActiveUser({ ...active, username: authoritative });
          }
        }
      } catch {
        // Keep current local state when offline
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile.user_id]);

  // Suggestions when username is taken
  useEffect(() => {
    if (usernameState !== 'taken') {
      setUsernameSuggestions([]);
      return;
    }
    let cancelled = false;
    void StorageService.suggestAvailableAccountUsernames(usernameAvailability.normalizedUsername)
      .then((suggestions) => {
        if (!cancelled) setUsernameSuggestions(suggestions);
      })
      .catch(() => {
        if (!cancelled) setUsernameSuggestions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [usernameState, usernameAvailability.normalizedUsername]);

  const markSaved = useCallback(() => {
    setSaveState('saved');
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => {
      setSaveState('idle');
    }, 2200);
  }, []);

  const persistProfileFields = useCallback(
    async (overrides: Partial<{
      fullName: string;
      phone: string;
      bio: string;
      role: string;
      website: string;
      userLocation: string;
      github: string;
      instagram: string;
      youtube: string;
      avatarUrl: string;
      persistedUsername: string;
    }> = {}) => {
      const base = latestProfileRef.current;
      const nextFullName = (overrides.fullName ?? fullName).trim();
      const nextPhone = (overrides.phone ?? phone).trim();
      const nextBio = (overrides.bio ?? bio).trim();
      const nextRole = (overrides.role ?? role).trim();
      const nextWebsite = (overrides.website ?? website).trim();
      const nextLocation = (overrides.userLocation ?? userLocation).trim();
      const nextGithub = (overrides.github ?? github).trim();
      const nextInstagram = (overrides.instagram ?? instagram).trim();
      const nextYoutube = (overrides.youtube ?? youtube).trim();
      const nextAvatarUrl = overrides.avatarUrl ?? avatarUrl;
      const nextUsername = overrides.persistedUsername ?? (savedUsername || username);

      if (!nextFullName) {
        setError('Full name is required.');
        setSaveState('error');
        return false;
      }

      setError(null);
      setSaveState('saving');
      try {
        const parts = nextLocation.split(',').map((s) => s.trim());
        const updated: Profile = {
          ...base,
          business_name: nextFullName,
          account_username: nextUsername,
          email: email.trim(),
          phone: nextPhone,
          bio: nextBio,
          role: nextRole,
          website: nextWebsite,
          github: nextGithub,
          instagram: nextInstagram,
          youtube: nextYoutube,
          avatar_url: nextAvatarUrl,
          city: parts[0] || '',
          state: parts[1] || '',
          country: parts[2] || base.country || 'India',
          updated_at: new Date().toISOString(),
        };

        const savedProfile = await StorageService.saveProfile(updated);
        latestProfileRef.current = { ...savedProfile, account_username: nextUsername };
        setProfile({ ...savedProfile, account_username: nextUsername });

        const skippedFields: string[] = [];
        if (!entitlements.canUseSocialLinks) {
          if (nextInstagram !== (base.instagram || '').trim()) skippedFields.push('Instagram');
          if (nextYoutube !== (base.youtube || '').trim()) skippedFields.push('YouTube');
        }
        if (skippedFields.length > 0) {
          setInstagram(savedProfile.instagram || '');
          setYoutube(savedProfile.youtube || '');
          const msg = `${skippedFields.join(' and ')} require the Pro plan to update.`;
          setError(msg);
          setSaveState('error');
          iosToast.error('Pro plan required', msg);
          return false;
        }

        markSaved();
        return true;
      } catch (err: unknown) {
        const msg = (err as { message?: string } | null)?.message || 'Failed to save changes.';
        setError(msg);
        setSaveState('error');
        return false;
      }
    },
    [
      avatarUrl,
      bio,
      email,
      entitlements.canUseSocialLinks,
      fullName,
      github,
      instagram,
      markSaved,
      phone,
      role,
      savedUsername,
      setProfile,
      userLocation,
      username,
      website,
      youtube,
    ],
  );

  const commitFullName = async () => {
    setEditingField(null);
    const trimmed = fullName.trim();
    if (!trimmed) {
      setFullName(latestProfileRef.current.business_name || '');
      return;
    }
    setFullName(trimmed);
    if (trimmed === (latestProfileRef.current.business_name || '').trim()) return;
    await persistProfileFields({ fullName: trimmed });
  };

  const commitUsername = async (override?: string) => {
    const target = override ?? username;
    const validation = validateAccountUsername(target);
    if (!validation.ok) {
      setError(validation.error);
      setSaveState('error');
      return;
    }
    const mustUpdate = shouldPersistAccountUsername({
      nextUsername: validation.clean,
      savedUsername,
    });
    if (!mustUpdate) {
      setUsername(savedUsername || validation.clean);
      setEditingField(null);
      setError(null);
      return;
    }
    if (!override && usernameState !== 'available') {
      if (usernameState === 'taken') {
        setError('This username is already taken. Pick one of the available options below.');
        setSaveState('error');
      }
      return;
    }

    setError(null);
    setSaveState('saving');
    try {
      const persisted = await StorageService.updateAccountUsername(
        profile.user_id,
        validation.clean,
        {
          currentUsername: savedUsername,
          ownProfileUsername: profile.username,
          displayName: fullName.trim() || profile.business_name || 'User',
          email: email.trim(),
        },
      );
      usernameTouchedRef.current = false;
      setSavedUsername(persisted);
      setUsername(persisted);
      setUsernameSuggestions([]);
      setEditingField(null);
      await persistProfileFields({ persistedUsername: persisted });
      iosToast.saved('Username updated', `@${persisted}`);
    } catch (err: unknown) {
      const msg = (err as { message?: string } | null)?.message || 'Failed to update username.';
      setError(msg);
      setSaveState('error');
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;

    const validation = validateAvatarCandidate(file, getMaxRawImageBytes());
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setError(null);
    setPendingAvatarFile(file);
  };

  const handleAvatarCropConfirm = async (croppedFile: File) => {
    setPendingAvatarFile(null);
    setShowPhotoMenu(false);
    setError(null);
    try {
      const url = await up.run('Uploading photo…', (report) =>
        StorageService.uploadImage(croppedFile, 'avatars', report),
      );
      setAvatarLoadError(false);
      setAvatarUrl(url);
      const ok = await persistProfileFields({ avatarUrl: url });
      if (ok) iosToast.saved('Photo updated', 'Your profile picture is live.');
    } catch (err: unknown) {
      setError((err as { message?: string } | null)?.message || 'Failed to upload photo.');
      setSaveState('error');
    }
  };

  const handleSelectPresetAvatar = async (url: string) => {
    setShowAvatarPicker(false);
    setShowPhotoMenu(false);
    setAvatarLoadError(false);
    setAvatarUrl(url);
    const ok = await persistProfileFields({ avatarUrl: url });
    if (ok) iosToast.saved('Avatar updated', 'Your new avatar is live.');
  };

  const handleRemoveAvatar = async () => {
    const fallback = getDeterministicJonnaAvatar(profile.user_id || email || savedUsername || fullName);
    setShowPhotoMenu(false);
    setAvatarLoadError(false);
    setAvatarUrl(fallback);
    const ok = await persistProfileFields({ avatarUrl: fallback });
    if (ok) iosToast.saved('Photo removed', 'Default Jonna avatar restored.');
  };

  const handleSendPasswordReset = async () => {
    if (!email || !isSupabaseConfigured || !supabase || sendingReset) return;
    setSendingReset(true);
    try {
      await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${appUrl}/reset-password`,
      });
      iosToast.saved('Reset link sent', `Check ${email} to update your password.`);
      setShowEmailSheet(false);
    } catch {
      iosToast.error('Could not send link', 'Please try again in a moment.');
    } finally {
      setSendingReset(false);
    }
  };

  const handleCountryChange = async (code: string) => {
    setCountryCode(code);
    const localNum = stripCountryCode(phone);
    const nextPhone = localNum ? `${code} ${localNum}` : '';
    setPhone(nextPhone);
    await persistProfileFields({ phone: nextPhone });
  };

  const handlePhoneInput = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setPhone('');
      return;
    }
    setPhone(trimmed.startsWith('+') ? trimmed : `${countryCode} ${trimmed}`.trim());
  };

  const previewHandle = normalizeAccountUsername(username) || savedUsername || profile.username || '';
  const resolvedAvatarUrl = resolveAvatarUrl(
    avatarUrl,
    profile.user_id || email || previewHandle || fullName,
  );
  const hasCustomUploadedPhoto = Boolean(
    avatarUrl.trim() && !isLegacyDefaultAvatar(avatarUrl) && !isPresetAvatarUrl(avatarUrl),
  );
  const showAvatarImage = Boolean(resolvedAvatarUrl && !avatarLoadError);

  // Reactive theme palette (avoids repo-wide .lk-dark Tailwind custom-variant mismatch)
  const cardCls = isDark
    ? 'bg-[#141416] border border-white/[0.07]'
    : 'bg-white border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)]';
  const dividerCls = isDark ? 'border-white/[0.08]' : 'border-black/[0.06]';
  const titleTextCls = isDark ? 'text-white' : 'text-[#111113]';
  const bodyTextCls = isDark ? 'text-[#F5F5F7]' : 'text-[#1C1C1E]';
  const mutedTextCls = isDark ? 'text-[#8E8E93]' : 'text-[#6B7280]';
  const valueTextCls = isDark ? 'text-[#E5E5EA]' : 'text-[#3C3C43]';
  const backBtnCls = isDark
    ? 'bg-[#1C1C1F] border border-white/[0.09] text-white hover:bg-[#26262A]'
    : 'bg-white border border-black/[0.08] text-[#111113] hover:bg-[#F2F2F7] shadow-[0_1px_2px_rgba(0,0,0,0.04)]';
  const pillBtnCls = isDark
    ? 'bg-[#262629] text-white hover:bg-[#313136] border border-white/[0.06]'
    : 'bg-[#F2F2F7] text-[#111113] hover:bg-[#E5E5EA] border border-black/[0.05]';
  const fieldInputCls = isDark
    ? 'w-full rounded-xl bg-[#1E1E21] border border-white/[0.09] px-3.5 py-2.5 text-[14.5px] text-white placeholder:text-[#71717A] focus:border-[#0088FF] focus:outline-none transition-colors'
    : 'w-full rounded-xl bg-[#F5F5F7] border border-black/[0.08] px-3.5 py-2.5 text-[14.5px] text-[#111113] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:outline-none transition-colors';
  const rowHoverCls = isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-black/[0.02]';
  const sheetBgCls = isDark
    ? 'bg-[#18181B] border border-white/[0.1] text-white'
    : 'bg-white border border-black/[0.08] text-[#111113] shadow-2xl';

  const statusText =
    saveState === 'saving'
      ? 'Saving changes…'
      : saveState === 'saved'
        ? 'All changes saved.'
        : 'Changes save automatically.';

  const socialFields: Array<{
    key: 'website' | 'instagram' | 'youtube' | 'github';
    icon: React.ElementType;
    label: string;
    value: string;
    set: (v: string) => void;
    placeholder: string;
    isProOnly?: boolean;
  }> = [
    { key: 'website', icon: Globe, label: 'Website', value: website, set: setWebsite, placeholder: 'https://yourwebsite.com' },
    {
      key: 'instagram',
      icon: Instagram,
      label: 'Instagram',
      value: instagram,
      set: setInstagram,
      placeholder: 'https://instagram.com/username',
      isProOnly: !entitlements.canUseSocialLinks,
    },
    {
      key: 'youtube',
      icon: Youtube,
      label: 'YouTube',
      value: youtube,
      set: setYoutube,
      placeholder: 'https://youtube.com/@yourchannel',
      isProOnly: !entitlements.canUseSocialLinks,
    },
    { key: 'github', icon: Github, label: 'GitHub', value: github, set: setGithub, placeholder: 'https://github.com/username' },
  ];

  return (
    <div className="mx-auto w-full max-w-[520px] pb-28 lg:pb-12">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoChange}
        data-testid="avatar-file-input"
        className="hidden"
      />

      {/* Interactive Avatar Cropper */}
      {pendingAvatarFile && (
        <AvatarCropModal
          file={pendingAvatarFile}
          onCancel={() => setPendingAvatarFile(null)}
          onConfirm={handleAvatarCropConfirm}
        />
      )}

      {/* Top Navigation Bar matching screenshot */}
      <div className="mb-6 flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => {
            if (view === 'public') {
              setView('account');
            } else {
              goBack('/dashboard');
            }
          }}
          aria-label={view === 'public' ? 'Back to Account' : 'Go back'}
          data-testid="close-edit-profile-btn"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${backBtnCls}`}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </button>

        <h1 className={`text-[17px] font-semibold tracking-[-0.015em] ${titleTextCls}`}>
          {view === 'account' ? 'Account' : 'Public profile'}
        </h1>

        <div className="w-10 shrink-0" aria-hidden="true" />
      </div>

      {/* Inline Error Banner */}
      {error && (
        <div
          role="alert"
          className={`mb-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] ${
            isDark
              ? 'border-[#FF453A]/30 bg-[#FF453A]/12 text-[#FF8A80]'
              : 'border-[#FF3B30]/25 bg-[#FF3B30]/10 text-[#C81E1E]'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF453A]" aria-hidden="true" />
          <span className="flex-1 leading-snug">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {view === 'account' ? (
          <motion.div
            key="view-account"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            data-testid="edit-profile-form"
          >
            {/* Section Eyebrow */}
            <p className={`mb-2.5 px-4 text-[13.5px] font-medium ${mutedTextCls}`}>
              Your profile
            </p>

            {/* Grouped Card 1: Profile picture, Full name, Email, Username */}
            <section className={`overflow-hidden rounded-[22px] ${cardCls}`}>
              {/* Row 1: Profile picture */}
              <div className={`px-4 py-3.5 ${uploading ? 'pb-3' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className={`text-[15.5px] font-medium ${bodyTextCls}`}>
                    Profile picture
                  </span>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setShowPhotoMenu(true)}
                      data-testid="change-avatar-btn"
                      className={`inline-flex h-9 items-center justify-center rounded-full px-4 text-[14px] font-medium transition-colors disabled:opacity-50 cursor-pointer ${pillBtnCls}`}
                    >
                      {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        'Change'
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setShowPhotoMenu(true)}
                      aria-label="Profile picture options"
                      className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-black/[0.08] dark:ring-white/[0.14] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
                    >
                      {showAvatarImage ? (
                        <img
                          src={resolvedAvatarUrl}
                          alt={fullName || 'Profile picture'}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarLoadError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#2563EB] text-[13px] font-semibold text-white">
                          {getInitials(fullName || previewHandle || 'U')}
                        </div>
                      )}
                    </button>
                  </div>
                </div>

                {up.active && (
                  <UploadProgressBar
                    active={up.active}
                    pct={up.pct}
                    label={up.label}
                    fileName={up.fileName}
                    status={up.status}
                    className="mt-3"
                  />
                )}
              </div>

              <div className={`mx-4 border-t ${dividerCls}`} />

              {/* Row 2: Full name */}
              {editingField === 'fullName' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void commitFullName();
                  }}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <label
                    htmlFor="profile-full-name"
                    className={`shrink-0 text-[15.5px] font-medium ${bodyTextCls}`}
                  >
                    Full name
                  </label>
                  <input
                    ref={fullNameInputRef}
                    id="profile-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onBlur={() => void commitFullName()}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setFullName(latestProfileRef.current.business_name || '');
                        setEditingField(null);
                      }
                    }}
                    placeholder="Your name"
                    className={`min-w-0 flex-1 bg-transparent text-right text-[15.5px] focus:outline-none ${titleTextCls}`}
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingField('fullName')}
                  className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors cursor-pointer ${rowHoverCls}`}
                >
                  <span className={`shrink-0 text-[15.5px] font-medium ${bodyTextCls}`}>
                    Full name
                  </span>
                  <span className={`truncate text-[15.5px] ${valueTextCls}`}>
                    {fullName.trim() || 'Add name'}
                  </span>
                </button>
              )}

              <div className={`mx-4 border-t ${dividerCls}`} />

              {/* Row 3: Email */}
              <button
                type="button"
                onClick={() => setShowEmailSheet(true)}
                className={`flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors cursor-pointer ${rowHoverCls}`}
              >
                <span className={`shrink-0 text-[15.5px] font-medium ${bodyTextCls}`}>
                  Email
                </span>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className={`truncate text-[15px] ${valueTextCls}`}>
                    {email || 'No email'}
                  </span>
                  <ChevronRight className={`h-4 w-4 shrink-0 ${mutedTextCls}`} aria-hidden="true" />
                </span>
              </button>

              <div className={`mx-4 border-t ${dividerCls}`} />

              {/* Row 4: Username */}
              <div>
                {editingField === 'username' ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commitUsername();
                    }}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 shrink-0">
                      <label
                        htmlFor="profile-username-input"
                        className={`block text-[15.5px] font-medium ${bodyTextCls}`}
                      >
                        Username
                      </label>
                      {username.trim().length === 0 && (
                        <p className="mt-0.5 text-[13px] font-medium text-[#FF453A]">
                          Username is required
                        </p>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                      {username.trim().length > 0 && usernameState === 'checking' && (
                        <Loader2 className={`h-3.5 w-3.5 shrink-0 animate-spin ${mutedTextCls}`} />
                      )}
                      {username.trim().length > 0 && usernameState === 'available' && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#34C759]" strokeWidth={2.5} />
                      )}
                      {username.trim().length > 0 &&
                        (usernameState === 'taken' || usernameState === 'invalid') && (
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#FF453A]" />
                        )}
                      <input
                        ref={usernameInputRef}
                        id="profile-username-input"
                        type="text"
                        value={username}
                        onChange={(e) => {
                          usernameTouchedRef.current = true;
                          const next = sanitizeAccountUsernameInput(e.target.value);
                          setUsername(next);
                          if (next.trim().length > 0) {
                            setError(null);
                          }
                        }}
                        onBlur={() => {
                          if (usernameSuggestions.length === 0) {
                            void commitUsername();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            usernameTouchedRef.current = false;
                            setUsername(savedUsername);
                            setUsernameSuggestions([]);
                            setEditingField(null);
                            setError(null);
                          }
                        }}
                        placeholder=""
                        autoComplete="username"
                        spellCheck={false}
                        className={`min-w-0 flex-1 bg-transparent text-right text-[15.5px] focus:outline-none ${titleTextCls}`}
                      />
                      {username.trim().length === 0 && (
                        <X
                          className="h-3.5 w-3.5 shrink-0 text-[#FF453A]"
                          strokeWidth={2.25}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingField('username')}
                    className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors cursor-pointer ${rowHoverCls}`}
                  >
                    <span className={`shrink-0 text-[15.5px] font-medium ${bodyTextCls}`}>
                      Username
                    </span>
                    <span className={`truncate text-[15.5px] ${valueTextCls}`}>
                      {previewHandle || 'Set username'}
                    </span>
                  </button>
                )}

                {editingField === 'username' &&
                  usernameFeedback &&
                  (usernameState === 'taken' || usernameState === 'invalid' || usernameState === 'error') && (
                    <div className="px-4 pb-3 text-right">
                      <p className="text-[12px] font-medium text-[#FF453A]">{usernameFeedback}</p>
                      {usernameSuggestions.length > 0 && usernameState === 'taken' && (
                        <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                          {usernameSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                usernameTouchedRef.current = true;
                                setUsername(sug);
                                void commitUsername(sug);
                              }}
                              className="rounded-full bg-[#0088FF]/15 px-2.5 py-1 text-[12px] font-medium text-[#0088FF] hover:bg-[#0088FF]/25 cursor-pointer"
                            >
                              @{sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </section>

            {/* Helper Caption 1 */}
            <p className={`mt-2.5 px-4 text-[13px] ${mutedTextCls}`}>
              {saveState === 'saving' && (
                <Loader2 className="mr-1.5 inline h-3 w-3 animate-spin align-[-1px]" aria-hidden="true" />
              )}
              {saveState === 'saved' && (
                <Check className="mr-1 inline h-3.5 w-3.5 align-[-2px] text-[#34C759]" aria-hidden="true" />
              )}
              <span>{statusText}</span>
            </p>

            {/* Grouped Card 2: Public profile */}
            <section className={`mt-7 overflow-hidden rounded-[22px] ${cardCls}`}>
              <button
                type="button"
                onClick={() => setView('public')}
                className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors cursor-pointer ${rowHoverCls}`}
              >
                <div className="min-w-0">
                  <p className={`text-[15.5px] font-medium leading-snug ${bodyTextCls}`}>
                    Public profile
                  </p>
                  <p className={`mt-0.5 text-[13.5px] leading-snug ${mutedTextCls}`}>
                    Bio, links and work
                  </p>
                </div>

                <span className="flex shrink-0 items-center gap-1.5">
                  <span className={`text-[14px] ${mutedTextCls}`}>
                    {previewHandle ? `linkos.app/${previewHandle}` : 'Set up'}
                  </span>
                  <ChevronRight className={`h-4 w-4 ${mutedTextCls}`} aria-hidden="true" />
                </span>
              </button>
            </section>

            {/* Helper Caption 2 */}
            <p className={`mt-2.5 px-4 text-[13px] leading-[1.45] ${mutedTextCls}`}>
              What people see on your public page. Your name, picture and username come from above.
            </p>

            {/* Grouped Card 3: Delete account */}
            <section className={`mt-7 overflow-hidden rounded-[22px] ${cardCls}`}>
              <Link
                to="/dashboard/delete-account"
                className={`flex w-full items-center px-4 py-4 text-[15.5px] font-medium transition-colors ${
                  isDark ? 'text-[#FF6B63] hover:bg-[#FF453A]/[0.06]' : 'text-[#DC2626] hover:bg-[#FF3B30]/[0.05]'
                }`}
              >
                Delete account
              </Link>
            </section>
          </motion.div>
        ) : (
          <motion.div
            key="view-public"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {/* Live Page Shortcut */}
            {previewHandle && (
              <section className={`overflow-hidden rounded-[22px] ${cardCls}`}>
                <Link
                  to={`/${previewHandle}`}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 transition-colors ${rowHoverCls}`}
                >
                  <div className="min-w-0">
                    <p className={`text-[15px] font-medium ${bodyTextCls}`}>View live page</p>
                    <p className={`truncate text-[13px] ${mutedTextCls}`}>
                      linkos.app/{previewHandle}
                    </p>
                  </div>
                  <ExternalLink className={`h-4 w-4 shrink-0 ${mutedTextCls}`} aria-hidden="true" />
                </Link>
              </section>
            )}

            {/* About / Bio / Role / Contact */}
            <div>
              <p className={`mb-2.5 px-4 text-[13.5px] font-medium ${mutedTextCls}`}>
                About you
              </p>
              <section className={`space-y-4 rounded-[22px] p-4 ${cardCls}`}>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="profile-bio-input" className={`text-[13.5px] font-medium ${bodyTextCls}`}>
                      Bio
                    </label>
                    <span className={`text-[12px] tabular-nums ${bio.length >= BIO_MAX_LENGTH ? 'text-[#FF9500]' : mutedTextCls}`}>
                      {bio.length}/{BIO_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="profile-bio-input"
                    rows={3}
                    maxLength={BIO_MAX_LENGTH}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    onBlur={() => void persistProfileFields()}
                    placeholder="Write a short bio about yourself or your business…"
                    className={`${fieldInputCls} resize-none leading-relaxed`}
                  />
                </div>

                <div>
                  <span className={`mb-2 block text-[13.5px] font-medium ${bodyTextCls}`}>
                    Role
                  </span>
                  <fieldset className="flex flex-wrap gap-2 border-0 p-0 m-0" aria-label="Select your role">
                    {ROLES.map((item) => {
                      const active = role === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const nextRole = active ? '' : item;
                            setRole(nextRole);
                            void persistProfileFields({ role: nextRole });
                          }}
                          className={`inline-flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0088FF] text-white'
                              : isDark
                                ? 'bg-[#222226] text-[#D4D4D8] hover:bg-[#2C2C31]'
                                : 'bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />}
                          {item}
                        </button>
                      );
                    })}
                  </fieldset>
                </div>

                <div>
                  <label htmlFor="profile-phone-input" className={`mb-1.5 block text-[13.5px] font-medium ${bodyTextCls}`}>
                    Phone
                  </label>
                  <div className="flex items-stretch gap-2">
                    <div className="relative shrink-0">
                      <select
                        aria-label="Country code"
                        value={countryCode}
                        onChange={(e) => void handleCountryChange(e.target.value)}
                        className={`h-full appearance-none rounded-xl border pl-3 pr-7 text-[13.5px] font-medium focus:outline-none cursor-pointer ${
                          isDark
                            ? 'border-white/[0.09] bg-[#1E1E21] text-white'
                            : 'border-black/[0.08] bg-[#F5F5F7] text-[#111113]'
                        }`}
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className={`pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${mutedTextCls}`} />
                    </div>
                    <input
                      id="profile-phone-input"
                      type="tel"
                      value={stripCountryCode(phone)}
                      onChange={(e) => handlePhoneInput(e.target.value)}
                      onBlur={() => void persistProfileFields()}
                      placeholder="98765 43210"
                      className={`${fieldInputCls} flex-1 min-w-0`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-location-input" className={`mb-1.5 block text-[13.5px] font-medium ${bodyTextCls}`}>
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedTextCls}`} />
                    <input
                      id="profile-location-input"
                      type="text"
                      value={userLocation}
                      onChange={(e) => setUserLocation(e.target.value)}
                      onBlur={() => void persistProfileFields()}
                      placeholder="City, State, Country"
                      className={`${fieldInputCls} pl-10`}
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Social & Web Links */}
            <div>
              <p className={`mb-2.5 px-4 text-[13.5px] font-medium ${mutedTextCls}`}>
                Links
              </p>
              <section className={`divide-y rounded-[22px] ${cardCls} ${isDark ? 'divide-white/[0.08]' : 'divide-black/[0.06]'}`}>
                {socialFields.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.key} className="flex items-center gap-3 px-4 py-3">
                      <Icon className={`h-4 w-4 shrink-0 ${mutedTextCls}`} aria-hidden="true" />
                      <label htmlFor={`social-${item.key}`} className="sr-only">
                        {item.label}
                      </label>
                      <input
                        id={`social-${item.key}`}
                        type="url"
                        value={item.value}
                        onChange={(e) => item.set(e.target.value)}
                        onBlur={() => void persistProfileFields()}
                        placeholder={item.placeholder}
                        className={`min-w-0 flex-1 bg-transparent text-[14.5px] focus:outline-none ${
                          isDark ? 'text-white placeholder:text-[#63636B]' : 'text-[#111113] placeholder:text-[#8E8E93]'
                        }`}
                      />
                      {item.isProOnly && (
                        <span className="shrink-0 rounded-full bg-[#FF9500]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FF9500]">
                          Pro
                        </span>
                      )}
                      {item.value && (
                        <button
                          type="button"
                          onClick={() => {
                            item.set('');
                            void persistProfileFields({ [item.key]: '' });
                          }}
                          aria-label={`Clear ${item.label}`}
                          className={`shrink-0 rounded-full p-1 cursor-pointer ${mutedTextCls}`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
              <p className={`mt-2.5 px-4 text-[13px] ${mutedTextCls}`}>
                {statusText}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Action Sheet */}
      <AnimatePresence>
        {showPhotoMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowPhotoMenu(false)}
            className="fixed inset-0 z-[120] flex items-end justify-center bg-black/55 p-4 backdrop-blur-xs sm:items-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[360px] overflow-hidden rounded-[22px] ${sheetBgCls}`}
            >
              <button
                type="button"
                onClick={() => {
                  setShowPhotoMenu(false);
                  setShowAvatarPicker(true);
                }}
                data-testid="choose-jonna-avatar-btn"
                className={`flex w-full items-center gap-3 px-5 py-4 text-left text-[15px] font-medium transition-colors cursor-pointer ${rowHoverCls}`}
              >
                <Smile className="h-4.5 w-4.5 text-[#0088FF]" aria-hidden="true" />
                <span>Choose avatar</span>
              </button>
              <div className={`border-t ${dividerCls}`} />
              <button
                type="button"
                onClick={() => {
                  setShowPhotoMenu(false);
                  fileInputRef.current?.click();
                }}
                className={`flex w-full items-center gap-3 px-5 py-4 text-left text-[15px] font-medium transition-colors cursor-pointer ${rowHoverCls}`}
              >
                <Camera className="h-4.5 w-4.5 text-[#0088FF]" aria-hidden="true" />
                <span>Upload new photo</span>
              </button>
              {hasCustomUploadedPhoto && (
                <>
                  <div className={`border-t ${dividerCls}`} />
                  <button
                    type="button"
                    onClick={() => void handleRemoveAvatar()}
                    className={`flex w-full items-center gap-3 px-5 py-4 text-left text-[15px] font-medium transition-colors cursor-pointer ${
                      isDark ? 'text-[#FF6B63] hover:bg-[#FF453A]/[0.08]' : 'text-[#DC2626] hover:bg-[#FF3B30]/[0.05]'
                    }`}
                  >
                    <Trash2 className="h-4.5 w-4.5" aria-hidden="true" />
                    <span>Remove custom photo</span>
                  </button>
                </>
              )}
              <div className={`border-t ${dividerCls}`} />
              <button
                type="button"
                onClick={() => setShowPhotoMenu(false)}
                className={`w-full px-5 py-3.5 text-center text-[15px] font-medium transition-colors cursor-pointer ${mutedTextCls} ${rowHoverCls}`}
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Jonna Kids Avatar Picker Sheet */}
      <AnimatePresence>
        {showAvatarPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowAvatarPicker(false)}
            className="fixed inset-0 z-[125] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-picker-title"
            data-testid="jonna-avatar-picker"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[440px] rounded-t-[26px] sm:rounded-[26px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${sheetBgCls}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 id="avatar-picker-title" className={`d21-display text-[18px] font-semibold tracking-[-0.02em] ${titleTextCls}`}>
                    Choose an avatar
                  </h2>
                  <p className={`mt-0.5 text-[12.5px] ${mutedTextCls}`}>
                    Tap any Jonna Kids avatar to update your profile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(false)}
                  aria-label="Close avatar picker"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${pillBtnCls}`}
                >
                  <X className="h-4.5 w-4.5" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </div>

              <div className="grid max-h-[52vh] grid-cols-4 gap-3 overflow-y-auto p-1.5">
                {JONNA_AVATARS.map((preset) => {
                  const selected = resolvedAvatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void handleSelectPresetAvatar(preset.url)}
                      aria-label={`Select ${preset.label} avatar`}
                      aria-pressed={selected}
                      data-testid={`avatar-option-${preset.id}`}
                      className={`group relative aspect-square overflow-hidden rounded-full transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2] ${
                        selected
                          ? 'ring-[3px] ring-[#2b8cf2] ring-offset-2 ring-offset-white dark:ring-offset-[#18181B]'
                          : 'ring-1 ring-black/[0.08] dark:ring-white/[0.12] hover:scale-[1.04]'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#2b8cf2] text-white shadow-sm ring-2 ring-white dark:ring-[#18181B]"
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Email Detail / Security Sheet */}
      <AnimatePresence>
        {showEmailSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowEmailSheet(false)}
            className="fixed inset-0 z-[120] flex items-end justify-center bg-black/55 p-4 backdrop-blur-xs sm:items-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[380px] rounded-[22px] p-5 ${sheetBgCls}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Lock className={`h-4.5 w-4.5 ${mutedTextCls}`} aria-hidden="true" />
                  <h2 className="text-[16px] font-semibold">Email address</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEmailSheet(false)}
                  aria-label="Close"
                  className={`rounded-full p-1 cursor-pointer ${mutedTextCls}`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className={`mt-3 rounded-xl border px-3.5 py-2.5 text-[14.5px] ${isDark ? 'border-white/[0.08] bg-white/[0.04] text-white' : 'border-black/[0.06] bg-[#F5F5F7] text-[#111113]'}`}>
                {email || 'No email linked'}
              </p>
              <p className={`mt-2.5 text-[13px] leading-relaxed ${mutedTextCls}`}>
                This email is linked to your Linkos sign-in and cannot be changed here. Need to update your password?
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={sendingReset || !email}
                  onClick={() => void handleSendPasswordReset()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0088FF] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0077E6] disabled:opacity-50 cursor-pointer"
                >
                  {sendingReset && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Send password reset link</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEmailSheet(false)}
                  className={`h-10 w-full rounded-full text-[14px] font-medium transition-colors cursor-pointer ${pillBtnCls}`}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
