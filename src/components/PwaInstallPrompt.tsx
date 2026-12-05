'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { Download, X, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const subscribeToBrowser = () => () => {};

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const isIOS = useSyncExternalStore(subscribeToBrowser, () => /iphone|ipad|ipod/i.test(navigator.userAgent), () => false);

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as Navigator & { standalone?: boolean }).standalone) {
      return;
    }

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    
    if (isIosDevice) {
      const hasSeenPrompt = localStorage.getItem('hasSeenPwaPrompt_ios');
      if (!hasSeenPrompt) {
        const timer = setTimeout(() => {
          setShowPrompt(true);
          localStorage.setItem('hasSeenPwaPrompt_ios', 'true');
        }, 2000);
        return () => clearTimeout(timer);
      }
    } else {
      const handler = (e: Event) => {
        e.preventDefault();
        setDeferredPrompt(e as BeforeInstallPromptEvent);
        setShowPrompt(true);
      };

      window.addEventListener('beforeinstallprompt', handler);

      return () => {
        window.removeEventListener('beforeinstallprompt', handler);
      };
    }
  }, []);

  useEffect(() => {
    const handleManualShow = () => {
      setShowPrompt(true);
    };
    window.addEventListener('showPwaInstallPrompt', handleManualShow);
    return () => window.removeEventListener('showPwaInstallPrompt', handleManualShow);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-6 md:right-auto md:w-80 bg-white p-4 rounded-2xl shadow-xl border border-blue-100 z-50 animate-in slide-in-from-bottom-5" dir="rtl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-50 text-[#00629B] shrink-0">
          <Download className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-slate-800 text-sm mb-1">تثبيت التطبيق</h4>
          {isIOS ? (
            <div className="text-xs text-slate-500 leading-relaxed mb-3 space-y-1">
              <p>لتثبيت التطبيق على الآيفون:</p>
              <p className="flex items-center gap-1">1. اضغط على أيقونة المشاركة <Share className="w-3 h-3 inline" /> بالأسفل</p>
              <p>2. اختر <strong>&quot;إضافة للشاشة الرئيسية&quot;</strong></p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed mb-3">قم بتثبيت تطبيق المنصة على جهازك للوصول السريع وتجربة أفضل.</p>
          )}
          <div className="flex gap-2">
            {!isIOS && (
              <button onClick={handleInstallClick} className="flex-1 bg-[#00629B] hover:bg-[#005180] text-white text-xs font-bold py-2 rounded-lg transition-colors">
                تثبيت الآن
              </button>
            )}
            <button onClick={() => setShowPrompt(false)} className="flex-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-lg transition-colors">
              {isIOS ? 'حسناً، فهمت' : 'لاحقاً'}
            </button>
          </div>
        </div>
        <button onClick={() => setShowPrompt(false)} className="text-slate-400 hover:text-slate-600 p-1">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
