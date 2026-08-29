'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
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
  Award,
  BookOpen,
  Menu,
  X
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, isPrimary: true },
  { name: 'Projects', href: '/projects', icon: Briefcase, isPrimary: true },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare, isPrimary: true },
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

  const isAdmin = user?.email === 'ebaderabdul@gmail.com' || profile?.role === 'admin';

  const primaryNavItems = navItems.filter(item => item.isPrimary);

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

      {/* Mobile Menu Drawer/Modal */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[60] bg-white/95 backdrop-blur-xl animate-in slide-in-from-bottom-full duration-300 flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[#00629B] flex items-center justify-center text-white font-bold text-lg">
                I
              </div>
              <span className="font-bold text-slate-900 tracking-tight">Menu</span>
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-3">
              {navItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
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
              
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={clsx(
                    'flex flex-col items-center justify-center gap-3 p-4 rounded-2xl transition-all',
                    pathname.startsWith('/admin')
                      ? 'bg-red-50/80 text-red-600 ring-1 ring-red-100/50' 
                      : 'bg-white shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)] text-slate-600'
                  )}
                >
                  <Shield className={clsx('w-8 h-8', pathname.startsWith('/admin') ? 'text-red-600' : 'text-slate-400')} />
                  <span className="text-xs font-bold text-center">Admin</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (Smart & Minimal) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-50 flex items-center justify-around px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.1)]">
        {primaryNavItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={clsx(
                'flex flex-col items-center justify-center gap-1.5 p-2 min-h-[44px] min-w-[56px] rounded-xl transition-all',
                isActive ? 'text-[#00629B]' : 'text-slate-400 hover:text-slate-600'
              )}
            >
              <item.icon className={clsx('w-6 h-6', isActive && 'fill-blue-50')} />
              <span className="text-[10px] font-bold">{item.name}</span>
            </Link>
          );
        })}
        
        {/* Menu Toggle Button */}
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1.5 p-2 min-h-[44px] min-w-[56px] rounded-xl transition-all text-slate-400 hover:text-slate-600"
        >
          <Menu className="w-6 h-6" />
          <span className="text-[10px] font-bold">Menu</span>
        </button>
      </div>
    </>
  );
}

