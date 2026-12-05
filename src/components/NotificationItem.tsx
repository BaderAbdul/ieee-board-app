import { AppNotification } from '@/lib/hooks';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import {  Check, Info, Calendar, CheckSquare, Briefcase, Megaphone } from 'lucide-react';
import clsx from 'clsx';
import Link from 'next/link';

interface NotificationItemProps {
  notification: AppNotification;
  isRead: boolean;
  onMarkAsRead: (id: string, e: React.MouseEvent) => void;
}

export function NotificationItem({ notification, isRead, onMarkAsRead }: NotificationItemProps) {

  const getIcon = (type?: string) => {
    switch (type) {
      case 'event': return <Calendar className="w-5 h-5 md:w-6 md:h-6" />;
      case 'task': return <CheckSquare className="w-5 h-5 md:w-6 md:h-6" />;
      case 'project': return <Briefcase className="w-5 h-5 md:w-6 md:h-6" />;
      case 'announcement': return <Megaphone className="w-5 h-5 md:w-6 md:h-6" />;
      case 'system':
      default:
        return <Info className="w-5 h-5 md:w-6 md:h-6" />;
    }
  };

  const content = (
    <div
      className={clsx(
        "p-4 md:p-6 pl-16 md:pl-20 transition-colors group flex gap-4 md:gap-6",
        isRead ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50/60'
      )}
    >
      <div className={clsx(
        "w-10 h-10 md:w-12 md:h-12 rounded-full shrink-0 flex items-center justify-center border-2",
        isRead ? 'bg-slate-50 border-slate-100 text-slate-400' : 'bg-white border-blue-200 text-[#00629B] shadow-sm'
      )}>
        {getIcon(notification.type)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-4 mb-1">
          <h4 className={clsx(
            "text-base md:text-lg leading-snug",
            isRead ? 'font-medium text-slate-700' : 'font-bold text-slate-900'
          )}>
            {notification.title}
          </h4>

        </div>
        <p className="text-sm md:text-base text-slate-600 leading-relaxed mb-3">
          {notification.message}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
            <div className={clsx("w-1.5 h-1.5 rounded-full", isRead ? "bg-slate-300" : "bg-blue-500")}></div>
            {notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true, locale: ar }) : 'الآن'}
          </span>


        </div>
      </div>
    </div>
  );

  return (
    <div className="relative">
      {notification.link ? (
        <Link href={notification.link} className="block w-full text-right focus-visible:outline-2 focus-visible:outline-[#00629B] focus-visible:-outline-offset-2">
          {content}
        </Link>
      ) : content}
      {!isRead && (
        <button type="button" onClick={event => onMarkAsRead(notification.id, event)}
          aria-label="تحديد كمقروء" title="تحديد كمقروء"
          className="absolute top-4 left-3 md:top-6 md:left-5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-green-700 focus-visible:outline-2 focus-visible:outline-[#00629B]">
          <Check className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
