'use client';

import { Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/lib/hooks';
import Link from 'next/link';

export function NotificationBell({ isCollapsed }: { isCollapsed?: boolean }) {
  const { user } = useAuth();
  const { notifications } = useNotifications(user?.uid);

  const unreadCount = notifications.filter(n => !n.readBy.includes(user?.uid || '')).length;

  if (!user) return null;

  return (
    <Link
      href="/notifications"
      className="relative flex flex-col md:flex-row items-center justify-center p-2 text-slate-500 hover:text-[#00629B] hover:bg-slate-50 rounded-xl transition-all w-full"
      title={isCollapsed ? "الإشعارات" : undefined}
    >
      <div className="relative">
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full shadow-[0_0_0_2px_#fff]"></span>
        )}
      </div>
      {!isCollapsed && <span className="md:ml-3 mt-1 md:mt-0 font-medium text-xs md:text-sm whitespace-nowrap">الإشعارات</span>}
    </Link>
  );
}
