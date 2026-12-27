import React, { useMemo } from 'react';
import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { Profile } from '../../types';
import { fetchMyWebsites } from '../../lib/websites';

export const PageDetailPage: React.FC = () => {
  const { pageId } = useParams<{ pageId: string }>();
  const { profile } = useOutletContext<{ profile: Profile | null; setProfile: (p: Profile | null) => void }>();

  const { data: myWebsites = [] } = useSWR(
    profile ? 'my-websites' : null,
    fetchMyWebsites,
    { revalidateOnFocus: false },
  );

  const matchedWebsite = useMemo(
    () => myWebsites.find((w) => w.id === pageId || w.slug === pageId) ?? myWebsites[0] ?? null,
    [myWebsites, pageId],
  );

  if (!matchedWebsite) {
    return <Navigate to="/dashboard/websites" replace />;
  }

  return <Navigate to={`/dashboard/websites/${matchedWebsite.id}/edit`} replace />;
};
