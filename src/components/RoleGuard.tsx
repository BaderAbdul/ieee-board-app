'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';
import { PendingApproval } from './PendingApproval';

export function RoleGuard({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  const pathname = usePathname();

  // If loading, let AuthContext handle the loading screen, or render children (which might suspend or handle loading themselves)
  if (loading) return <>{children}</>;

  // Block access to everything except /profile for 'user' role (pending approval)
  if (profile?.role === 'user' && pathname !== '/profile') {
    return <PendingApproval />;
  }

  return <>{children}</>;
}
