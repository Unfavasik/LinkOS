import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Megaphone, ChevronRight, CheckCheck } from 'lucide-react';
import {
  useUserNotifications,
  type UserNotification,
} from '../../lib/userNotifications';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { SkeletonListRows } from '../../components/common/Skeleton';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const NotificationRow: React.FC<{
  item: UserNotification;
  unread: boolean;
  onOpen?: () => void;
}> = ({ item, unread, onOpen }) => {
  const isAnnouncement = item.kind === 'announcement';
  const inner = (
    <div
      className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${
        unread ? 'bg-[#007AFF]/[0.04]' : ''
      } ${item.link ? 'hover:bg-[#F2F2F7]/60 cursor-pointer' : ''}`}
    >
      <IosIcon
        icon={isAnnouncement ? Megaphone : Bell}
        color={isAnnouncement ? 'orange' : 'blue'}
        size="row"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{item.title}</p>
          {unread && <span className="w-2 h-2 rounded-full bg-[#007AFF] shrink-0" aria-label="Unread" />}
          <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            · {isAnnouncement ? 'Announcement' : 'Update'}
          </span>
        </div>
        {item.body && (
          <p className="mt-1 text-[14px] text-[#3C3C43] leading-[1.45]">{item.body}</p>
        )}
        <p className="mt-1.5 text-[12px] text-[#8E8E93] tabular-nums">{fmtDate(item.created_at)}</p>
      </div>
      {item.link && <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0 mt-1" />}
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
  const { items, lastReadAt, unread, isLoading, markAllRead } = useUserNotifications();
  // Capture the watermark on arrival so newly seen items still show a subtle
  // "new" highlight during this visit while the header bell clears immediately.
  const [visitBaseline, setVisitBaseline] = useState<number | null>(null);
  const autoMarkedRef = useRef(false);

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
    markAllRead();
    setVisitBaseline(Date.now());
  };

  const displayBaseline = visitBaseline ?? lastReadAt;

  return (
    <div className="space-y-5">
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Bell} color="blue" size="feature" />
            <div>
              <h1 className="text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Notifications
              </h1>
              <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                New storefront orders, bookings, contact inquiries, and LinkOS updates.
              </p>
            </div>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleManualMarkRead}
              disabled={unread === 0}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA]/70 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-[#007AFF]" />
              {unread > 0 ? `Mark all read (${unread})` : 'All caught up'}
            </button>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal direction="down" distance={32} delay={0.06} amount={0.05} margin="0px 0px 0px 0px">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] overflow-hidden">
          {isLoading ? (
            <SkeletonListRows rows={5} withAvatar withAction={false} />
          ) : items.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="flex justify-center mb-3">
                <IosIcon icon={Bell} color="gray" size="feature" />
              </div>
              <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                No notifications yet
              </p>
              <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
                Website orders, bookings, customer inquiries, and LinkOS updates will show up here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E5EA]">
              {items.map((n) => (
                <li key={n.id}>
                  <NotificationRow
                    item={n}
                    unread={new Date(n.created_at).getTime() > displayBaseline}
                    onOpen={handleManualMarkRead}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </ScrollReveal>
    </div>
  );
};
