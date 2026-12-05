'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, signInWithEmailAndPassword } from 'firebase/auth';
import { ThemeToggle } from '@/components/ThemeToggle';
import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import Image from 'next/image';
import { Target } from 'lucide-react';
import type { UserProfile } from '@/lib/hooks';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;
    let revision = 0;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      const currentRevision = ++revision;
      unsubscribeProfile?.();
      setUser(currentUser);
      setProfile(null);
      setError(null);
      setLoading(Boolean(currentUser));
      if (!currentUser) return;

      const userRef = doc(db, 'users', currentUser.uid);
      unsubscribeProfile = onSnapshot(userRef, (snapshot) => {
        if (currentRevision !== revision) return;
        if (snapshot.exists()) {
          setProfile({ id: snapshot.id, ...snapshot.data() } as UserProfile);
          setLoading(false);
          return;
        }
        // New accounts always wait for an administrator's approval.
        void runTransaction(db, async (transaction) => {
          if ((await transaction.get(userRef)).exists()) return;
          transaction.set(userRef, {
            email: currentUser.email || '',
            name: currentUser.displayName || 'Unknown',
            displayName: currentUser.displayName || 'Unknown',
            position: 'Member',
            area: 'قيد الانتظار',
            focus: 'قيد الانتظار',
            status: 'green',
            role: 'user',
            createdAt: serverTimestamp(),
          });
        }).catch((err) => {
          if (currentRevision !== revision) return;
          console.error('Profile creation failed', err);
          setError('تعذر إنشاء ملفك الشخصي. يرجى المحاولة مرة أخرى.');
          setLoading(false);
        });
      }, (err) => {
        if (currentRevision !== revision) return;
        console.error('Profile subscription failed', err);
        setError('تعذر تحميل ملفك الشخصي. تحقق من الاتصال ثم حاول مرة أخرى.');
        setLoading(false);
      });
    }, (err) => {
      console.error('Authentication failed', err);
      setError('تعذر التحقق من تسجيل الدخول. يرجى المحاولة مرة أخرى.');
      setLoading(false);
    });
    return () => {
      revision++;
      unsubscribeAuth();
      unsubscribeProfile?.();
    };
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Error signing in with Google', error);
      setError('تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out', error);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center" dir="rtl" role="alert">
        <p>{error}</p>
        <div className="w-fit"><ThemeToggle /></div>
        <button className="min-h-11 rounded-xl bg-[#00629B] px-6 py-3 text-white" onClick={() => window.location.reload()}>إعادة المحاولة</button>
        {user && <button className="min-h-11 px-4" onClick={logout}>تسجيل الخروج</button>}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-100 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-[#00629B] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
            <Target className="w-6 h-6 text-[#00629B] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-slate-500 font-bold tracking-wider animate-pulse">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
        <div className="glass-card p-8 max-w-md w-full text-center space-y-6">
          <div className="flex justify-center">
            <Target className="w-16 h-16 text-[#00629B]" />
          </div>
          <ThemeToggle />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">IEEE Qassim Board</h1>
            <p className="text-slate-500">نظام إدارة الفريق التأسيسي. يرجى تسجيل الدخول للوصول إلى لوحة القيادة.</p>
          </div>
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 text-slate-700 px-4 py-3 rounded-xl font-bold hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Image unoptimized width={20} height={20} src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            تسجيل الدخول باستخدام Google
          </button>
          {process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true' && (
            <button className="min-h-11 px-4 py-2 rounded-xl border" onClick={async () => {
              try { await signInWithEmailAndPassword(auth, 'review@example.test', 'local-review-only'); }
              catch { setError('تعذر الدخول للحساب التجريبي المحلي.'); }
            }}>دخول تجريبي محلي</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
