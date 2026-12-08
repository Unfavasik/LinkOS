import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Settings,
  Database,
  Globe,
  AtSign,
  Check,
  AlertCircle,
  Save,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { StorageService } from '../../lib/storage';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Profile } from '../../types';
import { IosIcon } from '../../components/common/IosIcon';
import { LinkosBrand } from '../../components/common/LinkOsLogo';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

export const SettingsPage: React.FC = () => {
  const { profile, setProfile } = useOutletContext<{
    profile: Profile | null;
    setProfile: (p: Profile) => void;
  }>();

  const [username, setUsername] = useState(profile?.username || '');
  const [checking, setChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Custom domain preview
  const [customDomain, setCustomDomain] = useState('anantseatcovers.in');
  const [domainNotice, setDomainNotice] = useState(false);

  useEffect(() => {
    if (profile?.username) {
      setUsername(profile.username);
    }
  }, [profile?.username]);

  const handleCheckAvailability = async (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(clean);
    if (clean === profile?.username) {
      setIsAvailable(true);
      return;
    }
    if (clean.length < 3) {
      setIsAvailable(null);
      return;
    }
    setChecking(true);
    const avail = await StorageService.checkUsernameAvailability(clean);
    setIsAvailable(avail);
    setChecking(false);
  };

  const handleSaveUsername = async () => {
    if (!profile || !username || isAvailable === false) return;
    const updated = await StorageService.saveProfile({ ...profile, username });
    setProfile(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleResetDemo = () => {
    if (
      window.confirm(
        'Reset to standard demo data? This will restore Urban Brew Café initial demo state.'
      )
    ) {
      StorageService.resetToDemo();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="bg-white p-5 rounded-2xl border border-[#E5E5EA] flex items-center gap-3.5">
          <IosIcon icon={Settings} color="gray" size="feature" />
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
              Account &amp; Page Settings
            </h1>
            <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
              Manage your public username, custom domain routing, and data storage configurations.
            </p>
          </div>
        </div>
      </ScrollReveal>

      {/* 1. Username & URL settings */}
      <ScrollReveal direction="left" distance={34} amount={0.12}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA] space-y-4">
          <div className="flex items-center gap-3">
            <IosIcon icon={AtSign} color="blue" size="row" />
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Public Page URL
              </h2>
              <p className="text-[13px] text-[#6B7280]">
                Changing your username immediately moves your link. Update printed QR codes accordingly.
              </p>
            </div>
          </div>

          <div className="max-w-md">
            <div className="flex rounded-xl border border-[#E5E5EA] overflow-hidden focus-within:ring-2 focus-within:ring-[#007AFF]/25 focus-within:border-[#007AFF] bg-white">
              <span className="inline-flex items-center px-3.5 bg-[#F2F2F7] text-[#6B7280] text-[13px] font-mono border-r border-[#E5E5EA]">
                linkos.app/
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => handleCheckAvailability(e.target.value)}
                className="flex-1 px-3.5 py-2.5 text-[14px] font-medium text-[#1C1C1E] outline-hidden bg-white"
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[13px]">
              {checking ? (
                <span className="text-[#8E8E93]">Verifying availability...</span>
              ) : isAvailable === true ? (
                <span className="text-[#34C759] font-medium flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  Available
                </span>
              ) : isAvailable === false ? (
                <span className="text-[#FF3B30] font-medium flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  Already in use
                </span>
              ) : null}

              {saveSuccess && (
                <span className="text-[#34C759] font-semibold flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  Updated
                </span>
              )}
            </div>

            <div className="mt-3">
              <Button
                variant="primary"
                size="md"
                label="Update URL"
                icon={<Save className="w-4 h-4" />}
                isDisabled={checking || isAvailable === false || username === profile?.username}
                onClick={handleSaveUsername}
              />
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* 2. Custom Domain (Pro feature) */}
      <ScrollReveal direction="right" distance={34} amount={0.12}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA]">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-6 items-center">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IosIcon icon={Globe} color="teal" size="row" />
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    Custom Domain
                  </h2>
                  <p className="text-[13px] text-[#6B7280]">
                    Connect your own .com, .in, or .store domain with automatic SSL certificates.
                  </p>
                </div>
              </div>
              <span className="text-[13px] font-semibold text-[#FF9500] shrink-0">
                <LinkosBrand /> Pro
              </span>
            </div>

            <div className="max-w-md space-y-3">
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="yourbusiness.com"
                className="w-full px-3.5 py-2.5 text-[14px] text-[#1C1C1E] border border-[#E5E5EA] rounded-xl focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] outline-hidden bg-white"
              />

              <div className="p-3.5 bg-[#F2F2F7] rounded-xl border border-[#E5E5EA] text-[13px] space-y-1.5">
                <div className="text-[#6B7280] font-medium text-[12px]">
                  DNS CNAME Configuration
                </div>
                <div className="flex justify-between text-[13px] text-[#3C3C43] font-mono">
                  <span>Host: @ / www</span>
                  <span>cname.linkos.app</span>
                </div>
              </div>

              <Button
                variant="primary"
                size="md"
                label="Connect Custom Domain"
                icon={<Globe className="w-4 h-4" />}
                onClick={() => {
                  setDomainNotice(true);
                  setTimeout(() => setDomainNotice(false), 3500);
                }}
              />

              {domainNotice && (
                <p className="text-[13px] font-medium text-[#007AFF]">
                  Custom domains are available on the Linkos Pro plan.
                </p>
              )}
            </div>
          </div>

          <HairlineAccent
            figure="router"
            surface="muted"
            caption="Edge DNS routing"
            label="Custom domain edge router"
            className="rounded-xl border border-[#E5E5EA] p-3"
          />
        </div>
      </div>
      </ScrollReveal>

      {/* 3. Database & Storage Status */}
      <ScrollReveal direction="left" distance={34} amount={0.12}>
        <div className="bg-white p-6 rounded-2xl border border-[#E5E5EA]">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-6 items-center">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <IosIcon icon={Database} color="orange" size="row" />
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    Database &amp; Backend Persistence
                  </h2>
                  <p className="text-[13px] text-[#6B7280]">
                    Current data synchronization and cloud storage connection mode.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#3C3C43]">Connection Mode</span>
                  <span
                    className={`text-[13px] font-semibold ${
                      isSupabaseConfigured ? 'text-[#34C759]' : 'text-[#6B7280]'
                    }`}
                  >
                    {isSupabaseConfigured ? 'Supabase Cloud Connected' : 'Local Storage Engine'}
                  </span>
                </div>

                <p className="text-[13px] text-[#6B7280] leading-[1.45]">
                  {isSupabaseConfigured
                    ? 'Your workspace is actively synced with your remote Supabase PostgreSQL database.'
                    : 'Linkos is running with its LocalStorage fallback engine. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to connect a cloud database.'}
                </p>
              </div>
            </div>

            <HairlineAccent
              figure="cabinet"
              surface="muted"
              caption="Workspace persistence"
              label="Cloud database storage cabinet"
              className="rounded-xl border border-[#E5E5EA] p-3"
            />
          </div>
        </div>
      </ScrollReveal>

      {/* 4. Reset Demo Data */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="bg-white p-5 rounded-2xl border border-[#FF3B30]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <IosIcon icon={RotateCcw} color="red" size="row" />
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                Reset Demo Business Data
              </h3>
              <p className="text-[13px] text-[#6B7280] mt-0.5">
                Restore sample products, reviews, and test leads for Urban Brew Café.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <Button
              variant="destructive"
              size="md"
              label="Reset Demo"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleResetDemo}
            />
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
};
