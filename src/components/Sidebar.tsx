'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Target, 
  Briefcase, 
  CheckSquare, 
  Users, 
  MessageSquare,
  Shield,
  UserCircle,
  Lightbulb
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Goals', href: '/goals', icon: Target },
  { name: 'Projects', href: '/projects', icon: Briefcase },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Check-in', href: '/check-in', icon: MessageSquare },
  { name: 'Ideas Bank', href: '/ideas', icon: Lightbulb },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile, logout } = useAuth();

  const isAdmin = user?.email === 'ebaderabdul@gmail.com';

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 h-screen fixed left-0 top-0 glass-panel border-r border-slate-200/50 flex-col m-4 h-[calc(100vh-32px)] z-50">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-[#00629B] flex items-center justify-center text-white font-bold text-lg">
              I
            </div>
            <div>
              <h1 className="font-bold text-slate-800 tracking-tight leading-tight">IEEE QASSIM</h1>
              <p className="text-xs text-slate-500 font-medium">FOUNDING BOARD</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto mt-4 custom-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={twMerge(
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    isActive 
                      ? 'bg-blue-50/80 text-[#00629B] shadow-sm ring-1 ring-blue-100/50' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )
                )}
              >
                <item.icon className={clsx('w-5 h-5', isActive ? 'text-[#00629B]' : 'text-slate-400')} />
                {item.name}
              </Link>
            );
          })}

          {isAdmin && (
            <>
              <div className="my-4 border-t border-slate-200/50"></div>
              <Link
                href="/admin"
                className={twMerge(
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    pathname.startsWith('/admin') 
                      ? 'bg-red-50/80 text-red-600 shadow-sm ring-1 ring-red-100/50' 
                      : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
                  )
                )}
              >
                <Shield className={clsx('w-5 h-5', pathname.startsWith('/admin') ? 'text-red-600' : 'text-slate-400')} />
                Admin
              </Link>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-200/50">
          <Link href="/profile" className="flex flex-col gap-2 hover:bg-slate-50 p-2 rounded-xl transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-4 h-4 text-slate-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{user?.displayName || 'User'}</p>
                <p className="text-xs text-slate-500 truncate">{profile?.position || 'View Profile'}</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 z-50 flex items-center justify-around px-2 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={clsx(
                'flex flex-col items-center justify-center gap-1 p-2 min-h-[44px] min-w-[44px] rounded-xl transition-colors',
                isActive ? 'text-[#00629B]' : 'text-slate-400'
              )}
            >
              <item.icon className={clsx('w-6 h-6', isActive && 'fill-blue-50')} />
              <span className="text-[10px] font-bold">{item.name}</span>
            </Link>
          );
        })}
        <Link
          href="/profile"
          className={clsx(
            'flex flex-col items-center justify-center gap-1 p-2 min-h-[44px] min-w-[44px] rounded-xl transition-colors',
            pathname === '/profile' ? 'text-[#00629B]' : 'text-slate-400'
          )}
        >
          <UserCircle className={clsx('w-6 h-6', pathname === '/profile' && 'fill-blue-50')} />
          <span className="text-[10px] font-bold">Profile</span>
        </Link>
        {isAdmin && (
          <Link
            href="/admin"
            className={clsx(
              'flex flex-col items-center justify-center gap-1 p-2 min-h-[44px] min-w-[44px] rounded-xl transition-colors',
              pathname.startsWith('/admin') ? 'text-red-600' : 'text-slate-400'
            )}
          >
            <Shield className={clsx('w-6 h-6', pathname.startsWith('/admin') && 'fill-red-50')} />
            <span className="text-[10px] font-bold">Admin</span>
          </Link>
        )}
      </div>
    </>
  );
}
