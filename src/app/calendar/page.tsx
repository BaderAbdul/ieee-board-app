"use client";

import { useState, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import type { AudienceConfig } from '@/lib/audience';
import { eventLink } from '@/lib/links';
import { useAuth } from '@/context/AuthContext';
import {
  Calendar as CalendarIcon, Plus, Video, MapPin, X,
  Trash2, Edit, Clock, ExternalLink, Filter, CheckCircle
} from 'lucide-react';
import {
  format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek,
  endOfWeek, isSameMonth, isSameDay, eachDayOfInterval, isToday
} from 'date-fns';
import { ar } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { useEvents, useDepartments, useTasks, useProjects, useProjectTasks, CalendarEvent } from '@/lib/hooks';
import { buildUnifiedCalendar, UnifiedCalendarItem } from '@/lib/calendar-utils';
import { notify } from '@/lib/notify';
import { clsx } from 'clsx';
import Link from 'next/link';
import { DialogSurface } from '@/components/DialogSurface';
import { calendarStatus } from '@/lib/calendar-utils';

function CalendarContent() {
  const params = useSearchParams();
  const router = useRouter();
  const linkedEventId = params.get('event');
  const { profile } = useAuth();
  const { events, addEvent, updateEvent, deleteEvent } = useEvents();
  const { departments } = useDepartments();
  const { tasks } = useTasks();
  const { projects } = useProjects();
  const { projectTasks } = useProjectTasks();

  const [showEvents, setShowEvents] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [showProjects, setShowProjects] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualSelectedItem, setSelectedItem] = useState<UnifiedCalendarItem | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [viewingDay, setViewingDay] = useState<Date | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    start: '',
    end: '',
    allDay: false,
    eventType: 'both',
    location: '',
    description: '',
    meetingLink: '',
    visibility: 'public',
    targetDepartments: [] as string[],
    targetRole: 'all',
    sendNotification: true
  });

  const canEdit = profile?.role === 'admin' || profile?.role === 'manager';
  const isLeader = profile?.role === 'admin' || profile?.role === 'manager' || profile?.position?.includes('رئيس') || profile?.position?.includes('نائب');

  // Filter events
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      if (profile?.role === 'admin' || profile?.role === 'manager') return true;
      if (event.visibility === 'public') return true;
      if (event.visibility === 'leaders' && isLeader) return true;
      if (event.visibility === 'department') {
        const userAreas = profile?.areas || (profile?.area ? [profile.area] : []);
        const inTargetDept = (event.targetDepartments || []).some(d => userAreas.includes(d));
        if (!inTargetDept) return false;
        if (event.targetRole === 'leaders' && !isLeader) return false;
        if (event.targetRole === 'members' && isLeader) return false;
        return true;
      }
      return false;
    });
  }, [events, profile, isLeader]);

  // Aggregate Unified Items
  const unifiedItems = useMemo(() => {
    return buildUnifiedCalendar(
      showEvents ? filteredEvents : [],
      showTasks ? tasks : [],
      showProjects ? projects : [],
      showProjects ? projectTasks : []
    );
  }, [filteredEvents, tasks, projects, projectTasks, showEvents, showTasks, showProjects]);

  const linkedItem = linkedEventId
    ? buildUnifiedCalendar(filteredEvents, [], [], []).find(item => item.source.id === linkedEventId)
    : undefined;
  const selectedItem = manualSelectedItem || linkedItem || null;
  const closeSelectedItem = () => {
    setSelectedItem(null);
    if (linkedEventId) router.replace('/calendar', { scroll: false });
  };

  // Calendar Grid
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday start
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  const handleDayClick = (day: Date) => {
    if (!canEdit) return;

    // Default to a sane time (e.g. 10 AM)
    const startD = new Date(day);
    startD.setHours(10, 0, 0, 0);
    const endD = new Date(day);
    endD.setHours(11, 0, 0, 0);

    // Format to yyyy-MM-ddThh:mm for datetime-local
    const dtFormat = "yyyy-MM-dd'T'HH:mm";

    setFormData({
      title: '', start: format(startD, dtFormat), end: format(endD, dtFormat),
      allDay: false, eventType: 'both', location: '', description: '', meetingLink: '',
      visibility: 'public', targetDepartments: [], targetRole: 'all', sendNotification: true
    });
    setEditingEventId(null);
    setIsModalOpen(true);
  };

  const handleEditClick = () => {
    if (!selectedItem || selectedItem.type !== 'event') return;
    const ev = selectedItem.source as CalendarEvent;

    const dtFormat = "yyyy-MM-dd'T'HH:mm";
    const dateFormat = "yyyy-MM-dd";

    setFormData({
      title: ev.title,
      start: ev.allDay ? format(new Date(ev.start), dateFormat) : format(new Date(ev.start), dtFormat),
      end: ev.end ? (ev.allDay ? format(new Date(ev.end), dateFormat) : format(new Date(ev.end), dtFormat)) : '',
      allDay: ev.allDay || false,
      eventType: ev.eventType || 'both',
      location: ev.location || '',
      description: ev.description || '',
      meetingLink: ev.meetingLink || '',
      visibility: ev.visibility || 'public',
      targetDepartments: ev.targetDepartments || [],
      targetRole: ev.targetRole || 'all',
      sendNotification: false // Don't spam notifications on edit by default
    });
    setEditingEventId(ev.id);
    closeSelectedItem();
    setIsModalOpen(true);
  };

  const handleDeleteClick = async () => {
    if (!selectedItem || selectedItem.type !== 'event') return;
    if (!confirm('هل أنت متأكد من حذف هذه الفعالية؟')) return;

    const ev = selectedItem.source as CalendarEvent;

    try {
      await deleteEvent(ev.id);

      // Sync Delete to Google Calendar if it was public and had googleEventId
      if (ev.visibility === 'public' && ev.googleEventId) {
        const webhookUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
        if (webhookUrl) {
          fetch(webhookUrl, {
            method: 'POST',
            body: JSON.stringify({
              action: 'send_notifications',
              add_to_calendar: true,
              calendar_action: 'delete',
              calendar_event: { id: ev.googleEventId }
            })
          }).catch(console.error);
        }
      }

      if (formData.sendNotification) {
         await notify({
            title: `تم إلغاء الفعالية: ${ev.title}`,
            body: `تم إلغاء الفعالية المجدولة.`,
            audience: ev.visibility === 'public' ? { type: 'public' } :
                      ev.visibility === 'leaders' ? { type: 'leaders' } :
                      { type: 'department', departmentIds: ev.targetDepartments || [], targetRole: ev.targetRole },
            type: 'event'
         });
      }

      toast.success('تم الحذف بنجاح');
      closeSelectedItem();
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.start) return;

    setIsSubmitting(true);
    try {
      const payload: Omit<CalendarEvent, 'id' | 'createdAt'> = {
        title: formData.title,
        start: formData.start, // stored as string for exact literal time preservation
        end: formData.end || formData.start,
        allDay: formData.allDay,
        eventType: formData.eventType,
        location: formData.eventType !== 'online' ? formData.location : '',
        description: formData.description,
        meetingLink: formData.eventType !== 'in-person' ? formData.meetingLink : '',
        visibility: formData.visibility as CalendarEvent['visibility'],
        targetDepartments: formData.visibility === 'department' ? formData.targetDepartments : [],
        targetRole: formData.visibility === 'department' ? formData.targetRole as CalendarEvent['targetRole'] : 'all',
      };

      let currentEventId = editingEventId;
      let existingGoogleId = '';

      if (!editingEventId) {
        payload.createdByEmail = profile?.email;
        payload.createdByName = profile?.name;
        const docRef = await addEvent(payload);
        currentEventId = docRef.id;
      } else {
        const existingEvent = events.find(ev => ev.id === editingEventId);
        existingGoogleId = existingEvent?.googleEventId || '';
        await updateEvent(editingEventId, payload);
      }

      // 1. Google Calendar Sync
      if (formData.visibility === 'public') {
        const webhookUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
        if (webhookUrl) {
          const actionStr = editingEventId ? (existingGoogleId ? 'update' : 'add') : 'add';
          const startDateTime = new Date(formData.start);
          const endDateTime = formData.allDay
              ? new Date(startDateTime.getTime() + 24 * 60 * 60 * 1000)
              : new Date(formData.end || formData.start);

          fetch(webhookUrl, {
            method: 'POST',
            body: JSON.stringify({
              action: 'send_notifications',
              add_to_calendar: true,
              calendar_action: actionStr,
              calendar_event: {
                id: existingGoogleId,
                title: formData.title,
                start: startDateTime.toISOString(),
                end: endDateTime.toISOString(),
                description: formData.description,
                location: formData.eventType === 'online' ? formData.meetingLink : formData.location
              }
            })
          }).then(res => res.json()).then(data => {
            if (data.googleEventId && currentEventId) {
               updateEvent(currentEventId, { googleEventId: data.googleEventId });
            }
          }).catch(console.error);
        }
      }

      // 2. In-App Notifications
      if (formData.sendNotification) {
         let audienceConfig: AudienceConfig = { type: 'public' };
         if (formData.visibility === 'leaders') audienceConfig = { type: 'leaders' };
         if (formData.visibility === 'department') audienceConfig = { type: 'department', departmentIds: formData.targetDepartments, targetRole: formData.targetRole as AudienceConfig['targetRole'] };

         await notify({
            title: editingEventId ? `تحديث فعالية: ${formData.title}` : `فعالية جديدة: ${formData.title}`,
            body: `موعد تمت جدولته${formData.allDay ? ' ليوم كامل' : ` في تمام ${format(new Date(formData.start), 'HH:mm')}`}.`,
            link: eventLink(currentEventId!),
            audience: audienceConfig,
            type: 'event'
         });
      }

      toast.success(editingEventId ? 'تم تعديل الفعالية بنجاح' : 'تم إضافة الفعالية بنجاح');
      setIsModalOpen(false);
      setEditingEventId(null);
    } catch (err) {
      console.error(err);
      toast.error('حدث خطأ أثناء حفظ الفعالية');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1600px] mx-auto pb-20">
      {/* Header and Controls */}
      <div className="ui-page-header">
        <div className="flex items-center gap-3">
          <div className="bg-blue-50 text-[#00629B] p-3 rounded-xl">
            <CalendarIcon className="w-6 h-6 text-[#00629B]" />
          </div>
          <div>
            <h1 className="ui-title">التقويم الموحد</h1>
            <p className="text-slate-500 text-sm font-medium">مواعيد المهام، المشاريع، والفعاليات</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex w-full sm:w-auto justify-between items-center bg-slate-50 border border-slate-200 rounded-xl p-1 shadow-sm">
            <button onClick={prevMonth} className="px-3 sm:px-4 py-2 min-h-[44px] text-slate-600 hover:text-[#00629B] hover:bg-white rounded-lg transition-all font-bold">السابق</button>
            <button onClick={goToToday} className="px-3 sm:px-6 py-2 min-h-[44px] text-[#00629B] font-black hover:bg-white rounded-lg transition-all mx-1">{format(currentDate, 'MMMM yyyy', { locale: ar })}</button>
            <button onClick={nextMonth} className="px-3 sm:px-4 py-2 min-h-[44px] text-slate-600 hover:text-[#00629B] hover:bg-white rounded-lg transition-all font-bold">التالي</button>
          </div>

          {canEdit && (
            <button
              onClick={() => {
                setEditingEventId(null);
                setFormData({
                  title: '', start: '', end: '', allDay: false, eventType: 'both', location: '', description: '', meetingLink: '', visibility: 'public', targetDepartments: [], targetRole: 'all', sendNotification: true
                });
                setIsModalOpen(true);
              }}
              className="ui-button ui-button-primary shrink-0"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة فعالية</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-500 mr-2">
          <Filter className="w-4 h-4" /> تصفية:
        </div>
        <button
          onClick={() => setShowEvents(!showEvents)}
          className={clsx("px-4 py-2 rounded-xl text-sm font-bold transition-all border", showEvents ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50")}
        >
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> الفعاليات</div>
        </button>
        <button
          onClick={() => setShowTasks(!showTasks)}
          className={clsx("px-4 py-2 rounded-xl text-sm font-bold transition-all border", showTasks ? "bg-orange-50 text-orange-700 border-orange-200 shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50")}
        >
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div> مهام الأقسام</div>
        </button>
        <button
          onClick={() => setShowProjects(!showProjects)}
          className={clsx("px-4 py-2 rounded-xl text-sm font-bold transition-all border", showProjects ? "bg-purple-50 text-purple-700 border-purple-200 shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50")}
        >
          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div> المشاريع وتسليماتها</div>
        </button>
      </div>

      {/* Mobile agenda keeps full titles and actions readable. */}
      <section className="md:hidden space-y-3" dir="rtl" aria-label="أجندة الشهر">
        {unifiedItems.filter(item => isSameMonth(item.start, currentDate)).length === 0 && (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-600">لا توجد مواعيد في هذا الشهر.</p>
        )}
        {unifiedItems.filter(item => isSameMonth(item.start, currentDate)).sort((a, b) => a.start.getTime() - b.start.getTime()).map(item => (
          <button key={item.id} type="button" onClick={() => setSelectedItem(item)}
            className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-sm focus-visible:outline-2 focus-visible:outline-[#00629B]">
            <span className="block text-sm text-slate-600 mb-2">{format(item.start, 'EEEE، d MMMM', { locale: ar })} · {item.allDay ? 'اليوم كامل' : format(item.start, 'HH:mm')}</span>
            <span className="block font-bold text-slate-900 break-words">{item.title}</span>
            {item.extendedProps?.status && <span className={`mt-3 inline-block rounded-lg border px-3 py-1 text-xs ${calendarStatus(item.extendedProps.status).className}`}>{calendarStatus(item.extendedProps.status).label}</span>}
          </button>
        ))}
      </section>
      {/* Calendar Grid */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Days Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
          {['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((day) => (
            <div key={day} className="py-4 text-center font-black text-sm text-slate-600">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 auto-rows-fr bg-slate-100 gap-[1px]">
          {calendarDays.map((day) => {
            const isSelectedMonth = isSameMonth(day, currentDate);
            const isCurrentDay = isToday(day);

            // Get items for this day
            const dayItems = unifiedItems.filter(item => isSameDay(item.start, day));
            const displayItems = dayItems.slice(0, 3);
            const extraItems = dayItems.length > 3 ? dayItems.length - 3 : 0;

            return (
              <div
                key={day.toString()}
                className={clsx(
                  "min-h-[140px] bg-white p-2 transition-colors cursor-pointer group hover:bg-slate-50",
                  !isSelectedMonth && "bg-slate-50/50 text-slate-400"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <button type="button" disabled={!canEdit} aria-label={`إضافة فعالية في ${format(day, 'd MMMM yyyy', { locale: ar })}`} onClick={() => handleDayClick(day)} className={clsx(
                    "w-11 h-11 flex items-center justify-center rounded-full text-sm font-bold transition-all",
                    isCurrentDay
                      ? "bg-[#00629B] text-white shadow-md"
                      : "text-slate-700 group-hover:bg-slate-100"
                  )}>
                    {format(day, 'd')}
                  </button>

                  {dayItems.length > 0 && (
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
                      {dayItems.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {displayItems.map((item) => (
                    <button type="button"
                      key={item.id}
                      onClick={(e) => { e.stopPropagation(); setSelectedItem(item); }}
                      className={clsx(
                        "w-full text-right min-h-[44px] px-2 py-1.5 rounded-lg text-xs font-bold truncate transition-transform hover:scale-[1.02] shadow-sm border",
                        item.type === 'event' ? "bg-blue-50 text-blue-700 border-blue-200" :
                        (item.type === 'task' && item.extendedProps?.isOverdue) ? "bg-red-50 text-red-700 border-red-200" :
                        item.type === 'task' ? "bg-orange-50 text-orange-700 border-orange-200" :
                        item.type === 'project' ? "bg-purple-50 text-purple-700 border-purple-200" :
                        "bg-red-50 text-red-700 border-red-200"
                      )}
                      title={item.title}
                    >
                      <div className="flex items-center gap-1.5">
                        {!item.allDay && <span className="opacity-70 text-xs shrink-0">{format(item.start, 'HH:mm')}</span>}
                        {item.extendedProps?.status && (
                          <span className={clsx(
                            "w-1.5 h-1.5 rounded-full shrink-0",
                            item.extendedProps.status === 'Done' ? "bg-emerald-500" :
                            (item.extendedProps.status === 'In Progress' || item.extendedProps.status === 'Doing') ? "bg-blue-500" :
                            item.extendedProps.status === 'Blocked' ? "bg-red-500" :
                            item.extendedProps.status === 'Review' ? "bg-purple-500" :
                            "bg-slate-400"
                          )} title={calendarStatus(item.extendedProps.status).label} />
                        )}
                        <span className="truncate">{item.title}</span>
                      </div>
                    </button>
                  ))}

                  {extraItems > 0 && (
                    <button type="button"
                      className="w-full min-h-[44px] text-center mt-1 cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); setViewingDay(day); }}
                    >
                      <span className="text-xs font-bold text-slate-400 hover:text-slate-600">
                        + {extraItems} المزيد
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <DialogSurface label="تفاصيل الموعد" onClose={closeSelectedItem}>
          <div className="bg-white rounded-3xl w-full max-w-md mx-auto shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain transform animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className={clsx(
              "p-4 sm:p-6 flex items-start justify-between gap-3 text-white",
              selectedItem.type === 'event' ? "bg-gradient-to-r from-blue-600 to-blue-500" :
              selectedItem.type === 'task' ? "bg-gradient-to-r from-orange-500 to-amber-500" :
              selectedItem.type === 'project' ? "bg-gradient-to-r from-purple-600 to-indigo-600" :
              "bg-gradient-to-r from-red-600 to-rose-500"
            )}>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                  {selectedItem.type === 'event' ? <CalendarIcon className="w-6 h-6" /> :
                   selectedItem.type === 'task' ? <CheckCircle className="w-6 h-6" /> :
                   <CalendarIcon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="text-white/80 text-xs font-bold mb-0.5">
                    {selectedItem.type === 'event' ? 'فعالية مجدولة' :
                     selectedItem.type === 'task' ? 'مهمة قسم' :
                     selectedItem.type === 'project' ? 'موعد نهائي لمشروع' :
                     'تسليمة مشروع'}
                  </div>
                  <h2 className="text-xl font-bold leading-tight break-words min-w-0">{selectedItem.title}</h2>
                </div>
              </div>
              <button aria-label="إغلاق النافذة" onClick={closeSelectedItem} className="min-w-[44px] min-h-[44px] text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">

              <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex flex-col items-center justify-center bg-white w-14 h-14 rounded-xl shadow-sm border border-slate-200 shrink-0">
                  <span className="text-xl font-black text-slate-800 leading-none mb-1">{format(selectedItem.start, 'd')}</span>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{format(selectedItem.start, 'MMM', { locale: ar })}</span>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">{format(selectedItem.start, 'EEEE، d MMMM yyyy', { locale: ar })}</div>
                  {!selectedItem.allDay && (
                    <div className="text-xs font-bold text-[#00629B] mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> الساعة {format(selectedItem.start, 'HH:mm')}
                    </div>
                  )}
                </div>
              </div>

              {selectedItem.extendedProps?.status && (
                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-sm font-bold text-slate-700">الحالة</span>
                  <span className={clsx(
                    "px-3 py-1 rounded-lg text-xs font-bold border",
                    calendarStatus(selectedItem.extendedProps.status).className
                  )}>
                    {calendarStatus(selectedItem.extendedProps.status).label}
                  </span>
                </div>
              )}
              {selectedItem.extendedProps?.description && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">التفاصيل</h4>
                  <p className="text-sm text-slate-600 leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-100 whitespace-pre-wrap">
                    {selectedItem.extendedProps.description}
                  </p>
                </div>
              )}

              {selectedItem.extendedProps?.location && (
                <div className="flex gap-3 text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <MapPin className="w-5 h-5 text-blue-500 shrink-0" />
                  <p className="text-sm font-medium">{selectedItem.extendedProps.location}</p>
                </div>
              )}

              {selectedItem.extendedProps?.meetingLink && (
                <a href={selectedItem.extendedProps.meetingLink} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full bg-blue-50 text-blue-700 p-3 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors border border-blue-200">
                  <Video className="w-4 h-4" /> الانضمام للاجتماع الافتراضي
                </a>
              )}

              {selectedItem.link && selectedItem.type !== 'event' && (
                <Link href={selectedItem.link} className="flex items-center justify-center gap-2 w-full bg-slate-100 text-slate-700 p-3 rounded-xl text-sm font-bold hover:bg-slate-200 transition-colors">
                  <ExternalLink className="w-4 h-4" /> عرض التفاصيل في صفحتها
                </Link>
              )}
            </div>

            {/* Footer Actions (Only for events if user has permission) */}
            {selectedItem.type === 'event' && canEdit && (
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-2">
                <button onClick={handleEditClick} className="flex-1 bg-white border border-slate-200 text-slate-700 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm">
                  <Edit className="w-4 h-4" /> تعديل
                </button>
                <button onClick={handleDeleteClick} className="flex-1 bg-red-50 border border-red-200 text-red-700 py-2.5 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-2 shadow-sm">
                  <Trash2 className="w-4 h-4" /> حذف
                </button>
              </div>
            )}
          </div>
        </DialogSurface>
      )}

      {/* Add/Edit Event Modal */}
      {/* Day Overview Modal */}
      {viewingDay && (
        <DialogSurface label="أجندة اليوم" onClose={() => setViewingDay(null)}>
          <div className="bg-white rounded-3xl w-full max-w-md mx-auto shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain transform animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-xl font-bold text-slate-800">
                أجندة يوم {format(viewingDay, 'd MMMM yyyy', { locale: ar })}
              </h2>
              <button aria-label="إغلاق الأجندة" onClick={() => setViewingDay(null)} className="min-w-[44px] min-h-[44px] p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              {unifiedItems.filter(item => isSameDay(item.start, viewingDay)).length === 0 ? (
                <div className="text-center text-slate-500 py-4">لا توجد مواعيد في هذا اليوم.</div>
              ) : (
                unifiedItems.filter(item => isSameDay(item.start, viewingDay)).map((item) => (
                  <button type="button"
                    key={item.id}
                    onClick={() => { setViewingDay(null); setSelectedItem(item); }}
                    className={clsx(
                      "p-3 rounded-xl border text-sm font-bold cursor-pointer transition-colors shadow-sm flex items-center gap-3 w-full text-right",
                      item.type === 'event' ? "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100" :
                      (item.type === 'task' && item.extendedProps?.isOverdue) ? "bg-red-50 text-red-800 border-red-200 hover:bg-red-100" :
                      item.type === 'task' ? "bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100" :
                      item.type === 'project' ? "bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100" :
                      "bg-red-50 text-red-800 border-red-200 hover:bg-red-100"
                    )}
                  >
                    {!item.allDay && <span className="opacity-70 shrink-0 text-xs bg-white/50 px-2 py-1 rounded-md">{format(item.start, 'HH:mm')}</span>}
                    {item.allDay && <span className="opacity-70 shrink-0 text-xs bg-white/50 px-2 py-1 rounded-md">اليوم كامل</span>}
                    <span className="truncate flex-1">{item.title}</span>
                    {item.extendedProps?.status && (
                      <span className={clsx(
                        "px-2 py-1 rounded-md text-xs whitespace-nowrap border",
                        calendarStatus(item.extendedProps.status).className
                      )}>
                        {calendarStatus(item.extendedProps.status).label}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogSurface>
      )}

      {isModalOpen && (
        <DialogSurface label={editingEventId ? 'تعديل فعالية' : 'فعالية جديدة'} onClose={() => { setIsModalOpen(false); setEditingEventId(null); }}>
          <div className="bg-white rounded-3xl w-full max-w-2xl mx-auto shadow-2xl max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#00629B]" />
                {editingEventId ? 'تعديل فعالية' : 'فعالية جديدة'}
              </h2>
              <button aria-label="إغلاق النافذة" onClick={() => { setIsModalOpen(false); setEditingEventId(null); }} className="min-w-[44px] min-h-[44px] text-slate-400 hover:bg-slate-200 p-2 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="p-6 overflow-y-auto space-y-8 custom-scrollbar">

              <section className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label htmlFor="calendar-field-1" className="block text-sm font-bold text-slate-700 mb-2">عنوان الفعالية <span className="text-red-500">*</span></label>
                    <input id="calendar-field-1" type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all" placeholder="مثال: ورشة عمل التقنية" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="calendar-field-2" className="block text-sm font-bold text-slate-700 mb-2">يبدأ في <span className="text-red-500">*</span></label>
                    <input id="calendar-field-2" type={formData.allDay ? "date" : "datetime-local"} required value={formData.start} onChange={e => setFormData({...formData, start: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all" />
                  </div>
                  <div>
                    <label htmlFor="calendar-field-3" className="block text-sm font-bold text-slate-700 mb-2">ينتهي في</label>
                    <input id="calendar-field-3" type={formData.allDay ? "date" : "datetime-local"} value={formData.end} onChange={e => setFormData({...formData, end: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all" />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-3 rounded-xl border border-slate-200 w-fit">
                  <input type="checkbox" checked={formData.allDay} onChange={e => setFormData({...formData, allDay: e.target.checked})} className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <span className="text-sm font-bold text-slate-700">فعالية ليوم كامل (بدون وقت محدد)</span>
                </label>
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-[#00629B] border-b pb-2">الموقع والنوع</h3>
                <div className="flex flex-wrap gap-4">
                  {['both', 'in-person', 'online'].map(type => (
                    <label key={type} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="eventType" value={type} checked={formData.eventType === type} onChange={e => setFormData({...formData, eventType: e.target.value})} className="text-[#00629B] focus:ring-[#00629B]" />
                      <span className="text-sm font-medium">{type === 'both' ? 'مدمج (حضوري وعن بعد)' : type === 'in-person' ? 'حضوري فقط' : 'عن بعد فقط'}</span>
                    </label>
                  ))}
                </div>

                {['in-person', 'both'].includes(formData.eventType) && (
                  <div>
                    <label htmlFor="calendar-field-4" className="block text-sm font-bold text-slate-700 mb-2">الموقع (حضوري)</label>
                    <input id="calendar-field-4" type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" placeholder="مثال: القاعة الكبرى" />
                  </div>
                )}
                {['online', 'both'].includes(formData.eventType) && (
                  <div>
                    <label htmlFor="calendar-field-5" className="block text-sm font-bold text-slate-700 mb-2">رابط الاجتماع (عن بعد)</label>
                    <input id="calendar-field-5" type="url" value={formData.meetingLink} onChange={e => setFormData({...formData, meetingLink: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" placeholder="https://zoom.us/..." />
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-[#00629B] border-b pb-2">الجمهور المستهدف</h3>
                <div className="flex flex-wrap gap-4">
                  {['public', 'leaders', 'department'].map(vis => (
                    <label key={vis} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="visibility" value={vis} checked={formData.visibility === vis} onChange={e => setFormData({...formData, visibility: e.target.value})} className="text-[#00629B] focus:ring-[#00629B]" />
                      <span className="text-sm font-medium">{vis === 'public' ? 'جميع الأعضاء (عام)' : vis === 'leaders' ? 'القادة فقط' : 'مخصص لأقسام معينة'}</span>
                    </label>
                  ))}
                </div>

                {formData.visibility === 'department' && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">اختر الأقسام</label>
                      <div className="flex flex-wrap gap-2">
                        {departments.map(dept => (
                          <label key={dept.id} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                            <input type="checkbox" checked={formData.targetDepartments.includes(dept.id)} onChange={e => {
                              const updated = e.target.checked ? [...formData.targetDepartments, dept.id] : formData.targetDepartments.filter(id => id !== dept.id);
                              setFormData({...formData, targetDepartments: updated});
                            }} className="rounded text-[#00629B] focus:ring-[#00629B]" />
                            <span className="text-sm font-medium">{dept.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="calendar-field-6" className="block text-sm font-bold text-slate-700 mb-2">الأدوار المستهدفة داخل القسم</label>
                      <select id="calendar-field-6" value={formData.targetRole} onChange={e => setFormData({...formData, targetRole: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm">
                        <option value="all">الجميع (قادة وأعضاء)</option>
                        <option value="leaders">قادة القسم فقط</option>
                        <option value="members">أعضاء القسم فقط</option>
                      </select>
                    </div>
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-[#00629B] border-b pb-2">خيارات إضافية</h3>
                <div>
                  <label htmlFor="calendar-field-7" className="block text-sm font-bold text-slate-700 mb-2">الوصف</label>
                  <textarea id="calendar-field-7" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00629B]/20 focus:border-[#00629B] transition-all resize-none" placeholder="اكتب تفاصيل الفعالية هنا..." />
                </div>

                <label className="flex items-center gap-3 bg-blue-50/50 p-4 rounded-xl border border-blue-100 cursor-pointer">
                  <input type="checkbox" checked={formData.sendNotification} onChange={e => setFormData({...formData, sendNotification: e.target.checked})} className="w-5 h-5 text-[#00629B] rounded focus:ring-[#00629B]" />
                  <div>
                    <span className="block text-sm font-bold text-blue-900">إرسال إشعار للمدعوين</span>
                    <span className="block text-xs text-blue-700/70 mt-0.5">سيتم إرسال إشعار داخل التطبيق وإيميل للمستهدفين.</span>
                  </div>
                </label>

                {formData.visibility === 'public' && (
                  <div className="bg-green-50/50 p-3 rounded-xl border border-green-100 text-green-800 text-xs font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    هذه الفعالية (عامة) وسيتم مزامنتها مع تقويم جوجل الرسمي للنادي.
                  </div>
                )}
              </section>

              <div className="pt-4 border-t border-slate-100 flex gap-3 sticky bottom-0 bg-white">
                <button type="submit" disabled={isSubmitting} className="flex-1 bg-[#00629B] text-white py-3 rounded-xl font-bold hover:bg-[#005180] transition-all shadow-md active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2">
                  {isSubmitting ? 'جاري الحفظ...' : (editingEventId ? 'حفظ التعديلات' : 'إضافة الفعالية')}
                </button>
                <button type="button" onClick={() => { setIsModalOpen(false); setEditingEventId(null); }} className="px-6 bg-slate-100 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-200 transition-colors">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </DialogSurface>
      )}
    </div>
  );
}

export default function CalendarPage() {
  return <Suspense fallback={<p role="status">جاري التحميل...</p>}><CalendarContent /></Suspense>;
}
