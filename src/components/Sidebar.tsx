'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Target,
  Briefcase,
  CheckSquare,
  Users,
  MessageSquare,
  Shield,
  UserCircle,
  Lightbulb,
  BookOpen,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Settings,
  Download,
  Calendar
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { isApproved } from '@/lib/permissions';
import { useAuth } from '@/context/AuthContext';
import { DialogSurface } from '@/components/DialogSurface';
import { NotificationBell } from '@/components/NotificationBell';
import { ThemeToggle } from '@/components/ThemeToggle';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, isPrimary: true },
  { name: 'Projects', href: '/projects', icon: Briefcase, isPrimary: true },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare, isPrimary: true },
  { name: 'Calendar', href: '/calendar', icon: Calendar, isPrimary: true },
  { name: 'Goals', href: '/goals', icon: Target },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Check-in', href: '/check-in', icon: MessageSquare },
  { name: 'Ideas Bank', href: '/ideas', icon: Lightbulb },
  { name: 'Resources', href: '/resources', icon: BookOpen },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const isManager = profile?.role === 'manager' || profile?.role === 'admin';
  const isPendingUser = !isApproved(profile);

  const visibleNavItems = navItems.filter(() => {
    if (isPendingUser) {
      return false;
    }
    return true;
  });

  const primaryNavItems = isPendingUser
    ? visibleNavItems
    : navItems.filter(item => item.isPrimary);

  useEffect(() => {
    const main = document.getElementById('main-content');
    main?.classList.toggle('md:ml-[104px]', isCollapsed);
    main?.classList.toggle('md:ml-[280px]', !isCollapsed);
  }, [isCollapsed]);

  return (
    <>
      {/* Desktop Sidebar */}
      <div className={clsx("hidden md:flex h-screen fixed left-0 top-0 glass-panel border-r border-slate-200/50 flex-col m-4 h-[calc(100vh-32px)] z-50 transition-all duration-300", isCollapsed ? "w-[88px]" : "w-64")}>
        <div className="p-6 relative flex flex-col items-center">
          <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 rounded bg-[#00629B] flex items-center justify-center text-white font-bold text-lg shrink-0 mx-auto">
              I
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden transition-all duration-300 whitespace-nowrap">
                <h1 className="font-bold text-slate-800 tracking-tight leading-tight">IEEE QASSIM</h1>
                <p className="text-xs text-slate-500 font-medium">FOUNDING BOARD</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute -right-3 top-8 bg-white border border-slate-200 shadow-sm p-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-500 hover:text-[#00629B] z-10"
            title={isCollapsed ? "توسيع القائمة" : "طي القائمة"} aria-label={isCollapsed ? "توسيع القائمة" : "طي القائمة"}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto mt-4 custom-scrollbar">
          {visibleNavItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={twMerge(
                  clsx(
                    'flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    isCollapsed ? 'justify-center' : 'gap-3',
                    isActive
                      ? 'bg-[#E6F0F5] text-[#00629B] font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )
                )}
                title={isCollapsed ? item.name : undefined}
              >
                <item.icon className={clsx('w-5 h-5 shrink-0', isActive ? 'text-[#00629B]' : 'text-slate-400')} />
                {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
              </Link>
            );
          })}

          {isManager && (
            <>
              <div className="my-4 border-t border-slate-200/50"></div>
              <Link
                href="/manager/members"
                className={twMerge(
                  clsx(
                    'flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    isCollapsed ? 'justify-center' : 'gap-3',
                    pathname.startsWith('/manager/members')
                      ? 'bg-amber-50/80 text-amber-600 shadow-sm ring-1 ring-amber-100/50'
                      : 'text-slate-600 hover:bg-amber-50 hover:text-amber-600'
                  )
                )}
                title={isCollapsed ? 'إدارة الأعضاء' : undefined}
              >
                <Users className={clsx('w-5 h-5 shrink-0', pathname.startsWith('/manager/members') ? 'text-amber-600' : 'text-slate-400')} />
                {!isCollapsed && <span className="whitespace-nowrap">إدارة الأعضاء</span>}
              </Link>
            </>
          )}

          {isAdmin && (
            <>
              <div className="my-4 border-t border-slate-200/50"></div>
              <Link
                href="/admin"
                className={twMerge(
                  clsx(
                    'flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    isCollapsed ? 'justify-center' : 'gap-3',
                    pathname === '/admin'
                      ? 'bg-red-50/80 text-red-600 shadow-sm ring-1 ring-red-100/50'
                      : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
                  )
                )}
                title={isCollapsed ? 'Admin' : undefined}
              >
                <Shield className={clsx('w-5 h-5 shrink-0', pathname === '/admin' ? 'text-red-600' : 'text-slate-400')} />
                {!isCollapsed && <span className="whitespace-nowrap">Admin Dashboard</span>}
              </Link>
              <Link
                href="/admin/settings"
                className={twMerge(
                  clsx(
                    'flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 mt-1',
                    isCollapsed ? 'justify-center' : 'gap-3',
                    pathname === '/admin/settings'
                      ? 'bg-red-50/80 text-red-600 shadow-sm ring-1 ring-red-100/50'
                      : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
                  )
                )}
                title={isCollapsed ? 'Settings' : undefined}
              >
                <Settings className={clsx('w-5 h-5 shrink-0', pathname === '/admin/settings' ? 'text-red-600' : 'text-slate-400')} />
                {!isCollapsed && <span className="whitespace-nowrap">System & Gamification</span>}
              </Link>
            </>
          )}

          <div className="my-4 border-t border-slate-200/50"></div>
          <button
            onClick={() => window.dispatchEvent(new Event('showPwaInstallPrompt'))}
            className={twMerge(
              clsx(
                'flex items-center w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                isCollapsed ? 'justify-center' : 'gap-3',
                'text-slate-600 hover:bg-blue-50 hover:text-[#00629B]'
              )
            )}
            title={isCollapsed ? 'تثبيت التطبيق' : undefined}
          >
            <Download className="w-5 h-5 shrink-0 text-slate-400" />
            {!isCollapsed && <span className="whitespace-nowrap">تثبيت التطبيق</span>}
          </button>
        </nav>

        <div className="p-4 border-t border-slate-200/50 flex flex-col gap-2">
          <ThemeToggle collapsed={isCollapsed} />
          <NotificationBell isCollapsed={isCollapsed} />

          <Link
            href="/profile"
            className={clsx(
              "flex gap-2 hover:bg-slate-50 p-2 rounded-xl transition-colors",
              isCollapsed ? "flex-col items-center justify-center" : "items-center"
            )}
            title={isCollapsed ? (user?.displayName || 'Profile') : undefined}
          >
            <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {user?.photoURL ? (
                <Image unoptimized width={32} height={32} src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <Users className="w-4 h-4 text-slate-500" />
              )}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{profile?.displayName || user?.displayName || profile?.name || 'User'}</p>
                <p className="text-xs text-slate-500 truncate">{profile?.position || 'View Profile'}</p>
              </div>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Menu Drawer/Modal */}
      {isMobileMenuOpen && (
        <DialogSurface label="Menu" onClose={() => setIsMobileMenuOpen(false)} className="mobile-menu-dialog">
        <div className="h-full flex flex-col bg-white">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[#00629B] flex items-center justify-center text-white font-bold text-lg">
                I
              </div>
              <span className="font-bold text-slate-900 tracking-tight">Menu</span>
            </div>
            <button
              aria-label="إغلاق القائمة"
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
            <ThemeToggle />
            <div className="grid grid-cols-2 gap-3">
              {visibleNavItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                aria-current={isActive ? 'page' : undefined}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={clsx(
                      'flex flex-col items-center justify-center gap-3 p-4 rounded-2xl transition-all',
                      isActive
                        ? 'bg-blue-50/80 text-[#00629B] ring-1 ring-blue-100/50'
                        : 'bg-white shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)] text-slate-600'
                    )}
                  >
                    <item.icon className={clsx('w-8 h-8', isActive ? 'text-[#00629B]' : 'text-slate-400')} />
                    <span className="text-xs font-bold text-center">{item.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className={clsx(
                  'flex flex-col items-center justify-center gap-3 p-4 rounded-2xl transition-all',
                  pathname === '/profile'
                    ? 'bg-blue-50/80 text-[#00629B] ring-1 ring-blue-100/50'
                    : 'bg-white shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)] text-slate-600'
                )}
              >
                <UserCircle className={clsx('w-8 h-8', pathname === '/profile' ? 'text-[#00629B]' : 'text-slate-400')} />
                <span className="text-xs font-bold text-center">Profile</span>
              </Link>

              {isManager && (
                <Link
                  href="/manager/members"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={clsx(
                    'flex flex-col items-center justify-center gap-3 p-4 rounded-2xl transition-all',
                    pathname.startsWith('/manager/members')
                      ? 'bg-amber-50/80 text-amber-600 ring-1 ring-amber-100/50'
                      : 'bg-white shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)] text-slate-600'
                  )}
                >
                  <Users className={clsx('w-8 h-8', pathname.startsWith('/manager/members') ? 'text-amber-600' : 'text-slate-400')} />
                  <span className="text-xs font-bold text-center whitespace-nowrap">إدارة الأعضاء</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={clsx(
                    'flex flex-col items-center justify-center gap-3 p-4 rounded-2xl transition-all',
                    pathname === '/admin'
                      ? 'bg-red-50/80 text-red-600 ring-1 ring-red-100/50'
                      : 'bg-white shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)] text-slate-600'
                  )}
                >
                  <Shield className={clsx('w-8 h-8', pathname === '/admin' ? 'text-red-600' : 'text-slate-400')} />
                  <span className="text-xs font-bold text-center">Admin</span>
                </Link>
              )}
            </div>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                window.dispatchEvent(new Event('showPwaInstallPrompt'));
              }}
              className="w-full flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-all bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 text-[#00629B] shadow-sm"
            >
              <Download className="w-6 h-6" />
              <span className="text-xs font-bold text-center">تثبيت التطبيق (PWA)</span>
            </button>
          </div>
        </div>
        </DialogSurface>
      )}

      {/* Mobile Bottom Navigation (Smart & Minimal) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-50 flex items-center justify-around px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.1)]">
        {primaryNavItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
                aria-current={isActive ? 'page' : undefined}
              className={clsx(
                'flex flex-col items-center justify-center gap-1 p-1.5 min-h-[44px] min-w-[50px] rounded-xl transition-all',
                isActive ? 'text-[#00629B]' : 'text-slate-400 hover:text-slate-600'
              )}
            >
              <item.icon className={clsx('w-5 h-5', isActive && 'fill-blue-50')} />
              <span className="text-xs font-bold">{item.name}</span>
            </Link>
          );
        })}

        {/* Menu Toggle Button */}
        <button
          aria-haspopup="dialog" aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1 p-1.5 min-h-[44px] min-w-[50px] rounded-xl transition-all text-slate-400 hover:text-slate-600"
        >
          <Menu className="w-5 h-5" />
          <span className="text-xs font-bold">Menu</span>
        </button>
      </div>
    </>
  );
}
