import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  Github,
  Globe,
  Instagram,
  Loader2,
  Lock,
  MapPin,
  RotateCcw,
  Trash2,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  extractMetadataUsername,
  normalizeAccountUsername,
  sanitizeAccountUsernameInput,
  validateAccountUsername,
} from '../../lib/accountUsername';
import {
  isProfileDraftDirty,
  shouldPersistAccountUsername,
  type ProfileDraft,
} from '../../lib/editProfileState';
import { useAccountUsernameAvailability } from '../../hooks/useAccountUsernameAvailability';
import { useSmartBack } from '../../hooks/useSmartBack';
import { iosToast } from '../../lib/iosToastStore';
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { AvatarCropModal } from '../../components/common/AvatarCropModal';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { getMaxRawImageBytes } from '../../lib/imageConvert';
import { validateAvatarCandidate } from '../../lib/avatarCropMath';
import { usePlanEntitlements } from '../../lib/planLimits';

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

const inputCls =
  'w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] dark:text-white bg-white/90 dark:bg-[#2C2C2E] focus:bg-white dark:focus:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-[#3A3A3C] rounded-xl placeholder:text-[#8E8E93] focus:ring-2 focus:ring-[#007AFF]/20 focus:border-[#007AFF] outline-none transition-colors';
const labelCls = 'block text-[13px] font-semibold text-[#3C3C43] dark:text-[#E5E5EA] mb-1.5';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildDraftFromProfile(profile: Profile, resolvedUsername: string): ProfileDraft {
  const loc = [profile.city, profile.state, profile.country].filter(Boolean).join(', ');
  return {
    fullName: profile.business_name || '',
    username: resolvedUsername,
    phone: profile.phone || '',
    bio: profile.bio || '',
    role: profile.role || '',
    website: profile.website || '',
    userLocation: loc,
    github: profile.github || '',
    instagram: profile.instagram || '',
    youtube: profile.youtube || '',
    avatarUrl: profile.avatar_url || '',
  };
}

export const EditProfilePage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();

  if (!profile) return null;
  return <EditProfileForm key={profile.id} profile={profile} setProfile={setProfile} />;
};

