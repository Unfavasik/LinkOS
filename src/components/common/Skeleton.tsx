import React from 'react';

interface SkeletonProps {
  className?: string;
  dark?: boolean;
}

/**
 * Shimmering skeleton primitive that matches Apple iOS glass surfaces
 * and remains animated inside `.ios-app` (immune to `animate-pulse` resets).
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className = '', dark = false }) => (
  <div
    aria-hidden="true"
    className={`${dark ? 'ios-skeleton--dark' : 'ios-skeleton'} rounded-lg ${className}`}
  />
);

/** 4-card KPI stat row skeleton (Overview, Analytics, Queue, Admin Dashboard) */
export const SkeletonStatGrid: React.FC<{ count?: number; className?: string }> = ({
  count = 4,
  className = '',
}) => (
  <div
    role="status"
    aria-label="Loading metrics"
    className={`grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 ${className}`}
  >
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3.5 w-20 rounded-md" />
          <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
        </div>
        <Skeleton className="h-7 w-24 rounded-lg" />
        <Skeleton className="h-3 w-28 rounded-md" />
      </div>
    ))}
  </div>
);

/** Responsive card grid skeleton (My Websites, Templates, Galleries) */
export const SkeletonCardGrid: React.FC<{ count?: number; className?: string }> = ({
  count = 3,
  className = '',
}) => (
  <div
    role="status"
    aria-label="Loading cards"
    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
  >
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden"
      >
        <Skeleton className="h-36 w-full rounded-none" />
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4.5 w-36 rounded-md" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-44 rounded-md" />
          <div className="pt-2 border-t border-[#e5e8ed] dark:border-white/[0.08] flex items-center gap-2">
            <Skeleton className="h-9 flex-1 rounded-xl" />
            <Skeleton className="h-9 flex-1 rounded-xl" />
            <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

/** Structured list / table rows skeleton (Products, Orders, Customers, Notifications, Tickets, Admin Tables) */
export const SkeletonListRows: React.FC<{
  rows?: number;
  withAvatar?: boolean;
  withThumbnail?: boolean;
  withAction?: boolean;
  className?: string;
}> = ({
  rows = 5,
  withAvatar = false,
  withThumbnail = false,
  withAction = true,
  className = '',
}) => (
  <div
    role="status"
    aria-label="Loading list"
    className={`divide-y divide-[#e5e8ed] dark:divide-white/[0.07] ${className}`}
  >
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="p-4 sm:p-5 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {withThumbnail && <Skeleton className="w-14 h-14 rounded-xl shrink-0" />}
          {!withThumbnail && withAvatar && <Skeleton className="w-10 h-10 rounded-full shrink-0" />}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-40 max-w-[65%] rounded-md" />
              <Skeleton className="h-3.5 w-16 rounded-md" />
            </div>
            <Skeleton className="h-3.5 w-64 max-w-[88%] rounded-md" />
          </div>
        </div>
        {withAction && (
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <Skeleton className="h-8 w-20 rounded-xl" />
            <Skeleton className="h-8 w-8 rounded-xl" />
          </div>
        )}
      </div>
    ))}
  </div>
);

/** Guide / Resource cards skeleton (GuidesListPage, AnnouncementsPage) */
export const SkeletonMediaCards: React.FC<{
  count?: number;
  columns?: 1 | 2;
  className?: string;
}> = ({ count = 4, columns = 2, className = '' }) => (
  <div
    role="status"
    aria-label="Loading content"
    className={`grid gap-3.5 ${columns === 2 ? 'md:grid-cols-2' : 'grid-cols-1'} ${className}`}
  >
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="flex gap-3.5 rounded-2xl border border-[#E5E5EA] bg-white p-4"
      >
        <Skeleton className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0 space-y-2.5 py-0.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-3.5 w-14 rounded-md" />
          </div>
          <Skeleton className="h-4.5 w-4/5 rounded-md" />
          <Skeleton className="h-3.5 w-full rounded-md" />
          <Skeleton className="h-3.5 w-2/3 rounded-md" />
        </div>
      </div>
    ))}
  </div>
);

