'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications, usePushNotifications } from '@/lib/hooks';
import { Bell, ArrowRight, Settings, Filter } from 'lucide-react';
import Link from 'next/link';
import { NotificationItem } from '@/components/NotificationItem';
import clsx from 'clsx';
import toast from 'react-hot-toast';

type FilterType = 'all' | 'event' | 'task' | 'project' | 'system';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notifications, loading, markAsRead } = useNotifications(user?.uid);
  const [markingAll, setMarkingAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const { configured, status: pushStatus, error: pushError, enablePush } = usePushNotifications(user?.uid);
  const [showSettings, setShowSettings] = useState(false); // Can be used later for a settings modal

  const unreadCount = notifications.filter(n => !n.readBy.includes(user?.uid || '')).length;

  const handleMarkAsRead = async (id: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user?.uid) return;
    try { await markAsRead(id, user.uid); }
    catch { toast.error('تعذر تحديث الإشعار. حاول مرة أخرى.'); }
  };

  const handleMarkAllAsRead = async () => {
    if (!user?.uid || markingAll) return;
    setMarkingAll(true);
    try {
      await Promise.all(notifications.filter(n => !n.readBy.includes(user.uid)).map(n => markAsRead(n.id, user.uid)));
      toast.success('تم تحديد الإشعارات كمقروءة');
    } catch { toast.error('تعذر تحديث بعض الإشعارات. حاول مرة أخرى.'); }
    finally { setMarkingAll(false); }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'all') return true;
    return n.type === activeFilter;
  });

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500" dir="rtl">

      <div className="ui-page-header">
        <div>
          <h1 className="ui-title text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Bell className="w-8 h-8 text-[#00629B]" />
            الإشعارات
          </h1>
          <p className="ui-description">متابعة التحديثات والمهام والفعاليات الجديدة.</p>
        </div>
        <div className="flex gap-2">
          {/* Settings button placeholder for later extension */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-600"
            title="إعدادات الإشعارات"
          >
            <Settings className="w-6 h-6" />
          </button>
          <Link href="/" aria-label="العودة للرئيسية" className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-600">
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </div>

      {showSettings && (
        <div className="glass-card p-6 mb-6">
          <h3 className="font-bold text-lg mb-4">إعدادات الإشعارات</h3>
          <p className="text-sm text-slate-600 mb-4">
            {configured ? 'فعّل إشعارات الجهاز لتصلك التحديثات خارج التطبيق.' : 'إشعارات الجهاز غير متاحة حالياً. ستجد جميع تحديثاتك داخل التطبيق.'}
          </p>
          {configured && <button type="button" onClick={enablePush} disabled={pushStatus === 'loading' || pushStatus === 'enabled'} className="min-h-11 bg-[#00629B] text-white px-4 py-2 rounded-lg disabled:opacity-60">
            {pushStatus === 'enabled' ? 'تم تفعيل الإشعارات' : pushStatus === 'loading' ? 'جاري التفعيل...' : 'تفعيل إشعارات الجهاز'}
          </button>}
          {pushError && <p role="alert" className="my-3 text-red-700">{pushError}</p>}
          <button
            onClick={() => setShowSettings(false)}
            className="px-4 py-2 bg-slate-100 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            إغلاق
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {(['all', 'event', 'task', 'project', 'system'] as FilterType[]).map(filter => (
          <button
            key={filter}
            aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(filter)}
            className={clsx(
              "min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-all",
              activeFilter === filter
                ? "bg-[#00629B] text-white shadow-md"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            )}
          >
            {filter === 'all' && 'الكل'}
            {filter === 'event' && 'الفعاليات'}
            {filter === 'task' && 'المهام'}
            {filter === 'project' && 'المشاريع'}
            {filter === 'system' && 'النظام'}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 md:p-6 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400" />
            <span className="font-bold text-slate-800 text-lg">
              {activeFilter === 'all' && 'كل الإشعارات'}
              {activeFilter === 'event' && 'إشعارات الفعاليات'}
              {activeFilter === 'task' && 'إشعارات المهام'}
              {activeFilter === 'project' && 'إشعارات المشاريع'}
              {activeFilter === 'system' && 'إشعارات النظام'}
            </span>
            {unreadCount > 0 && activeFilter === 'all' && (
              <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-xs font-bold mr-2">
                {unreadCount} جديد
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              disabled={markingAll} onClick={handleMarkAllAsRead}
              className="ui-button text-[#00629B] hover:bg-blue-50 disabled:opacity-50"
            >
              {markingAll ? 'جاري التحديث...' : 'تحديد الكل كمقروء'}
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">جاري التحميل...</div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-8 sm:p-16 text-center flex flex-col items-center justify-center text-slate-400">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-slate-300" />
              </div>
              <p className="text-lg font-medium text-slate-600 mb-1">لا توجد إشعارات حالياً</p>
              <p className="text-sm">أنت على اطلاع بكل ما هو جديد!</p>
            </div>
          ) : (
            filteredNotifications.map(notif => (
              <NotificationItem
                key={notif.id}
                notification={notif}
                isRead={notif.readBy.includes(user.uid)}
                onMarkAsRead={handleMarkAsRead}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