const EditProfileForm: React.FC<{
  profile: Profile;
  setProfile: (p: Profile) => void;
}> = ({ profile, setProfile }) => {
  const { entitlements } = usePlanEntitlements(profile);
  const goBack = useSmartBack('/dashboard');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const usernameTouchedRef = useRef(false);

  const initialUsername = normalizeAccountUsername(
    profile.account_username || StorageService.getActiveUser()?.username || profile.username || '',
  );
  const initialSavedUsername = normalizeAccountUsername(
    profile.account_username || StorageService.getActiveUser()?.username || '',
  );

  const [baseline, setBaseline] = useState<ProfileDraft>(() =>
    buildDraftFromProfile(profile, initialUsername),
  );

  const [fullName, setFullName] = useState(baseline.fullName);
  const [username, setUsername] = useState(baseline.username);
  const [savedUsername, setSavedUsername] = useState(initialSavedUsername);
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [email] = useState(profile.email || '');
  const [phone, setPhone] = useState(baseline.phone);
  const [bio, setBio] = useState(baseline.bio);
  const [role, setRole] = useState(baseline.role);
  const [website, setWebsite] = useState(baseline.website);
  const [userLocation, setUserLocation] = useState(baseline.userLocation);
  const [github, setGithub] = useState(baseline.github);
  const [instagram, setInstagram] = useState(baseline.instagram);
  const [youtube, setYoutube] = useState(baseline.youtube);
  const [avatarUrl, setAvatarUrl] = useState(baseline.avatarUrl);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const [countryCode, setCountryCode] = useState(() => {
    const match = (baseline.phone || '').match(/^(\+\d{1,3})/);
    return match ? match[1] : '+91';
  });
  const [saving, setSaving] = useState(false);
  const up = useUploadProgress();
  const uploading = up.active;
  const [error, setError] = useState<string | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarUrl]);

  const currentDraft: ProfileDraft = useMemo(
    () => ({
      fullName,
      username,
      phone,
      bio,
      role,
      website,
      userLocation,
      github,
      instagram,
      youtube,
      avatarUrl,
    }),
    [fullName, username, phone, bio, role, website, userLocation, github, instagram, youtube, avatarUrl],
  );

  const isDirty = useMemo(
    () => isProfileDraftDirty(currentDraft, baseline),
    [currentDraft, baseline],
  );

  const usernameAvailability = useAccountUsernameAvailability(username, {
    enabled: true,
    currentUsername: savedUsername,
  });
  const usernameState = usernameAvailability.status;
  const usernameFeedback =
    usernameState === 'taken'
      ? 'This username is already taken.'
      : usernameAvailability.message;

  const needsUsernamePersistence = shouldPersistAccountUsername({
    nextUsername: username,
    savedUsername,
  });

  // Hydrate authoritative account username from Supabase user_profiles / auth metadata on mount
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
          setBaseline((prev) => ({ ...prev, username: authoritative }));
          if (!usernameTouchedRef.current) {
            setUsername(authoritative);
          }
          const active = StorageService.getActiveUser();
          if (active && active.id === profile.user_id && active.username !== authoritative) {
            StorageService.setActiveUser({ ...active, username: authoritative });
          }
        }
      } catch {
        // Keep initial state if offline
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile.user_id]);

  // Fetch alternative suggestions when chosen username is taken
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

  const stripCode = (value: string) => value.replace(/^(\+\d{1,3})\s?/, '').trim();

  const handleCountryChange = (code: string) => {
    setCountryCode(code);
    const localNum = stripCode(phone);
    setPhone(localNum ? `${code} ${localNum}` : '');
  };

  const handlePhoneChange = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setPhone('');
      return;
    }
    setPhone(trimmed.startsWith('+') ? trimmed : `${countryCode} ${trimmed}`.trim());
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
    setError(null);
    try {
      const url = await up.run('Uploading photo…', (report) =>
        StorageService.uploadImage(croppedFile, 'avatars', report),
      );
      setAvatarUrl(url);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo.');
    }
  };

  const applyDraft = (draft: ProfileDraft) => {
    setFullName(draft.fullName);
    setUsername(draft.username);
    setPhone(draft.phone);
    setBio(draft.bio);
    setRole(draft.role);
    setWebsite(draft.website);
    setUserLocation(draft.userLocation);
    setGithub(draft.github);
    setInstagram(draft.instagram);
    setYoutube(draft.youtube);
    setAvatarUrl(draft.avatarUrl);
    const match = draft.phone.match(/^(\+\d{1,3})/);
    setCountryCode(match ? match[1] : '+91');
  };

  const handleReset = () => {
    applyDraft(baseline);
    usernameTouchedRef.current = false;
    setUsernameSuggestions([]);
    setError(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isDirty || saving || uploading) return;

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    const usernameCheck = validateAccountUsername(username);
    if (!usernameCheck.ok) {
      setError(usernameCheck.error);
      return;
    }

    const mustUpdateUsername = shouldPersistAccountUsername({
      nextUsername: usernameCheck.clean,
      savedUsername,
    });

    if (mustUpdateUsername && usernameState !== 'available') {
      setError(
        usernameState === 'taken'
          ? 'This username is already taken. Please choose another one.'
          : usernameState === 'error'
            ? usernameFeedback || 'Could not check this username. Please try again.'
            : 'Please wait for the username availability check to finish.',
      );
      return;
    }

    setError(null);
    setSaving(true);
    let usernameUpdated = false;
    let persistedUsername = savedUsername || usernameCheck.clean;
    try {
      if (mustUpdateUsername) {
        persistedUsername = await StorageService.updateAccountUsername(
          profile.user_id,
          usernameCheck.clean,
          {
            currentUsername: savedUsername,
            ownProfileUsername: profile.username,
            displayName: fullName.trim(),
            email: email.trim(),
          },
        );
        usernameUpdated = true;
        setSavedUsername(persistedUsername);
        setUsername(persistedUsername);
        setUsernameSuggestions([]);
      }

      const parts = userLocation.split(',').map((s) => s.trim());
      const updated: Profile = {
        ...profile,
        business_name: fullName.trim(),
        account_username: persistedUsername,
        email: email.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        role: role.trim(),
        website: website.trim(),
        github: github.trim(),
        instagram: instagram.trim(),
        youtube: youtube.trim(),
        avatar_url: avatarUrl,
        city: parts[0] || '',
        state: parts[1] || '',
        country: parts[2] || profile.country || 'India',
        updated_at: new Date().toISOString(),
      };

      const savedProfile = await StorageService.saveProfile(updated);
      setProfile({ ...savedProfile, account_username: persistedUsername });

      const skippedFields: string[] = [];
      if (!entitlements.canUseSocialLinks) {
        if (instagram.trim() !== baseline.instagram.trim()) skippedFields.push('Instagram');
        if (youtube.trim() !== baseline.youtube.trim()) skippedFields.push('YouTube');
      }

      const nextBaseline: ProfileDraft = {
        fullName: fullName.trim(),
        username: persistedUsername,
        phone: phone.trim(),
        bio: bio.trim(),
        role: role.trim(),
        website: website.trim(),
        userLocation: userLocation.trim(),
        github: github.trim(),
        instagram: savedProfile.instagram ?? baseline.instagram,
        youtube: savedProfile.youtube ?? baseline.youtube,
        avatarUrl,
      };
      setBaseline(nextBaseline);
      if (skippedFields.length > 0) {
        setInstagram(nextBaseline.instagram);
        setYoutube(nextBaseline.youtube);
        iosToast.error(
          'Some fields require Pro',
          `Other updates were saved, but ${skippedFields.join(', ')} could not be changed on the ${entitlements.planName} plan.`,
        );
        setError(
          `Saved your account details, but ${skippedFields.join(' and ')} require the Pro plan to update.`,
        );
        return;
      }

      usernameTouchedRef.current = false;
      iosToast.saved('Profile saved', 'Your profile updates are now live.');
      // Automatically close Edit Profile and return to the previous page
      goBack('/dashboard');
    } catch (err: any) {
      const msg = err?.message || 'Failed to save profile.';
      if (usernameUpdated) {
        setBaseline((prev) => ({ ...prev, username: persistedUsername }));
        setError(`Username updated to @${persistedUsername}, but saving other profile fields failed: ${msg}`);
        iosToast.error('Partial Save', `Username updated to @${persistedUsername}, but profile save failed.`);
      } else {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const previewHandle = normalizeAccountUsername(username) || savedUsername;
  const showAvatarImage = Boolean(avatarUrl && !avatarLoadError);

  const socialFields: {
    key: 'website' | 'instagram' | 'youtube' | 'github';
    icon: React.ElementType;
    color: IosIconColor;
    label: string;
    value: string;
    set: (v: string) => void;
    placeholder: string;
  }[] = [
    { key: 'website', icon: Globe, color: 'teal', label: 'Website', value: website, set: setWebsite, placeholder: 'https://yourwebsite.com' },
    { key: 'instagram', icon: Instagram, color: 'purple', label: 'Instagram', value: instagram, set: setInstagram, placeholder: 'https://instagram.com/username' },
    { key: 'youtube', icon: Youtube, color: 'red', label: 'YouTube', value: youtube, set: setYoutube, placeholder: 'https://youtube.com/@yourchannel' },
    { key: 'github', icon: Github, color: 'gray', label: 'GitHub', value: github, set: setGithub, placeholder: 'https://github.com/username' },
  ];

  const linkedSocialCount = socialFields.filter((item) => Boolean(item.value.trim())).length;

  const canSave =
    isDirty &&
    !saving &&
    !uploading &&
    Boolean(fullName.trim()) &&
    (!needsUsernamePersistence || usernameState === 'available');

  return (
    <div className="max-w-3xl space-y-5 pb-28 lg:pb-10">
      <ScrollReveal direction="down" distance={20} amount={0.05} margin="0px 0px 0px 0px">
        <form onSubmit={handleSave} className="space-y-5" data-testid="edit-profile-form">
          {/* 1. Sticky Top Action Bar (Back/Close + Title + Top Save) */}
          <div
            data-testid="edit-profile-topbar"
            className="sticky top-[62px] lg:top-[68px] z-20 rounded-[20px] bg-white/92 dark:bg-[#1C1C1E]/92 backdrop-blur-xl border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-[0_4px_20px_rgba(15,23,42,0.05)] px-3.5 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => goBack('/dashboard')}
                aria-label="Close Edit Profile"
                data-testid="close-edit-profile-btn"
                className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-[#E5E5EA] dark:border-[#3A3A3C] flex items-center justify-center text-[#1C1C1E] dark:text-white shrink-0 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <h1 className="text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] text-[#111827] dark:text-white leading-tight truncate">
                  Edit Profile
                </h1>
                <p
                  className={`text-[12px] sm:text-[12.5px] leading-snug truncate ${
                    isDirty ? 'font-medium text-[#B45309] dark:text-[#FBBF24]' : 'text-[#6B7280] dark:text-[#98989D]'
                  }`}
                >
                  {saving
                    ? 'Saving changes…'
                    : isDirty
                      ? 'Unsaved changes · Tap Save to finish'
                      : previewHandle
                        ? `@${previewHandle} · Account details`
                        : 'Account details & social links'}
                </p>
              </div>
            </div>

            {/* Right Top Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {isDirty && !saving && (
                <button
                  type="button"
                  onClick={handleReset}
                  data-testid="reset-profile-btn"
                  aria-label="Discard unsaved changes"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#3C3C43] dark:text-[#E5E5EA] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#98989D]" />
                  Reset
                </button>
              )}

              <button
                type="submit"
                disabled={!canSave}
                data-testid="save-profile-btn"
                className={`inline-flex items-center justify-center gap-1.5 px-4 h-9 sm:h-10 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  canSave || saving
                    ? 'bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] text-white shadow-sm shadow-[#007AFF]/25 cursor-pointer'
                    : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-[#3A3A3C] text-[#8E8E93] cursor-not-allowed'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-[#FF3B30]/8 border border-[#FF3B30]/20 text-[13.5px] text-[#C81E1E] dark:text-[#FF6961]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF3B30]" />
              <span className="flex-1 font-medium">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="text-[#C81E1E]/70 hover:text-[#C81E1E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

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

          {/* 2. Profile Photo & Identity Card */}
          <section className="rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Change profile photo"
                className="relative group w-[76px] h-[76px] rounded-[22px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 cursor-pointer"
              >
                {showAvatarImage ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || 'Profile photo'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadError(true)}
                    className="w-[76px] h-[76px] rounded-[22px] object-cover ring-1 ring-black/[0.06] bg-[#F2F2F7]"
                  />
                ) : (
                  <div className="w-[76px] h-[76px] rounded-[22px] bg-[#4F46E5] flex items-center justify-center text-white text-[24px] font-bold tracking-[-0.02em] ring-1 ring-black/[0.06]">
                    {getInitials(fullName || previewHandle || 'U')}
                  </div>
                )}
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#007AFF] group-hover:bg-[#0066D6] text-white border-2 border-white dark:border-[#1C1C1E] shadow-sm flex items-center justify-center transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h2 className="text-[17px] font-bold tracking-[-0.015em] text-[#111827] dark:text-white truncate">
                    {fullName.trim() || 'Your Name'}
                  </h2>
                  {previewHandle && (
                    <span className="text-[13px] font-medium text-[#6B7280] dark:text-[#98989D] truncate">
                      @{previewHandle}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-[#E5E5EA] dark:border-[#3A3A3C] text-[#1C1C1E] dark:text-white text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#007AFF]" />
                    {showAvatarImage ? 'Change Photo' : 'Upload Photo'}
                  </button>
                  {showAvatarImage && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      disabled={uploading}
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[#FF3B30]/8 hover:bg-[#FF3B30]/14 text-[#FF3B30] text-[13px] font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <UploadProgressBar
                  active={up.active}
                  pct={up.pct}
                  label={up.label}
                  fileName={up.fileName}
                  status={up.status}
                  className="mt-3"
                />
              </div>
            </div>
          </section>

          {/* 3. Personal Information Card */}
          <section className="rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3 pb-3.5 border-b border-[#F2F2F7] dark:border-[#2C2C2E]">
              <IosIcon icon={User} color="blue" size="row" />
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white">
                  Personal Information
                </h2>
                <p className="text-[12.5px] text-[#6B7280] dark:text-[#98989D]">
                  Your name, account handle, contact details, and bio.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label htmlFor="profile-full-name" className={labelCls}>
                  Full Name <span className="text-[#FF3B30]">*</span>
                </label>
                <input
                  id="profile-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Arjun Mehta"
                  className={inputCls}
                  required
                />
              </div>

              {/* Email (Locked) */}
              <div>
                <label htmlFor="profile-email-locked" className={labelCls}>
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="profile-email-locked"
                    type="email"
                    value={email}
                    readOnly
                    disabled
                    className="w-full px-3.5 py-2.5 pr-9 text-[14px] text-[#6B7280] dark:text-[#98989D] bg-[#F2F2F7] dark:bg-[#2C2C2E]/70 border border-[#E5E5EA] dark:border-[#3A3A3C] rounded-xl cursor-not-allowed"
                  />
                  <Lock className="w-3.5 h-3.5 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Account Handle with crisp high-contrast @ prefix */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="profile-username-input" className="text-[13px] font-semibold text-[#3C3C43] dark:text-[#E5E5EA]">
                  Account Handle <span className="text-[#FF3B30]">*</span>
                </label>
                {usernameState === 'checking' && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6B7280] dark:text-[#98989D]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Checking…
                  </span>
                )}
                {usernameState === 'available' && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#248A3D] dark:text-[#34C759]">
                    <Check className="w-3.5 h-3.5" />
                    {needsUsernamePersistence ? 'Available' : 'Current handle'}
                  </span>
                )}
                {(usernameState === 'taken' || usernameState === 'invalid') && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF3B30]">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {usernameState === 'taken' ? 'Taken' : 'Invalid'}
                  </span>
                )}
              </div>

              <div
                className={`flex items-stretch rounded-xl border overflow-hidden transition-colors bg-white/90 dark:bg-[#2C2C2E] focus-within:bg-white dark:focus-within:bg-[#2C2C2E] focus-within:ring-2 ${
                  usernameState === 'taken' || usernameState === 'invalid'
                    ? 'border-[#FF3B30] focus-within:ring-[#FF3B30]/20'
                    : 'border-[#E5E5EA] dark:border-[#3A3A3C] focus-within:border-[#007AFF] focus-within:ring-[#007AFF]/20'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center px-3.5 bg-[#F2F2F7] dark:bg-[#1C1C1E] border-r border-[#D1D1D6] dark:border-[#3A3A3C] text-[#1C1C1E] dark:text-white font-bold text-[15px] select-none shrink-0"
                >
                  @
                </span>
                <input
                  id="profile-username-input"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    usernameTouchedRef.current = true;
                    setUsername(sanitizeAccountUsernameInput(e.target.value));
                  }}
                  placeholder="yourhandle"
                  autoComplete="username"
                  spellCheck={false}
                  className="flex-1 min-w-0 px-3 py-2.5 text-[14px] font-medium text-[#1C1C1E] dark:text-white bg-transparent placeholder:text-[#8E8E93] outline-none"
                />
              </div>

              {usernameFeedback && (usernameState === 'taken' || usernameState === 'invalid' || usernameState === 'error') ? (
                <p className="mt-1.5 text-[12px] font-medium text-[#FF3B30]">
                  {usernameFeedback}
                </p>
              ) : (
                <p className="mt-1.5 text-[12px] text-[#8E8E93]">
                  3–24 lowercase letters, numbers, or underscores for your @handle. To change your public page URL slug,{' '}
                  <Link to="/dashboard/settings?tab=domains" className="text-[#007AFF] hover:underline font-medium">
                    open Settings
                  </Link>
                  .
                </p>
              )}

              {usernameSuggestions.length > 0 && usernameState === 'taken' && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium text-[#6B7280] dark:text-[#98989D] mr-1">
                    Available:
                  </span>
                  {usernameSuggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => {
                        usernameTouchedRef.current = true;
                        setUsername(sug);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#007AFF]/10 hover:bg-[#007AFF]/18 text-[#007AFF] text-[12px] font-semibold transition-colors cursor-pointer"
                    >
                      @{sug}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Phone with Country Selector */}
              <div>
                <label htmlFor="profile-phone-input" className={labelCls}>
                  Phone Number
                </label>
                <div className="flex items-stretch gap-2">
                  <div className="relative shrink-0">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="h-full appearance-none pl-3 pr-7 py-2.5 text-[13.5px] font-semibold text-[#1C1C1E] dark:text-white bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-[#3A3A3C] rounded-xl focus:border-[#007AFF] outline-none cursor-pointer"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 z-10" />
                  </div>
                  <input
                    id="profile-phone-input"
                    type="tel"
                    value={stripCode(phone)}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="98765 43210"
                    className={`${inputCls} flex-1 min-w-0`}
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label htmlFor="profile-location-input" className={labelCls}>
                  Location
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
                  <input
                    id="profile-location-input"
                    type="text"
                    value={userLocation}
                    onChange={(e) => setUserLocation(e.target.value)}
                    placeholder="City, State, Country"
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
            </div>

            {/* Interactive Role Selector */}
            <div>
              <span className={labelCls}>Role</span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Select your role">
                {ROLES.map((item) => {
                  const active = role === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRole(active ? '' : item)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-xs shadow-[#007AFF]/20'
                          : 'bg-[#F8F9FB] dark:bg-[#2C2C2E] hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] border-[#E5E5EA] dark:border-[#3A3A3C] text-[#3C3C43] dark:text-[#E5E5EA]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bio */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="profile-bio-input" className="text-[13px] font-semibold text-[#3C3C43] dark:text-[#E5E5EA]">
                  Bio
                </label>
                <span
                  className={`text-[12px] font-medium tabular-nums ${
                    bio.length >= BIO_MAX_LENGTH ? 'text-[#FF9500]' : 'text-[#8E8E93]'
                  }`}
                >
                  {bio.length}/{BIO_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="profile-bio-input"
                rows={3}
                maxLength={BIO_MAX_LENGTH}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a short bio about yourself or your business…"
                className={`${inputCls} resize-none leading-relaxed`}
              />
            </div>
          </section>

          {/* 4. Social & Web Links Card */}
          <section className="rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#F2F2F7] dark:border-[#2C2C2E]">
              <div className="flex items-center gap-3 min-w-0">
                <IosIcon icon={Globe} color="teal" size="row" />
                <div className="min-w-0">
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white">
                    Social &amp; Web Links
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] dark:text-[#98989D]">
                    Connect your website and social profiles.
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-medium text-[#8E8E93] tabular-nums shrink-0">
                {linkedSocialCount} / {socialFields.length} linked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {socialFields.map((item) => (
                <div key={item.key}>
                  <label htmlFor={`social-${item.key}`} className={labelCls}>
                    {item.label}
                  </label>
                  <div className="flex items-center gap-2.5">
                    <IosIcon icon={item.icon} color={item.color} size="row" className="shrink-0" />
                    <div className="relative flex-1 min-w-0">
                      <input
                        id={`social-${item.key}`}
                        type="url"
                        value={item.value}
                        onChange={(e) => item.set(e.target.value)}
                        placeholder={item.placeholder}
                        className={`${inputCls} ${item.value ? 'pr-8' : ''}`}
                      />
                      {item.value && (
                        <button
                          type="button"
                          onClick={() => item.set('')}
                          aria-label={`Clear ${item.label}`}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </form>
      </ScrollReveal>
    </div>
  );
};
