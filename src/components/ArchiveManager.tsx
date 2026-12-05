'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Archive, Search, Briefcase, CheckSquare, RotateCcw, Trash2, ArrowUpLeft, CalendarDays, Users, X, LoaderCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Department, Project, Task } from '@/lib/hooks';
import { buildArchiveEntries, filterArchiveEntries, type ArchiveEntry, type ArchiveFilters } from '@/lib/archive';
import { projectLink, taskLink } from '@/lib/links';
import { calendarStatus } from '@/lib/calendar-utils';
import { ConfirmDeleteModal } from '@/components/Modals';

const PAGE_SIZE = 8;
export function ArchiveManager({ tasks, projects, departments, loading, error, onRestore, onDelete }: {
  tasks: Task[]; projects: Project[]; departments: Department[]; loading: boolean; error: string | null;
  onRestore: (entry: ArchiveEntry) => Promise<void>; onDelete: (entry: ArchiveEntry) => Promise<void>;
}) {
  const [filters, setFilters] = useState<ArchiveFilters>({ type: 'all', search: '', department: '', sort: 'newest' });
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArchiveEntry | null>(null);
  const entries = useMemo(() => buildArchiveEntries(tasks, projects, departments), [tasks, projects, departments]);
  const results = useMemo(() => filterArchiveEntries(entries, filters), [entries, filters]);
  const areas = [...new Map(entries.flatMap(entry => entry.departments).map(area => [area.id, area])).values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = results.slice(start, start + PAGE_SIZE);
  const hasFilters = filters.search !== '' || filters.department !== '' || filters.type !== 'all';
  const setFilter = (patch: Partial<ArchiveFilters>) => { setFilters(current => ({ ...current, ...patch })); setPage(1); };
  const clearFilters = () => { setFilters({ type: 'all', search: '', department: '', sort: 'newest' }); setPage(1); };
  const restore = async (entry: ArchiveEntry) => {
    if (pending) return;
    setPending(entry.key);
    try { await onRestore(entry); toast.success(`تمت استعادة ${entry.type === 'project' ? 'المشروع' : 'المهمة'} بنجاح`); }
    catch { toast.error('تعذرت الاستعادة. حاول مرة أخرى.'); }
    finally { setPending(null); }
  };
  const confirmDelete = async () => {
    if (!deleteTarget || pending) return;
    setPending(deleteTarget.key);
    try { await onDelete(deleteTarget); setDeleteTarget(null); }
    finally { setPending(null); }
  };

  return (
    <section className="space-y-5 border-t border-slate-200 pt-7" dir="rtl" aria-labelledby="archive-title">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#00629B]"><Archive className="h-6 w-6" /></span><div><h2 id="archive-title" className="text-xl font-bold text-slate-900">الأرشيف (Archives)</h2><p className="ui-description mt-1">السجلات السابقة، مرتبة وسهلة الوصول والاستعادة.</p></div></div>
        {!loading && !error && <span className="ui-badge bg-slate-100 text-slate-600 px-3 py-2">{entries.length} عنصر مؤرشف</span>}
      </header>
      <div className="ui-surface overflow-hidden">
        <div className="p-4 sm:p-5 space-y-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex flex-wrap gap-2" aria-label="نوع السجلات المؤرشفة">
            {([{ value: 'all', label: 'الكل', icon: Archive }, { value: 'project', label: 'المشاريع', icon: Briefcase }, { value: 'task', label: 'المهام', icon: CheckSquare }] as const).map(tab => <button type="button" key={tab.value} aria-pressed={filters.type === tab.value} onClick={() => setFilter({ type: tab.value })} className={`ui-button ${filters.type === tab.value ? 'ui-button-primary' : 'ui-button-secondary'}`}><tab.icon className="w-4 h-4" />{tab.label}<span className={`rounded-md px-1.5 py-0.5 text-xs ${filters.type === tab.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{entries.filter(entry => tab.value === 'all' || entry.type === tab.value).length}</span></button>)}
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <label className="ui-search bg-white"><Search className="w-4 h-4 text-slate-500 shrink-0" /><span className="sr-only">البحث في الأرشيف</span><input type="search" placeholder="ابحث بالعنوان، المسؤول أو المشروع..." value={filters.search} onChange={event => setFilter({ search: event.target.value })} /></label>
            <select aria-label="تصفية الأرشيف حسب القسم" value={filters.department} onChange={event => setFilter({ department: event.target.value })} className="min-w-0 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">كل الأقسام</option>{areas.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}</select>
            <select aria-label="ترتيب الأرشيف" value={filters.sort} onChange={event => setFilter({ sort: event.target.value as ArchiveFilters['sort'] })} className="min-w-0 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="newest">الأحدث إنشاءً</option><option value="title">العنوان: أ–ي</option><option value="deadline">الموعد الأقرب</option></select>
          </div>
          {hasFilters && <button type="button" onClick={clearFilters} className="ui-text-link min-h-[44px] text-xs"><X className="w-4 h-4" />مسح البحث والفلاتر</button>}
        </div>
        {loading ? <p role="status" className="p-8 text-center text-sm text-slate-600">جاري تحميل الأرشيف...</p> : error ? <div role="alert" className="p-6"><p className="text-sm text-red-700 mb-3">تعذر تحميل الأرشيف. تحقق من الاتصال وأعد المحاولة.</p><button type="button" className="ui-button ui-button-secondary" onClick={() => window.location.reload()}>إعادة المحاولة</button></div> : results.length === 0 ? <div className="ui-empty"><Archive className="w-10 h-10 text-slate-400" /><h3>{entries.length ? 'لا توجد نتائج مطابقة' : 'الأرشيف فارغ حاليًا'}</h3><p>{entries.length ? 'جرّب عنوانًا آخر أو غيّر الفلاتر.' : 'ستظهر هنا المشاريع والمهام عند أرشفتها.'}</p>{hasFilters && <button type="button" onClick={clearFilters} className="ui-button ui-button-secondary">عرض كل الأرشيف</button>}</div> : <>
          <div className="divide-y divide-slate-100">
            {visible.map(entry => {
              const Icon = entry.type === 'project' ? Briefcase : CheckSquare;
              const href = entry.type === 'project' ? projectLink(entry.id) : taskLink(entry.id);
              const status = entry.type === 'task' ? calendarStatus(entry.status) : { label: entry.status === 'green' ? 'على المسار' : entry.status === 'yellow' ? 'تحتاج متابعة' : entry.status === 'red' ? 'متعثرة' : 'مؤرشف', className: 'bg-slate-100 text-slate-600 border-slate-200' };
              return <article key={entry.key} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 hover:bg-slate-50/40 transition-colors">
                <div className="flex items-start gap-3 min-w-0 flex-1"><span className={`flex h-11 w-11 items-center justify-center shrink-0 rounded-xl border ${entry.type === 'project' ? 'bg-blue-50 border-blue-100 text-[#00629B]' : 'bg-slate-50 border-slate-200 text-slate-500'}`}><Icon className="w-5 h-5" /></span><div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2"><span className="text-xs font-bold text-slate-500">{entry.type === 'project' ? 'مشروع' : 'مهمة'}</span><span className={`ui-badge border ${status.className}`}>{status.label}</span></div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base break-words"><Link href={href} className="hover:text-[#00629B]">{entry.title}</Link></h3>
                  {entry.description && <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mt-1">{entry.description}</p>}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 mt-3">
                    {entry.owners.length > 0 && <span className="inline-flex items-start gap-1.5"><Users className="w-3.5 h-3.5 shrink-0" />{entry.owners.join('، ')}</span>}
                    {entry.deadline && <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />الموعد: <bdi>{entry.deadline}</bdi></span>}
                    {entry.projectTitle && <span className="inline-flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 shrink-0" />{entry.projectTitle}</span>}
                  </div>
                  {entry.departments.length > 0 && <div className="flex flex-wrap gap-1.5 mt-2">{entry.departments.map(area => <span key={area.id} className="ui-badge bg-slate-100 text-slate-600">{area.name}</span>)}</div>}
                </div></div>
                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <Link href={href} className="ui-button ui-button-secondary text-xs"><ArrowUpLeft className="w-4 h-4" />عرض</Link>
                  <button type="button" disabled={!!pending} onClick={() => void restore(entry)} className="ui-button ui-button-secondary text-xs text-[#00629B] disabled:opacity-50">{pending === entry.key ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}{pending === entry.key ? 'جاري التنفيذ...' : 'استعادة'}</button>
                  <button type="button" disabled={!!pending} onClick={() => setDeleteTarget(entry)} className="ui-button text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 className="w-4 h-4" />حذف نهائي</button>
                </div>
              </article>;
            })}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 sm:px-5 py-4"><p role="status" className="text-xs text-slate-600">عرض {start + 1}–{Math.min(start + PAGE_SIZE, results.length)} من {results.length}</p>{totalPages > 1 && <nav className="flex items-center gap-2" aria-label="صفحات الأرشيف"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="ui-button ui-button-secondary text-xs disabled:opacity-40"><ChevronRight className="w-4 h-4" />السابق</button><span className="text-xs text-slate-600">{currentPage} / {totalPages}</span><button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} className="ui-button ui-button-secondary text-xs disabled:opacity-40">التالي<ChevronLeft className="w-4 h-4" /></button></nav>}</footer>
        </>}
      </div>
      {deleteTarget && <ConfirmDeleteModal isOpen={true} onClose={() => { if (!pending) setDeleteTarget(null); }} onConfirm={confirmDelete} itemName={deleteTarget.title} />}
    </section>
  );
}
