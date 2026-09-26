"use client";

import { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { useAuth } from '@/context/AuthContext';
import { Calendar as CalendarIcon, Plus, Info, RefreshCw, Code, Users } from 'lucide-react';
import { format } from 'date-fns';

export default function CalendarPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    start: '',
    end: '',
    allDay: false,
    location: '',
    description: ''
  });

  const canEdit = profile?.role === 'admin' || profile?.role === 'manager' || (profile?.areas || []).includes('الفعاليات والبرامج');

  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      // Fetch from 1 month ago to future
      const timeMin = new Date();
      timeMin.setMonth(timeMin.getMonth() - 2);
      const res = await fetch(`/api/calendar?timeMin=${timeMin.toISOString()}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events);
      }
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setIsModalOpen(false);
        setFormData({ title: '', start: '', end: '', allDay: false, location: '', description: '' });
        fetchEvents();
      } else {
        alert("فشل إضافة الحدث");
      }
    } catch (error) {
      console.error(error);
      alert("حدث خطأ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-[#00629B]">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                Semester Calendar
              </h1>
              <p className="text-slate-500" dir="rtl">تقويم الفعاليات</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={fetchEvents}
              className="px-4 py-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors font-medium text-sm flex items-center gap-2 border border-slate-200"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Sync
            </button>
            {canEdit && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-[#00629B] text-white rounded-lg hover:bg-[#004d7a] transition-colors font-medium text-sm flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Event
              </button>
            )}
          </div>
        </div>

        {/* Info banners */}
        <div className="mt-6 flex flex-col md:flex-row gap-4">
          <div className="flex-1 bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
            <Users className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-blue-900 mb-1">Visible to All Members</h3>
              <p className="text-xs text-blue-700/80">Read-only access for general members.</p>
            </div>
          </div>
          <div className="flex-1 bg-amber-50/50 border border-amber-100 rounded-xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900 mb-1">Editors</h3>
              <p className="text-xs text-amber-700/80">Head & Deputy of Programs & Events can edit.</p>
            </div>
          </div>
          <div className="flex-1 bg-green-50/50 border border-green-100 rounded-xl p-4 flex items-start gap-3">
            <Code className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-green-900 mb-1">Calendar Source</h3>
              <p className="text-xs text-green-700/80">Google Calendar Auto-synced.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,listWeek'
          }}
          events={events}
          height="auto"
          eventColor="#00629B"
          eventDisplay="block"
          nowIndicator={true}
          themeSystem="standard"
          buttonText={{
            today: 'Today',
            month: 'Month',
            week: 'Week',
            list: 'Schedule'
          }}
          eventContent={(eventInfo) => {
            return (
              <div className="px-2 py-1 text-xs truncate font-medium">
                {eventInfo.timeText && <span className="mr-1 opacity-75">{eventInfo.timeText}</span>}
                {eventInfo.event.title}
              </div>
            );
          }}
        />
      </div>

      {/* Add Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200" dir="rtl">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">إضافة فعالية جديدة</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:bg-slate-100 p-2 rounded-lg transition-colors">
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            
            <form onSubmit={handleAddEvent} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">عنوان الفعالية</label>
                <input 
                  required 
                  type="text" 
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
                />
              </div>
              
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <input 
                  type="checkbox" 
                  id="allDay"
                  checked={formData.allDay}
                  onChange={e => setFormData({...formData, allDay: e.target.checked})}
                  className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" 
                />
                <label htmlFor="allDay" className="text-sm font-medium text-slate-700 cursor-pointer">فعالية ليوم كامل (All Day)</label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">وقت البدء</label>
                  <input 
                    required 
                    type={formData.allDay ? "date" : "datetime-local"} 
                    value={formData.start}
                    onChange={e => setFormData({...formData, start: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">وقت الانتهاء</label>
                  <input 
                    type={formData.allDay ? "date" : "datetime-local"} 
                    value={formData.end}
                    onChange={e => setFormData({...formData, end: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">المكان (اختياري)</label>
                <input 
                  type="text" 
                  value={formData.location}
                  onChange={e => setFormData({...formData, location: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">الوصف (اختياري)</label>
                <textarea 
                  rows={3}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none resize-none" 
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium text-sm"
                >
                  إلغاء
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-[#00629B] text-white rounded-lg hover:bg-[#004d7a] transition-colors font-medium text-sm flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? 'جاري الإضافة...' : 'إضافة الفعالية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
