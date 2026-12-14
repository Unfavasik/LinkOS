import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  Camera,
  Trash2,
  ChevronDown,
  MapPin,
  Github,
  Instagram,
  Youtube,
  Globe,
  Lock,
  Check,
  Loader2,
  User,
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
import { useUploadProgress, UploadProgressBar } from '../../components/UploadProgressBar';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', label: 'India' },
  { code: '+880', flag: '🇧🇩', label: 'Bangladesh' },
  { code: '+1', flag: '🇺🇸', label: 'USA' },
  { code: '+44', flag: '🇬🇧', label: 'UK' },
  { code: '+971', flag: '🇦🇪', label: 'UAE' },
  { code: '+966', flag: '🇸🇦', label: 'Saudi Arabia' },
];

const ROLES = ['Student', 'Business Owner', 'Freelancer', 'Creator', 'Shop Owner', 'Other'];

const inputCls =
  'w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] bg-white border border-[#E5E5EA] rounded-xl placeholder:text-[#8E8E93] focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-none transition-colors';
const labelCls = 'block text-[13px] font-medium text-[#3C3C43] mb-1.5';

export const EditProfilePage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();

  if (!profile) return null;
  return <EditProfileForm key={profile.id} profile={profile} setProfile={setProfile} />;
};

type UsernameCheckState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const EditProfileForm: React.FC<{
  profile: Profile;
  setProfile: (p: Profile) => void;
}> = ({ profile, setProfile }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const usernameTouchedRef = useRef(false);

  const location = [profile.city, profile.state, profile.country].filter(Boolean).join(', ');
  const initialUsername = normalizeAccountUsername(
    profile.account_username || StorageService.getActiveUser()?.username || profile.username || '',
  );

  const [fullName, setFullName] = useState(profile.business_name || '');
  const [username, setUsername] = useState(initialUsername);
  const [savedUsername, setSavedUsername] = useState(
    normalizeAccountUsername(profile.account_username || StorageService.getActiveUser()?.username || ''),
  );
  const [usernameState, setUsernameState] = useState<UsernameCheckState>('idle');
  const [usernameFeedback, setUsernameFeedback] = useState<string>('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [email] = useState(profile.email || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [role, setRole] = useState(profile.role || '');
  const [website, setWebsite] = useState(profile.website || '');
  const [userLocation, setUserLocation] = useState(location);
  const [github, setGithub] = useState(profile.github || '');
  const [instagram, setInstagram] = useState(profile.instagram || '');
  const [youtube, setYoutube] = useState(profile.youtube || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');

  const [countryCode, setCountryCode] = useState(() => {
    const match = (profile.phone || '').match(/^(\+\d{1,3})/);
    return match ? match[1] : '+91';
  });
  const [saving, setSaving] = useState(false);
  const up = useUploadProgress();
  const uploading = up.active;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hydrate the authoritative account username from Supabase user_profiles / auth metadata on mount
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
        // Keep initial state if offline
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile.user_id]);

  // Live debounced availability check when the user edits their username
  useEffect(() => {
    const clean = normalizeAccountUsername(username);
    if (!username.trim()) {
      setUsernameState('invalid');
      setUsernameFeedback('Username is required.');
      setUsernameSuggestions([]);
      return;
    }

    const validation = validateAccountUsername(username);
    if (!validation.ok) {
      setUsernameState('invalid');
      setUsernameFeedback(validation.error);
      setUsernameSuggestions([]);
      return;
    }

    if (savedUsername && clean === savedUsername) {
      setUsernameState('idle');
      setUsernameFeedback('');
      setUsernameSuggestions([]);
      return;
    }

    let cancelled = false;
    setUsernameState('checking');
    setUsernameFeedback('');
    setUsernameSuggestions([]);

    const timer = window.setTimeout(async () => {
      const available = await StorageService.checkAccountUsernameAvailability(clean, {
        currentUsername: savedUsername,
        ownProfileUsername: profile.username,
      });
      if (cancelled) return;
      if (available) {
        setUsernameState('available');
        setUsernameFeedback('');
        setUsernameSuggestions([]);
      } else {
        setUsernameState('taken');
        setUsernameFeedback('This username is already taken.');
        const suggestions = await StorageService.suggestAvailableAccountUsernames(clean);
        if (!cancelled) setUsernameSuggestions(suggestions);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, savedUsername, profile.username]);

  const stripCode = (value: string) => value.replace(/^(\+\d{1,3})\s?/, '').trim();

  const handleCountryChange = (code: string) => {
    setCountryCode(code);
    setPhone(`${code} ${stripCode(phone)}`.trim());
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value.startsWith('+') ? value : `${countryCode} ${value}`.trim());
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const url = await up.run('Processing photo…', (report) => StorageService.uploadImage(file, 'avatars', report));
      setAvatarUrl(url);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    const usernameCheck = validateAccountUsername(username);
    if (!usernameCheck.ok) {
      setError(usernameCheck.error);
      setUsernameState('invalid');
      setUsernameFeedback(usernameCheck.error);
      return;
    }
    if (usernameState === 'taken') {
      setError('This username is already taken. Please choose another one.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      // Persist account username to Supabase (user_profiles + auth metadata) first
      const persistedUsername = await StorageService.updateAccountUsername(
        profile.user_id,
        usernameCheck.clean,
        {
          currentUsername: savedUsername,
          ownProfileUsername: profile.username,
          displayName: fullName.trim(),
          email: email.trim(),
        },
      );
      setSavedUsername(persistedUsername);
      setUsername(persistedUsername);
      setUsernameState('idle');
      setUsernameFeedback('');
      setUsernameSuggestions([]);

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
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const socialFields: { icon: React.ElementType; color: IosIconColor; label: string; value: string; set: (v: string) => void; placeholder: string }[] = [
    { icon: Github, color: 'gray', label: 'GitHub URL', value: github, set: setGithub, placeholder: 'https://github.com/username' },
    { icon: Instagram, color: 'purple', label: 'Instagram URL', value: instagram, set: setInstagram, placeholder: 'https://instagram.com/username' },
    { icon: Youtube, color: 'red', label: 'YouTube URL', value: youtube, set: setYoutube, placeholder: 'https://youtube.com/@yourchannel' },
    { icon: Globe, color: 'teal', label: 'Website URL', value: website, set: setWebsite, placeholder: 'https://yourwebsite.com' },
  ];

  const previewHandle = normalizeAccountUsername(username) || savedUsername;

  return (
    <div className="max-w-md mx-auto pb-24 lg:pb-8">
      {/* Success toast */}
      {saved && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#1C1C1E] border border-white/10 text-white text-[14px] font-semibold shadow-2xl animate-[toast-in_0.25s_ease-out]"
        >
          <span className="w-5 h-5 rounded-full bg-[#34C759] flex items-center justify-center shrink-0">
            <Check className="w-3 h-3 text-white" strokeWidth="3" />
          </span>
          User profile updated
        </div>
      )}

      <ScrollReveal direction="down" distance={32} amount={0.05} margin="0px 0px 0px 0px">
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-5 sm:p-7 text-[#1C1C1E]">
          {/* Header */}
          <div className="flex items-center gap-3 mb-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="lg:hidden p-1.5 -ml-1.5 text-[#3C3C43] hover:text-[#111827]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <IosIcon icon={User} color="gray" size="row" />
            <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#111827]">Edit Your Profile</h1>
          </div>
          <p className="text-[14px] leading-[1.45] text-[#6B7280] mt-1">
            Keep your information up to date so customers trust your business.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/25 text-[#FF3B30] text-[13px] font-medium">
              {error}
            </div>
          )}

        {/* Profile photo */}
        <div className="mt-6 flex items-center gap-4">
          <div className="relative shrink-0">
            <img
              src={avatarUrl?.trim() || '/images/default-avatar.png'}
              alt={`${fullName || 'User'} profile photo`}
              className="w-20 h-20 rounded-full object-cover border border-[#E5E5EA]"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#007AFF] border-2 border-white flex items-center justify-center text-white hover:bg-[#0066D6] transition-colors"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : <Camera className="w-3.5 h-3.5 text-white" />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handlePhotoChange}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="w-full min-w-0">
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
                {fullName.trim() || 'Profile Photo'}
              </p>
              {previewHandle && (
                <p className="text-[13px] font-medium text-[#007AFF] truncate">@{previewHandle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-[#007AFF]/25 bg-[#007AFF]/10 text-[#007AFF] text-[13px] font-semibold hover:bg-[#007AFF]/15 transition-colors disabled:opacity-50"
            >
              <Camera className="w-4 h-4" /> Change Photo
            </button>
            <UploadProgressBar {...up} tone="light" className="w-full" />
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl('')}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/10 text-[#FF3B30] text-[13px] font-semibold hover:bg-[#FF3B30]/15 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Remove
              </button>
            )}
          </div>
        </div>

        {/* Form */}
        <form
          className="mt-7 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <div>
            <label htmlFor="ep-name" className={labelCls}>
              Full Name <span className="text-[#FF3B30]">*</span>
            </label>
            <input
              id="ep-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="ep-username" className={labelCls}>
              Username <span className="text-[#FF3B30]">*</span>
            </label>
            <div className="relative">
              <AtSign
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ep-username"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                value={username}
                onChange={(e) => {
                  usernameTouchedRef.current = true;
                  setUsername(sanitizeAccountUsernameInput(e.target.value));
                }}
                placeholder="your-username"
                aria-describedby="ep-username-help"
                className={`${inputCls} pl-9 pr-24 ${
                  usernameState === 'taken' || usernameState === 'invalid'
                    ? 'border-[#FF3B30] focus:border-[#FF3B30] focus:ring-[#FF3B30]/20'
                    : usernameState === 'available'
                      ? 'border-[#34C759] focus:border-[#34C759] focus:ring-[#34C759]/20'
                      : ''
                }`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[12px] font-semibold">
                {usernameState === 'checking' && (
                  <span className="inline-flex items-center gap-1 text-[#8E8E93]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking
                  </span>
                )}
                {usernameState === 'available' && (
                  <span className="inline-flex items-center gap-1 text-[#34C759]">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> Available
                  </span>
                )}
                {(usernameState === 'taken' || usernameState === 'invalid') && (
                  <span className="inline-flex items-center gap-1 text-[#FF3B30]">
                    <AlertCircle className="w-3.5 h-3.5" /> {usernameState === 'taken' ? 'Taken' : 'Invalid'}
                  </span>
                )}
              </span>
            </div>
            {usernameFeedback ? (
              <p id="ep-username-help" className="mt-1.5 text-[12px] font-medium text-[#FF3B30]">
                {usernameFeedback}
              </p>
            ) : (
              <p id="ep-username-help" className="mt-1.5 text-[12px] text-[#8E8E93]">
                Shown across Linkos instead of your email (4–30 lowercase letters, numbers, or hyphens).
              </p>
            )}
            {usernameSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11.5px] text-[#6B7280]">Try:</span>
                {usernameSuggestions.map((candidate) => (
                  <button
                    key={candidate}
                    type="button"
                    onClick={() => {
                      usernameTouchedRef.current = true;
                      setUsername(candidate);
                    }}
                    className="rounded-lg border border-[#007AFF]/25 bg-[#007AFF]/[0.08] px-2 py-0.5 text-[12px] font-medium text-[#007AFF] hover:bg-[#007AFF]/15 transition-colors"
                  >
                    @{candidate}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="ep-email" className={labelCls}>
              Email Address <span className="text-[#FF3B30]">*</span>
            </label>
            <div className="relative">
              <input
                id="ep-email"
                type="email"
                readOnly
                value={email}
                placeholder="you@example.com"
                aria-describedby="ep-email-locked"
                className={`${inputCls} pr-24 bg-[#F2F2F7] text-[#6B7280] cursor-not-allowed select-none focus:ring-0 focus:border-[#E5E5EA]`}
              />
              {email && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#34C759]">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  Verified
                </span>
              )}
            </div>
            <p id="ep-email-locked" className="mt-1.5 flex items-center gap-1 text-[12px] text-[#8E8E93]">
              <Lock className="w-3 h-3" />
              Your email is locked and kept private.
            </p>
          </div>

          <div>
            <label htmlFor="ep-phone" className={labelCls}>
              Phone Number
            </label>
            <div className="flex gap-2">
              <div className="relative shrink-0">
                <select
                  aria-label="Country code"
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="appearance-none h-full pl-3 pr-8 text-[14px] text-[#1C1C1E] bg-white border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-none cursor-pointer"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none" />
              </div>
              <input
                id="ep-phone"
                type="tel"
                value={stripCode(phone)}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="98765 43210"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ep-bio" className={labelCls}>
              Bio / About You
            </label>
            <textarea
              id="ep-bio"
              rows={3}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell customers about yourself..."
              className={`${inputCls} resize-none leading-[1.45]`}
            />
            <p className="mt-1 text-right text-[12px] text-[#8E8E93] tabular-nums">{bio.length}/200</p>
          </div>

          <div>
            <label htmlFor="ep-role" className={labelCls}>
              Role
            </label>
            <div className="relative">
              <select
                id="ep-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={`${inputCls} appearance-none pr-10 cursor-pointer`}
              >
                <option value="">Select your role</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="ep-location" className={labelCls}>
              Location <span className="font-normal text-[#8E8E93]">(Optional)</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none" />
              <input
                id="ep-location"
                type="text"
                value={userLocation}
                onChange={(e) => setUserLocation(e.target.value)}
                placeholder="City, State, Country"
                className={`${inputCls} pl-10`}
              />
            </div>
          </div>

          {/* Social links */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2.5">
              Social Links
            </p>
            <div className="space-y-2.5">
              {socialFields.map(({ icon, color, label, value, set, placeholder }) => (
                <div key={label} className="flex items-center gap-3">
                  <IosIcon icon={icon} color={color} size="row" />
                  <input
                    type="url"
                    aria-label={label}
                    value={value}
                    onChange={(e) => set(e.target.value)}
                    placeholder={placeholder}
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Security note */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA]">
            <IosIcon icon={Lock} color="blue" size="row" />
            <div>
              <p className="text-[14px] font-semibold text-[#1C1C1E]">Your information is secure</p>
              <p className="text-[13px] text-[#6B7280] leading-[1.4]">
                We never share your personal information with anyone.
              </p>
            </div>
          </div>

          {/* Save */}
          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full flex items-center justify-center gap-2 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" /> Saving...
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-white" /> Profile Updated
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </form>
        </div>
      </ScrollReveal>
    </div>
  );
};
