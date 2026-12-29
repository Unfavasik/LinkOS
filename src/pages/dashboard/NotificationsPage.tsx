import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Hash,
  Inbox,
  Mail,
  Megaphone,
  MessageSquare,
  Moon,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Switch } from '@astryxdesign/core/Switch';
import {
  useUserNotifications,
  type UserNotification,
} from '../../lib/userNotifications';
import {
  formatDateTimeWithPreference,
  useAppPreferences,
} from '../../lib/appPreferences';
import { triggerHaptic } from '../../lib/haptics';
import { iosToast } from '../../lib/iosToastStore';
import { showUndoToast } from '../../lib/undoStore';
import {
  NOTIFICATION_SOUNDS,
  playNotificationSound,
  type NotificationSoundId,
} from '../../lib/notificationSounds';
import {
  isWithinQuietHours,
  previewNotificationFeedback,
  summarizeNotificationStatus,
  useNotificationSettings,
  type EmailDigestCadence,
} from '../../lib/notificationSettings';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';

type NotificationsTab = 'inbox' | 'settings';
type InboxFilter = 'all' | 'general' | 'announcement';

const NotifToggleRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  testId?: string;
  onChange: (checked: boolean) => void;
}> = ({ icon, label, description, checked, disabled = false, testId, onChange }) => (
  <div
    data-testid={testId}
    className={`relative flex items-center gap-3 px-4 py-[11px] last:[&>.d21-row-sep]:hidden ${
      disabled ? 'opacity-55' : ''
    }`}
  >
    {icon}
    <div className="flex-1 min-w-0">
      <div className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] leading-snug">
        {label}
      </div>
      {description && (
        <div className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] leading-snug mt-0.5">
          {description}
        </div>
      )}
    </div>
    <div className="shrink-0 d21-ios-switch">
      <Switch
        label={label}
        isLabelHidden
        value={checked}
        isDisabled={disabled}
        onChange={(next) => {
          triggerHaptic('selection');
          onChange(next);
        }}
        size="md"
      />
    </div>
    <span
      aria-hidden="true"
      className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
    />
  </div>
);

const NotifGroup: React.FC<{ title?: string; footer?: string; children: React.ReactNode }> = ({
  title,
  footer,
  children,
}) => (
  <section className="space-y-1.5">
    {title && (
      <h2 className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
        {title}
      </h2>
    )}
    <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
      {children}
    </div>
    {footer && (
      <p className="px-4 text-[12px] leading-[1.4] text-[#646b78] dark:text-[#8e8e93]">
        {footer}
      </p>
    )}
  </section>
);