/** Article reader skeleton (GuideArticlePage) */
export const SkeletonArticle: React.FC = () => (
  <div role="status" aria-label="Loading article" className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
    <div className="flex items-center gap-2">
      <Skeleton className="h-3.5 w-16 rounded-md" />
      <Skeleton className="h-3.5 w-14 rounded-md" />
      <Skeleton className="h-3.5 w-28 rounded-md" />
    </div>
    <div className="rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-7 space-y-5">
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-6 w-24 rounded-lg" />
        <Skeleton className="h-4 w-16 rounded-md" />
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-7 w-11/12 rounded-lg" />
        <Skeleton className="h-7 w-2/3 rounded-lg" />
      </div>
      <Skeleton className="h-48 sm:h-60 w-full rounded-2xl" />
      <div className="space-y-2.5 pt-1">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-11/12 rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
      </div>
    </div>
  </div>
);

/** Full mobile storefront / public profile skeleton (PublicProfilePage, PublicWebsitePage, WebsitePreviewModal) */
export const SkeletonPublicSite: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div
    role="status"
    aria-label="Loading website"
    className={compact ? 'mx-auto w-full max-w-[390px] rounded-[2rem] border-[6px] border-zinc-900 overflow-hidden bg-white' : 'min-h-screen bg-[#F2F2F7] flex justify-center sm:py-6 sm:px-4'}
  >
    <div className={compact ? 'w-full bg-white pb-6' : 'w-full max-w-[440px] bg-white sm:rounded-[28px] sm:border sm:border-[#E5E5EA] overflow-hidden pb-8'}>
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="px-5 -mt-9 relative z-10 flex flex-col items-center text-center">
        <div className="p-1 rounded-full bg-white">
          <Skeleton className="w-18 h-18 rounded-full" />
        </div>
        <Skeleton className="mt-3 h-6 w-48 rounded-lg" />
        <Skeleton className="mt-2 h-3.5 w-32 rounded-md" />
        <Skeleton className="mt-2.5 h-3.5 w-64 max-w-full rounded-md" />

        {/* Action buttons */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 w-full">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
        </div>

        {/* Highlights / products */}
        <div className="mt-6 w-full space-y-3 text-left">
          <Skeleton className="h-4 w-28 rounded-md" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl border border-[#E5E5EA] p-2.5 space-y-2">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-3.5 w-3/4 rounded-md" />
                <Skeleton className="h-3 w-1/2 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Website Manage page skeleton */
export const SkeletonWebsiteManage: React.FC = () => (
  <div role="status" aria-label="Loading website" className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3">
        <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48 rounded-lg" />
          <Skeleton className="h-3.5 w-36 rounded-md" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-10 w-24 rounded-xl" />
        <Skeleton className="h-10 w-28 rounded-xl" />
      </div>
    </div>
    <div className="grid lg:grid-cols-[220px_minmax(0,1fr)] gap-5">
      <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-3 space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-full rounded-xl" />
        ))}
      </div>
      <div className="space-y-4">
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5 space-y-4">
          <Skeleton className="h-5 w-40 rounded-md" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <SkeletonStatGrid count={4} />
      </div>
    </div>
  </div>
);

/** Dashboard Analytics chart & breakdown skeleton */
export const SkeletonAnalyticsDashboard: React.FC = () => (
  <div role="status" aria-label="Loading analytics" className="space-y-5">
    <SkeletonStatGrid count={4} />
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-40 rounded-md" />
          <Skeleton className="h-4 w-24 rounded-md" />
        </div>
        <div className="h-56 flex items-end gap-3 pt-4">
          {[45, 70, 55, 88, 62, 95, 76].map((h, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div className="w-full ios-skeleton rounded-t-lg" style={{ height: `${h}%` }} />
              <Skeleton className="h-3 w-8 rounded-md" />
            </div>
          ))}
        </div>
      </div>
      <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5 space-y-4">
        <Skeleton className="h-5 w-36 rounded-md" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-3.5 w-10 rounded-md" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  </div>
);
