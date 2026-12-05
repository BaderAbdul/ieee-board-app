'use client';

import { useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { setTheme, syncTheme, THEME_STORAGE_KEY } from '@/lib/theme';

export function ThemeController() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onDeviceChange = () => syncTheme();
    const onStorageChange = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) syncTheme(true);
    };
    syncTheme();
    media.addEventListener('change', onDeviceChange);
    window.addEventListener('storage', onStorageChange);
    return () => {
      media.removeEventListener('change', onDeviceChange);
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);
  return null;
}

export function ThemeToggle({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <button type="button" aria-label="تبديل الوضع الليلي والنهاري" title="تبديل الوضع الليلي والنهاري"
      onClick={() => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
      className={`theme-toggle flex min-h-[44px] w-full items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 ${collapsed ? 'justify-center' : 'gap-3'}`}>
      <Moon aria-hidden="true" className="theme-when-light h-5 w-5 shrink-0" />
      <Sun aria-hidden="true" className="theme-when-dark h-5 w-5 shrink-0" />
      {!collapsed && <><span className="theme-when-light">الوضع الليلي</span><span className="theme-when-dark">الوضع النهاري</span></>}
    </button>
  );
}