const NotificationRow: React.FC<{
  item: UserNotification;
  unread: boolean;
  formattedDate: string;
  onOpen?: () => void;
}> = ({ item, unread, formattedDate, onOpen }) => {
  const isAnnouncement = item.kind === 'announcement';
  const inner = (
    <div
      className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${
        unread ? 'bg-[#007AFF]/[0.05] dark:bg-[#0A84FF]/[0.12]' : ''
      } ${item.link ? 'hover:bg-[#F2F2F7]/60 dark:hover:bg-white/[0.04] cursor-pointer' : ''}`}
    >
      <IosIcon
        icon={isAnnouncement ? Megaphone : Bell}
        color={isAnnouncement ? 'orange' : 'blue'}
        size="row"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#17181c] dark:text-white">
            {item.title}
          </p>
          {unread && <span className="w-2 h-2 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] shrink-0" aria-label="Unread" />}
          <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
            · {isAnnouncement ? 'Announcement' : 'Update'}
          </span>
        </div>
        {item.body && (
          <p className="mt-1 text-[14px] text-[#3C3C43] dark:text-[#C7C7CC] leading-[1.45]">
            {item.body}
          </p>
        )}
        <p className="mt-1.5 text-[12px] text-[#8E8E93] tabular-nums">{formattedDate}</p>
      </div>
      {item.link && <ChevronRight className="w-4 h-4 text-[#C7C7CC] dark:text-[#52525B] shrink-0 mt-1" />}
    </div>
  );
  return item.link ? (
    <Link to={item.link} onClick={onOpen}>
      {inner}
    </Link>
  ) : (
    inner
  );
};

export const NotificationsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: NotificationsTab =
    searchParams.get('tab') === 'settings' ? 'settings' : 'inbox';

  const setActiveTab = (next: NotificationsTab) => {
    triggerHaptic('selection');
    const updated = new URLSearchParams(searchParams);
    if (next === 'inbox') updated.delete('tab');
    else updated.set('tab', 'settings');
    setSearchParams(updated, { replace: false });
  };

  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');
  const [playingSoundId, setPlayingSoundId] = useState<NotificationSoundId | null>(null);
  const soundTimerRef = useRef<number | null>(null);

  const { preferences: appPrefs } = useAppPreferences();
  const { settings: notifSettings, updateSettings: updateNotifSettings, resetSettings: resetNotifSettings } =
    useNotificationSettings();
  const { items, lastReadAt, unread, isLoading, markAllRead } = useUserNotifications();

  const [visitBaseline, setVisitBaseline] = useState<number | null>(null);
  const autoMarkedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (soundTimerRef.current !== null) window.clearTimeout(soundTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isLoading || items.length === 0 || autoMarkedRef.current) return;
    if (unread > 0) {
      setVisitBaseline(lastReadAt);
      autoMarkedRef.current = true;
      markAllRead();
    } else if (visitBaseline === null) {
      setVisitBaseline(lastReadAt);
    }
  }, [isLoading, items.length, unread, lastReadAt, markAllRead, visitBaseline]);

  const handleManualMarkRead = () => {
    triggerHaptic('success');
    markAllRead();
    setVisitBaseline(Date.now());
  };

  const filteredItems = useMemo(() => {
    if (inboxFilter === 'all') return items;
    return items.filter((n) => n.kind === inboxFilter);
  }, [items, inboxFilter]);

  const triggerSoundPreview = (soundId: NotificationSoundId) => {
    setPlayingSoundId(soundId);
    playNotificationSound(soundId);
    triggerHaptic('selection');
    if (soundTimerRef.current !== null) window.clearTimeout(soundTimerRef.current);
    soundTimerRef.current = window.setTimeout(() => setPlayingSoundId(null), 650);
  };

  const handleSelectSound = (soundId: NotificationSoundId) => {
    updateNotifSettings({ soundType: soundId, soundEnabled: true });
    triggerSoundPreview(soundId);
  };

  const handleTestAlert = () => {
    previewNotificationFeedback(notifSettings.soundType, {
      vibrate: notifSettings.vibrationEnabled,
    });
    const label =
      NOTIFICATION_SOUNDS.find((s) => s.id === notifSettings.soundType)?.name ?? 'Crystal Chime';
    iosToast.show({
      title: 'Test Notification',
      description: `${label} · Works offline even on slow connections.`,
      tone: 'info',
      icon: 'bell',
    });
  };

  const quietNow = isWithinQuietHours(new Date(), notifSettings);
  const statusSummary = summarizeNotificationStatus(notifSettings);
  const displayBaseline = visitBaseline ?? lastReadAt;

  return (
    <div className="max-w-[680px] mx-auto space-y-5 pb-10">
      <ScrollReveal direction="down" distance={24} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card flex flex-col gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <IosIcon
                icon={notifSettings.enabled ? Bell : BellOff}
                color={notifSettings.enabled ? 'red' : 'gray'}
                size="feature"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#17181c] dark:text-white">
                    Notifications
                  </h1>
                  <span className="text-[12.5px] font-medium text-[#646b78] dark:text-[#8e8e93] tabular-nums">
                    · {statusSummary}
                  </span>
                </div>
                <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
                  Orders, bookings, customer messages, sound effects, and alert preferences.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <SegmentedControl
                value={activeTab}
                onChange={(val) => setActiveTab(val as NotificationsTab)}
                label="Notifications view"
                size="sm"
              >
                <SegmentedControlItem value="inbox" label="Inbox" />
                <SegmentedControlItem value="settings" label="Settings" />
              </SegmentedControl>
            </div>
          </div>

          {activeTab === 'inbox' && items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e5e8ed] dark:border-white/[0.08]">
              <SegmentedControl
                value={inboxFilter}
                onChange={(val) => {
                  triggerHaptic('selection');
                  setInboxFilter(val as InboxFilter);
                }}
                label="Filter notifications"
                size="sm"
              >
                <SegmentedControlItem value="all" label="All" />
                <SegmentedControlItem value="general" label="Updates" />
                <SegmentedControlItem value="announcement" label="News" />
              </SegmentedControl>

              <button
                type="button"
                onClick={handleManualMarkRead}
                disabled={unread === 0}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-white/[0.06] text-[13px] font-semibold text-[#17181c] dark:text-white hover:bg-[#ebedf2] dark:hover:bg-white/[0.1] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                {unread > 0 ? `Mark all read (${unread})` : 'All caught up'}
              </button>
            </div>
          )}
        </div>
      </ScrollReveal>

      {activeTab === 'inbox' ? (
        <div className="space-y-4">
          {!notifSettings.enabled && (
            <div className="d21-settings-card flex items-center justify-between gap-3 rounded-[18px] bg-white dark:bg-[#141416] px-4 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <IosIcon icon={BellOff} color="gray" size="row" />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#17181c] dark:text-white">
                    Notification alerts are muted
                  </p>
                  <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93]">
                    Sounds, banners, and badges are paused until you turn them back on.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="px-3.5 h-9 rounded-xl bg-[#007AFF] text-white text-[13px] font-semibold shrink-0 cursor-pointer"
              >
                Settings
              </button>
            </div>
          )}

          <div className="d21-settings-card bg-white dark:bg-[#141416] rounded-[18px] overflow-hidden">
            {isLoading ? (
              <SkeletonListRows rows={5} withAvatar withAction={false} />
            ) : filteredItems.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={Inbox} color="gray" size="feature" />
                </div>
                <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#17181c] dark:text-white">
                  {items.length === 0 ? 'No notifications yet' : 'No matching notifications'}
                </p>
                <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-[1.45] max-w-sm mx-auto">
                  {items.length === 0
                    ? 'Website orders, bookings, customer inquiries, and Linkos updates will show up here.'
                    : 'Switch the filter above to view all updates and announcements.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="mt-5 inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#f7f8fa] dark:bg-white/[0.08] border border-[#e5e8ed] dark:border-white/[0.1] text-[13.5px] font-semibold text-[#17181c] dark:text-white hover:bg-[#ebedf2] dark:hover:bg-white/[0.12] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                  Notification Settings
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#e5e8ed] dark:divide-white/[0.08]">
                {filteredItems.map((n) => (
                  <li key={n.id}>
                    <NotificationRow
                      item={n}
                      unread={new Date(n.created_at).getTime() > displayBaseline}
                      formattedDate={formatDateTimeWithPreference(
                        new Date(n.created_at),
                        appPrefs.timeFormat,
                        appPrefs.timeZone,
                      )}
                      onOpen={handleManualMarkRead}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5" data-testid="notification-settings-panel">
          {/* Master Switch */}
          <NotifGroup footer="Turn off to silence alert sounds, vibration, and floating banners while keeping your inbox history.">
            <NotifToggleRow
              icon={<IosIcon icon={BellRing} color="red" size="row" />}
              label="Allow Notifications"
              description="Receive real-time alerts across your workspace"
              checked={notifSettings.enabled}
              testId="notif-master-enabled"
              onChange={(checked) => updateNotifSettings({ enabled: checked })}
            />
          </NotifGroup>

          {/* Notification Sound Effects (3 Built-in Offline Tones) */}
          <NotifGroup
            title="Sound & Tactile Alerts"
            footer="All 3 notification tones are synthesized on your device—they play instantly offline or on very slow networks."
          >
            <NotifToggleRow
              icon={<IosIcon icon={Volume2} color="pink" size="row" />}
              label="Notification Sound"
              description="Play your chosen alert sound when new activity arrives"
              checked={notifSettings.soundEnabled}
              disabled={!notifSettings.enabled}
              testId="notif-sound-enabled"
              onChange={(checked) => {
                updateNotifSettings({ soundEnabled: checked });
                if (checked) {
                  playNotificationSound(notifSettings.soundType);
                }
              }}
            />

            {/* 3 Offline Notification Sound Types */}
            <div
              role="radiogroup"
              aria-label="Notification sound effect"
              className={`relative px-4 py-3 space-y-2 ${
                !notifSettings.enabled || !notifSettings.soundEnabled ? 'opacity-55 pointer-events-none' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="text-[13.5px] font-medium text-[#17181c] dark:text-white">
                  Notification Sound Style
                </span>
                <span className="text-[12px] text-[#646b78] dark:text-[#8e8e93]">
                  Works offline · 3 tones
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {NOTIFICATION_SOUNDS.map((sound) => {
                  const selected = notifSettings.soundType === sound.id;
                  const playing = playingSoundId === sound.id;
                  return (
                    <button
                      key={sound.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`notif-sound-option-${sound.id}`}
                      onClick={() => handleSelectSound(sound.id)}
                      className={`relative flex flex-col justify-between text-left rounded-[14px] p-3.5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] ${
                        selected
                          ? 'border-[#007AFF] dark:border-[#0A84FF] bg-[#007AFF]/[0.07] dark:bg-[#0A84FF]/[0.14]'
                          : 'border-[#e5e8ed] dark:border-white/[0.08] bg-[#f7f8fa]/70 dark:bg-white/[0.03] hover:border-[#cbd1dc] dark:hover:border-white/[0.16]'
                      } ${playing ? 'ring-2 ring-[#34C759]/50 dark:ring-[#30D158]/50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-[14px] font-semibold text-[#17181c] dark:text-white">
                          {sound.name}
                        </span>
                        <span
                          className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                              : 'border-[1.5px] border-[#cfd4dd] dark:border-white/[0.24]'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-[#646b78] dark:text-[#8e8e93] leading-[1.35]">
                        {sound.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 left-[16px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </div>

            <NotifToggleRow
              icon={<IosIcon icon={Smartphone} color="purple" size="row" />}
              label="Notification Vibration"
              description="Subtle haptic pulse on supported mobile devices"
              checked={notifSettings.vibrationEnabled}
              disabled={!notifSettings.enabled}
              testId="notif-vibration-enabled"
              onChange={(checked) => {
                updateNotifSettings({ vibrationEnabled: checked });
                if (checked) triggerHaptic('light', { force: true });
              }}
            />
          </NotifGroup>

          {/* Categories */}
          <NotifGroup title="What to Notify About">
            <NotifToggleRow
              icon={<IosIcon icon={ShoppingBag} color="green" size="row" />}
              label="Orders & Bookings"
              description="New WhatsApp orders and scheduled bookings"
              checked={notifSettings.ordersAlerts}
              disabled={!notifSettings.enabled}
              testId="notif-cat-orders"
              onChange={(checked) => updateNotifSettings({ ordersAlerts: checked })}
            />
            <NotifToggleRow
              icon={<IosIcon icon={MessageSquare} color="blue" size="row" />}
              label="Customer Inquiries & Reviews"
              description="Contact submissions and customer ratings"
              checked={notifSettings.inquiriesAlerts}
              disabled={!notifSettings.enabled}
              testId="notif-cat-inquiries"
              onChange={(checked) => updateNotifSettings({ inquiriesAlerts: checked })}
            />
            <NotifToggleRow
              icon={<IosIcon icon={Sparkles} color="orange" size="row" />}
              label="Linkos Updates & Announcements"
              description="New templates, tools, and release notes"
              checked={notifSettings.announcementsAlerts}
              disabled={!notifSettings.enabled}
              testId="notif-cat-announcements"
              onChange={(checked) => updateNotifSettings({ announcementsAlerts: checked })}
            />
            <NotifToggleRow
              icon={<IosIcon icon={ShieldCheck} color="teal" size="row" />}
              label="Security & Account Alerts"
              description="Sign-in activity, password, and plan alerts"
              checked={notifSettings.securityAlerts}
              disabled={!notifSettings.enabled}
              testId="notif-cat-security"
              onChange={(checked) => updateNotifSettings({ securityAlerts: checked })}
            />
          </NotifGroup>

          {/* Banners, Badges & Digest */}
          <NotifGroup title="Display & Email Digest">
            <NotifToggleRow
              icon={<IosIcon icon={Bell} color="blue" size="row" />}
              label="In-App Banners"
              description="Slide down floating alerts while using Linkos"
              checked={notifSettings.inAppBanners}
              disabled={!notifSettings.enabled}
              testId="notif-in-app-banners"
              onChange={(checked) => updateNotifSettings({ inAppBanners: checked })}
            />
            <NotifToggleRow
              icon={<IosIcon icon={Hash} color="red" size="row" />}
              label="Unread Bell Badge"
              description="Show unread count indicator on navigation bells"
              checked={notifSettings.unreadBadge}
              disabled={!notifSettings.enabled}
              testId="notif-unread-badge"
              onChange={(checked) => updateNotifSettings({ unreadBadge: checked })}
            />
            <div className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <IosIcon icon={Mail} color="indigo" size="row" />
                <div className="min-w-0">
                  <div className="text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
                    Email Summary
                  </div>
                  <div className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93]">
                    How often email digests are grouped
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <SegmentedControl
                  value={notifSettings.emailDigest}
                  onChange={(val) => {
                    triggerHaptic('selection');
                    updateNotifSettings({ emailDigest: val as EmailDigestCadence });
                  }}
                  label="Email notification digest"
                  size="sm"
                  isDisabled={!notifSettings.enabled}
                >
                  <SegmentedControlItem value="instant" label="Instant" />
                  <SegmentedControlItem value="daily" label="Daily" />
                  <SegmentedControlItem value="weekly" label="Weekly" />
                  <SegmentedControlItem value="off" label="Off" />
                </SegmentedControl>
              </div>
            </div>
          </NotifGroup>

          {/* Quiet Hours / Do Not Disturb */}
          <NotifGroup
            title="Quiet Hours (Do Not Disturb)"
            footer={
              quietNow
                ? 'Quiet Hours is currently active — sounds, vibrations, and floating banners are silenced.'
                : 'Silence alert sounds and banners overnight while still recording messages in your Inbox.'
            }
          >
            <NotifToggleRow
              icon={<IosIcon icon={Moon} color="indigo" size="row" />}
              label="Scheduled Quiet Hours"
              description={`${notifSettings.quietStart} to ${notifSettings.quietEnd}${quietNow ? ' · Active now' : ''}`}
              checked={notifSettings.quietHoursEnabled}
              disabled={!notifSettings.enabled}
              testId="notif-quiet-hours"
              onChange={(checked) => updateNotifSettings({ quietHoursEnabled: checked })}
            />
            {notifSettings.quietHoursEnabled && (
              <div className="px-4 py-3 grid grid-cols-2 gap-3 bg-[#f7f8fa]/60 dark:bg-white/[0.02] border-t border-[#e5e8ed] dark:border-white/[0.07]">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Silence From
                  </span>
                  <input
                    type="time"
                    aria-label="Quiet hours start time"
                    value={notifSettings.quietStart}
                    onChange={(e) => updateNotifSettings({ quietStart: e.target.value })}
                    className="h-10 px-3 rounded-xl border border-[#e5e8ed] dark:border-white/[0.12] bg-white dark:bg-[#1c1c1f] text-[14px] font-medium text-[#17181c] dark:text-white tabular-nums outline-hidden focus:border-[#007AFF]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Resume At
                  </span>
                  <input
                    type="time"
                    aria-label="Quiet hours end time"
                    value={notifSettings.quietEnd}
                    onChange={(e) => updateNotifSettings({ quietEnd: e.target.value })}
                    className="h-10 px-3 rounded-xl border border-[#e5e8ed] dark:border-white/[0.12] bg-white dark:bg-[#1c1c1f] text-[14px] font-medium text-[#17181c] dark:text-white tabular-nums outline-hidden focus:border-[#007AFF]"
                  />
                </label>
              </div>
            )}
          </NotifGroup>

          {/* Test & Reset */}
          <NotifGroup>
            <button
              type="button"
              data-testid="notif-send-test-alert"
              onClick={handleTestAlert}
              className="group relative flex items-center gap-3 w-full px-4 py-[13px] text-left hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors cursor-pointer"
            >
              <IosIcon icon={BellRing} color="green" size="row" />
              <span className="flex-1 text-[15px] font-medium text-[#17181c] dark:text-[#f4f4f5]">
                Send Test Notification
              </span>
              <span className="text-[13px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                Play & Test
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
              />
            </button>

            <button
              type="button"
              data-testid="notif-reset-defaults"
              onClick={() => {
                triggerHaptic('selection');
                const snapshot = { ...notifSettings };
                resetNotifSettings();
                showUndoToast({
                  title: 'Notification Settings Reset',
                  description: 'Default alert channels and Crystal Chime sound restored.',
                  snapshot,
                  onRestore: (prev) => {
                    updateNotifSettings(prev);
                  },
                });
              }}
              className="group relative flex items-center gap-3 w-full px-4 py-[13px] text-left hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors cursor-pointer"
            >
              <IosIcon icon={RotateCcw} color="orange" size="row" />
              <span className="flex-1 text-[15px] font-medium text-[#17181c] dark:text-[#f4f4f5]">
                Reset Notification Settings
              </span>
              <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b]" aria-hidden="true" />
            </button>
          </NotifGroup>
        </div>
      )}
    </div>
  );
};
