'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useProjects, useProjectTasks, useProjectHandoffs, useUsers, useDepartments, useTasks, usePoints } from '@/lib/hooks';
import type { ProjectTask, ProjectHandoff } from '@/lib/hooks';
import type { DeliverableSubmission } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';
import { ArrowRight, Plus, FileText, CheckCircle, Star, Upload, Clock, AlertCircle, ArrowLeftRight, Trash2, LayoutGrid, BarChart3, Users, ExternalLink } from 'lucide-react';
import { Modal, AddHandoffModal, SubmitDeliverableModal, ConfirmDeleteModal } from '@/components/Modals';
import { uploadFile } from '@/lib/storage';
import toast from 'react-hot-toast';

function ProjectDetailsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = searchParams.get('id') || '';
  const linkedTaskId = searchParams.get('task');

  const { projects } = useProjects();
  const { projectTasks, addProjectTask, updateProjectTask, deleteProjectTask } = useProjectTasks(projectId);
  const { handoffs, addHandoff, updateHandoff } = useProjectHandoffs(projectId);
  const { users } = useUsers();
  const { user } = useAuth();

  const project = projects.find(p => p.id === projectId);
  const currentUserProfile = users.find(u => u.email === user?.email);
  const isManager = currentUserProfile?.role === 'manager' || currentUserProfile?.role === 'admin';

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isHandoffModalOpen, setIsHandoffModalOpen] = useState(false);
  const [taskFormData, setTaskFormData] = useState<{ title: string, departmentIds: string[], deadline: string, autoCreateTask: boolean, linkedTaskId: string }>({ title: '', departmentIds: [], deadline: '', autoCreateTask: false, linkedTaskId: '' });
  const [showDepartmentsDropdown, setShowDepartmentsDropdown] = useState(false);

  const [submitDeliverableTaskId, setSubmitDeliverableTaskId] = useState<string | null>(null);
  const [isSubmittingDeliverable, setIsSubmittingDeliverable] = useState(false);

  const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<{id: string, title: string} | null>(null);
  const [rating, setRating] = useState(0);

  const { departments } = useDepartments();
  const { tasks, addTask } = useTasks();
  const { points } = usePoints();

  const [taskSortBy, setTaskSortBy] = useState<'status' | 'date' | 'priority'>('status');
  const [deliverableSortBy, setDeliverableSortBy] = useState<'status' | 'date'>('status');
  const [activeTab, setActiveTab] = useState<'overview' | 'leaders'>('overview');

  const combinedDeliverables = useMemo(() => {
    if (!project) return [];

    const myLinkedTasks = tasks.filter((t) => t.projectId === projectId || (project.title && t.projectId === project.title));

    // Only include general tasks that actually have some form of submitted link or file
    const tasksWithLinks = myLinkedTasks.filter((t) => {
      const hasSubmissionLink = !!t.submissionLink;
      const hasLinkUrl = !!t.linkUrl;
      const hasFileUrl = !!t.fileUrl;
      const hasHttpInDescription = typeof t.description === 'string' && t.description.includes('http');
      return hasSubmissionLink || hasLinkUrl || hasFileUrl || hasHttpInDescription;
    });

    const submittedGeneralTasks = tasksWithLinks.map((t) => {
      let extractedLink = t.submissionLink || t.linkUrl || t.fileUrl;
      if (!extractedLink && typeof t.description === 'string') {
        const urlMatch = t.description.match(/(https?:\/\/[^\s]+)/);
        if (urlMatch) {
          extractedLink = urlMatch[0];
        }
      }

      return {
        id: t.id,
        title: t.title,
        departmentIds: t.departmentIds || (t.department ? [t.department] : []),
        deadline: t.deadline || 'غير محدد',
        status: typeof t.status === 'string' && t.status.toLowerCase() === 'done' ? 'Done' : (typeof t.status === 'string' && (t.status.toLowerCase() === 'doing' || t.status.toLowerCase() === 'review') ? 'Review' : 'In Progress'),
        linkUrl: extractedLink,
        fileUrl: t.fileUrl,
        submissionType: t.fileUrl ? 'file' : (extractedLink ? 'link' : undefined),
        submissionText: t.description,
        rating: 0,
        createdAt: t.createdAt,
        isGeneralTask: true
      } as ProjectTask & { isGeneralTask: boolean };
    });

    const explicitTaskIds = new Set(projectTasks.map(pt => pt.linkedTaskId).filter(Boolean));
    const filteredGeneralTasks = submittedGeneralTasks.filter(t => !explicitTaskIds.has(t.id));

    return [...projectTasks, ...filteredGeneralTasks];
  }, [project, tasks, projectTasks, projectId]);

  useEffect(() => {
    if (!linkedTaskId) return;
    document.getElementById(`deliverable-${linkedTaskId}`)?.scrollIntoView({ block: 'center' });
  }, [linkedTaskId, combinedDeliverables]);

  if (!project) {
    return <div className="text-center p-8">جاري التحميل...</div>;
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const deadline = String(new FormData(e.currentTarget as HTMLFormElement).get('deadline') || taskFormData.deadline);
    if (!taskFormData.title.trim() || !deadline) {
      toast.error('يرجى إدخال اسم التسليمة والموعد النهائي');
      return;
    }
    try {
      let linkedTaskId = taskFormData.linkedTaskId || undefined;

      if (!linkedTaskId && taskFormData.autoCreateTask) {
        linkedTaskId = await addTask({
          title: `تسليمة مشروع: ${project.title} - ${taskFormData.title}`,
          projectId: projectId,
          departmentIds: taskFormData.departmentIds,
          deadline,
          status: 'To Do',
          priority: 'Medium',
          createdByEmail: user?.email || '',
          createdByName: user?.displayName || 'Unknown',
        });
      }

      await addProjectTask({
        title: taskFormData.title,
        departmentIds: taskFormData.departmentIds,
        deadline,
        projectId,
        linkedTaskId,
        status: 'To Do',
        createdByEmail: user?.email || '',
        createdByName: user?.displayName || 'Unknown',
      });
      toast.success('تم إضافة التسليمة بنجاح' + (taskFormData.autoCreateTask ? ' وتم إنشاء مهمة مرتبطة في لوحة المهام' : ''));
      setIsTaskModalOpen(false);
      setTaskFormData({ title: '', departmentIds: [], deadline: '', autoCreateTask: false, linkedTaskId: '' });
    } catch {
      toast.error('حدث خطأ أثناء الإضافة');
    }
  };

  const handleDeliverableSubmit = async (data: DeliverableSubmission) => {
    if (!submitDeliverableTaskId) return;
    setIsSubmittingDeliverable(true);
    try {
      let finalFileUrl = data.linkUrl;

      if (data.submissionType === 'file' && data.file) {
        finalFileUrl = await uploadFile(data.file, `projects/${projectId}/tasks/${submitDeliverableTaskId}`);
      }

      await updateProjectTask(submitDeliverableTaskId, {
        submissionType: data.submissionType,
        linkUrl: data.linkUrl,
        submissionText: data.submissionText,
        fileUrl: finalFileUrl,
        status: 'Review',
        actualDeliveryDate: new Date().toISOString()
      });
      toast.success('تم التسليم وهو الآن بانتظار الاعتماد 🚀');
      setSubmitDeliverableTaskId(null);
    } catch {
      toast.error('حدث خطأ أثناء التسليم');
    }
    setIsSubmittingDeliverable(false);
  };

  const handleApprove = async () => {
    if (!reviewTaskId) return;
    try {
      await updateProjectTask(reviewTaskId, {
        status: 'Done',
        rating: rating,
      });
      toast.success('تم اعتماد المهمة وتقييمها');
      setReviewTaskId(null);
      setRating(0);
    } catch {
      toast.error('حدث خطأ أثناء الاعتماد');
    }
  };

  const handleAddHandoff = async (data: Omit<ProjectHandoff, 'id' | 'projectId' | 'status' | 'createdAt'>) => {
    await addHandoff({
      ...data,
      projectId,
      status: 'Not Ready',
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  const HandoffBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
      'Not Ready': 'bg-slate-100 text-slate-700',
      'Ready for Handoff': 'bg-blue-100 text-blue-700',
      'Received': 'bg-yellow-100 text-yellow-700',
      'Needs Revision': 'bg-red-100 text-red-700',
      'Accepted': 'bg-green-100 text-green-700'
    };
    const labels: Record<string, string> = {
      'Not Ready': 'غير جاهز',
      'Ready for Handoff': 'جاهز للتسليم',
      'Received': 'استلم',
      'Needs Revision': 'يحتاج تعديل',
      'Accepted': 'مقبول'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status] || styles['Not Ready']}`}>
        {labels[status] || status}
      </span>
    );
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
      'To Do': 'bg-slate-100 text-slate-700',
      'In Progress': 'bg-blue-100 text-blue-700',
      'Review': 'bg-yellow-100 text-yellow-700',
      'Done': 'bg-green-100 text-green-700'
    };
    const labels: Record<string, string> = {
      'To Do': 'قيد الانتظار',
      'In Progress': 'قيد التنفيذ',
      'Review': 'للمراجعة',
      'Done': 'تمت'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status] || styles['To Do']}`}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => router.back()} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors">
          <ArrowRight className="w-5 h-5" />
        </button>
        <div>
          <h1 className="ui-title text-3xl font-bold text-slate-900">{project.title}</h1>
          <div className="flex gap-2 items-center mt-2">
            <span className="text-sm font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">{project.category || 'غير محدد'}</span>
            <span className="text-sm text-slate-500">الهدف: {project.target || 'غير محدد'}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 mb-8">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'overview' ? 'border-[#00629B] text-[#00629B]' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          نظرة عامة
        </button>
        {isManager && (
          <button
            onClick={() => setActiveTab('leaders')}
            className={`px-4 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'leaders' ? 'border-[#00629B] text-[#00629B]' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            إحصائيات الأقسام (للقادة)
          </button>
        )}
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="font-bold text-lg mb-2 text-slate-800">وصف المشروع</h3>
        <p className="text-slate-600 leading-relaxed">{project.description || 'لا يوجد وصف متاح.'}</p>
      </div>

      {/* Linked Kanban Tasks Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-[#00629B]" />
            مهام لوحة العمل المرتبطة (Kanban)
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-600">ترتيب حسب:</span>
            <select
              className="bg-white border border-slate-200 text-sm rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-[#00629B] outline-none"
              value={taskSortBy}
              onChange={(e) => setTaskSortBy(e.target.value as 'status' | 'date' | 'priority')}
            >
              <option value="status">الحالة</option>
              <option value="date">تاريخ الإضافة</option>
              <option value="priority">الأولوية</option>
            </select>
          </div>
        </div>

        {(() => {
          const linkedTasks = tasks.filter(t => t.projectId === projectId || t.projectId === project.title);

          const totalTasks = linkedTasks.length;
          const doneTasks = linkedTasks.filter(t => t.status === 'Done').length;
          const doingTasks = linkedTasks.filter(t => t.status === 'Doing').length;
          const todoTasks = linkedTasks.filter(t => t.status === 'To Do').length;
          const progressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

          const sortedTasks = [...linkedTasks];
          if (taskSortBy === 'status') {
            const statusOrder: Record<string, number> = { 'To Do': 1, 'Doing': 2, 'Done': 3 };
            sortedTasks.sort((a, b) => (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99));
          } else if (taskSortBy === 'priority') {
            const priorityOrder: Record<string, number> = { 'High': 1, 'HIGH': 1, 'Medium': 2, 'MEDIUM': 2, 'Low': 3, 'LOW': 3 };
            sortedTasks.sort((a, b) => (priorityOrder[a.priority] || 99) - (priorityOrder[b.priority] || 99));
          } else if (taskSortBy === 'date') {
            // Sort by descending date (assuming createdAt exists or sorting by id as fallback)
            sortedTasks.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          }

          return (
            <div className="p-6">
              {totalTasks > 0 && (
                <div className="flex flex-wrap gap-4 mb-6">
                  <div className="flex-1 min-w-[120px] bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-slate-800">{totalTasks}</span>
                    <span className="text-xs text-slate-500 mt-1">إجمالي المهام</span>
                  </div>
                  <div className="flex-1 min-w-[120px] bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-emerald-700">{doneTasks}</span>
                    <span className="text-xs text-emerald-600 mt-1">مكتملة</span>
                  </div>
                  <div className="flex-1 min-w-[120px] bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-blue-700">{doingTasks}</span>
                    <span className="text-xs text-blue-600 mt-1">قيد التنفيذ</span>
                  </div>
                  <div className="flex-1 min-w-[120px] bg-slate-100 p-4 rounded-xl border border-slate-200 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-slate-600">{todoTasks}</span>
                    <span className="text-xs text-slate-500 mt-1">قيد الانتظار</span>
                  </div>
                  <div className="w-full flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
                    </div>
                    <span className="text-sm font-bold text-slate-600">{progressPercent}%</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedTasks.length === 0 ? (
                  <p className="text-slate-500 text-sm col-span-full text-center py-4 border border-dashed border-slate-200 rounded-xl">لا توجد مهام مرتبطة بهذا المشروع في لوحة المهام.</p>
                ) : (
                  sortedTasks.map(task => (
                    <div key={task.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex flex-col gap-2 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-slate-800">{task.title}</h4>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${task.status === 'Done' ? 'bg-emerald-100 text-emerald-700' : task.status === 'Doing' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'}`}>
                          {task.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-2">{task.description || 'لا يوجد وصف'}</div>
                      <div className="mt-auto pt-2 flex items-center justify-between">
                        <div className="flex -space-x-1 space-x-reverse">
                          {(task.owners || (task.owner ? [task.owner] : [])).map((o: string, i: number) => (
                            <div key={i} className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[9px] font-bold text-[#00629B]" title={o}>
                              {o?.substring(0, 2).toUpperCase()}
                            </div>
                          ))}
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${task.priority === 'High' ? 'text-red-700 bg-red-100' : task.priority === 'Medium' ? 'text-yellow-700 bg-yellow-100' : 'text-emerald-700 bg-emerald-100'}`}>
                          {task.priority || 'Medium'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Tasks Table Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#00629B]" />
            جدول المهام والتسليمات
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-600">ترتيب حسب:</span>
              <select
                className="bg-white border border-slate-200 text-sm rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-[#00629B] outline-none"
                value={deliverableSortBy}
                onChange={(e) => setDeliverableSortBy(e.target.value as 'status' | 'date')}
              >
                <option value="status">الحالة</option>
                <option value="date">تاريخ الإضافة</option>
              </select>
            </div>
            {isManager && (
              <button onClick={() => setIsTaskModalOpen(true)} className="flex items-center gap-2 bg-[#00629B] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#005180] transition-colors">
                <Plus className="w-4 h-4" />
                إضافة تسليمة
              </button>
            )}
          </div>
        </div>

        {(() => {
          const totalDeliv = combinedDeliverables.length;
          const doneDeliv = combinedDeliverables.filter((t) => t.status === 'Done').length;
          const reviewDeliv = combinedDeliverables.filter((t) => t.status === 'Review').length;
          const inProgressDeliv = combinedDeliverables.filter((t) => t.status === 'In Progress').length;
          const todoDeliv = combinedDeliverables.filter((t) => t.status === 'To Do').length;
          const delivProgressPercent = totalDeliv > 0 ? Math.round((doneDeliv / totalDeliv) * 100) : 0;

          const sortedDeliverables = [...combinedDeliverables];
          if (deliverableSortBy === 'status') {
            const statusOrder: Record<string, number> = { 'To Do': 1, 'In Progress': 2, 'Review': 3, 'Done': 4 };
            sortedDeliverables.sort((a, b) => (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99));
          } else if (deliverableSortBy === 'date') {
            sortedDeliverables.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          }

          return (
            <>
              {totalDeliv > 0 && (
                <div className="p-6 border-b border-slate-100">
                  <div className="flex flex-wrap gap-4 mb-4">
                    <div className="flex-1 min-w-[100px] bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-slate-800">{totalDeliv}</span>
                      <span className="text-xs text-slate-500 mt-1">إجمالي التسليمات</span>
                    </div>
                    <div className="flex-1 min-w-[100px] bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-emerald-700">{doneDeliv}</span>
                      <span className="text-xs text-emerald-600 mt-1">مكتملة</span>
                    </div>
                    <div className="flex-1 min-w-[100px] bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-purple-700">{reviewDeliv}</span>
                      <span className="text-xs text-purple-600 mt-1">قيد المراجعة</span>
                    </div>
                    <div className="flex-1 min-w-[100px] bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-blue-700">{inProgressDeliv}</span>
                      <span className="text-xs text-blue-600 mt-1">قيد التنفيذ</span>
                    </div>
                    <div className="flex-1 min-w-[100px] bg-slate-100 p-4 rounded-xl border border-slate-200 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-slate-600">{todoDeliv}</span>
                      <span className="text-xs text-slate-500 mt-1">قيد الانتظار</span>
                    </div>
                  </div>
                  <div className="w-full flex items-center gap-3 mt-4">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${delivProgressPercent}%` }}></div>
                    </div>
                    <span className="text-sm font-bold text-slate-600">{delivProgressPercent}%</span>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table role="table" className="w-full text-right mobile-card-table">
                  <thead className="max-md:sr-only bg-slate-50 text-slate-500 text-sm font-semibold border-b border-slate-100">
                    <tr role="row">
                      <th scope="col" className="px-6 py-4">التسليمة</th>
                      <th scope="col" className="px-6 py-4">القسم</th>
                      <th scope="col" className="px-6 py-4">تاريخ التسليم</th>
                      <th scope="col" className="px-6 py-4">الحالة</th>
                      <th scope="col" className="px-6 py-4">التقييم</th>
                      <th scope="col" className="px-6 py-4">الملف والإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedDeliverables.length === 0 ? (
                      <tr role="row">
                        <td role="cell" colSpan={6} className="px-6 py-12 text-center text-slate-500">
                          لا توجد مهام مقسمة لهذا المشروع بعد.
                        </td>
                      </tr>
                    ) : (
                      sortedDeliverables.map((task) => (
                  <tr role="row" id={`deliverable-${task.id}`} key={task.id} className={`hover:bg-slate-50/50 transition-colors ${linkedTaskId === task.id ? 'bg-blue-50 ring-2 ring-inset ring-blue-300' : ''}`}>
                    <td role="cell" data-label="التسليمة" className="px-6 py-4 font-semibold text-slate-800">
                      <div>{task.title}</div>
                      {task.linkedTaskId && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-[#00629B]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00629B]"></span>
                          <span>مرتبط بمهمة في الأقسام</span>
                        </div>
                      )}
                    </td>
                    <td role="cell" data-label="القسم" className="px-6 py-4 text-sm text-slate-600">
                    <div className="flex flex-wrap gap-1">
                      {(task.departmentIds || (task.department ? [task.department] : [])).map((deptId: string, idx: number) => {
                        const dept = departments.find((d) => d.id === deptId) || departments.find((d) => d.name === deptId);
                        return (
                          <span key={idx} className="bg-blue-50 text-[#00629B] px-2 py-1 rounded font-medium">
                            {dept?.name || deptId}
                          </span>
                        );
                      })}
                    </div>
                    </td>
                    <td role="cell" data-label="تاريخ التسليم" className="px-6 py-4 text-sm text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {task.deadline}
                    </td>
                    <td role="cell" data-label="الحالة" className="px-6 py-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td role="cell" data-label="التقييم" className="px-6 py-4">
                      {task.rating ? (
                        <div className="flex gap-0.5 text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-4 h-4 ${i < (task.rating || 0) ? 'fill-current' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      ) : <span className="text-slate-300 text-xs">-</span>}
                    </td>
                    <td role="cell" data-label="الملف والإجراءات" className="px-6 py-4">
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {task.fileUrl && (
                            <a href={task.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#00629B] hover:underline flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg">
                              <FileText className="w-4 h-4" /> فتح الملف / Drive
                            </a>
                          )}
                          {task.linkUrl && (
                            <a href={task.linkUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-purple-700 hover:underline flex items-center gap-1 bg-purple-50 px-3 py-1.5 rounded-lg">
                              <ExternalLink className="w-4 h-4" /> فتح الرابط المرفق
                            </a>
                          )}
                        </div>
                        {task.submissionText && (
                          <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                            <strong>ملاحظة التسليم: </strong>{task.submissionText}
                          </div>
                        )}

                        <div className="flex items-center gap-3 mt-2">
                          {task.status !== 'Done' && (
                            <button
                              onClick={() => {
                                setSubmitDeliverableTaskId(task.id);
                              }}
                              className="text-sm font-bold text-white hover:bg-[#005180] flex items-center gap-1 bg-[#00629B] shadow-sm px-4 py-2 rounded-lg transition-all hover:scale-105"
                            >
                              <Upload className="w-4 h-4" />
                              تسليم العمل
                            </button>
                          )}

                          {isManager && task.status === 'Review' && (
                            <button onClick={() => setReviewTaskId(task.id)} className="text-sm font-bold text-green-600 hover:text-green-700 flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-lg transition-colors">
                              <CheckCircle className="w-4 h-4" /> اعتماد
                            </button>
                          )}

                          {isManager && (
                            <button onClick={() => setTaskToDelete({ id: task.id, title: task.title })} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="حذف التسليمة">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </>
        );
      })()}
      </div>

      {/* Handoffs Table Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-wrap gap-3 justify-between items-center bg-blue-50/50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#00629B]" />
            التسليمات بين الأقسام
          </h2>
          {isManager && (
            <button onClick={() => setIsHandoffModalOpen(true)} className="flex items-center gap-2 bg-[#00629B] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#005180] transition-colors">
              <Plus className="w-4 h-4" />
              إضافة تسليمة للأقسام
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table role="table" className="w-full text-right mobile-card-table">
            <thead className="max-md:sr-only bg-slate-50 text-slate-500 text-sm font-semibold border-b border-slate-100">
              <tr role="row">
                <th scope="col" className="px-6 py-4">ما الذي يتم تسليمه؟ (WHAT)</th>
                <th scope="col" className="px-6 py-4">من (FROM)</th>
                <th scope="col" className="px-6 py-4">إلى (TO)</th>
                <th scope="col" className="px-6 py-4">الموعد (WHEN)</th>
                <th scope="col" className="px-6 py-4">الحالة</th>
                <th scope="col" className="px-6 py-4">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {handoffs.length === 0 ? (
                <tr role="row">
                  <td role="cell" colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    لا توجد تسليمات بين الأقسام مسجلة لهذا المشروع بعد.
                  </td>
                </tr>
              ) : (
                handoffs.map((handoff) => (
                  <tr role="row" key={handoff.id} className="hover:bg-slate-50/50 transition-colors">
                    <td role="cell" data-label="ما الذي يتم تسليمه؟ (WHAT)" className="px-6 py-4 font-semibold text-slate-800">
                      <div>{handoff.title}</div>
                      {handoff.notes && <div className="text-xs text-slate-500 mt-1">{handoff.notes}</div>}
                    </td>
                    <td role="cell" data-label="من (FROM)" className="px-6 py-4 text-sm font-medium text-slate-700">{handoff.fromDepartment}</td>
                    <td role="cell" data-label="إلى (TO)" className="px-6 py-4 text-sm font-medium text-slate-700">{handoff.toDepartment}</td>
                    <td role="cell" data-label="الموعد (WHEN)" className="px-6 py-4 text-sm text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {handoff.deadline}
                    </td>
                    <td role="cell" data-label="الحالة" className="px-6 py-4">
                      <HandoffBadge status={handoff.status} />
                    </td>
                    <td role="cell" data-label="الإجراءات" className="px-6 py-4">
                      <select aria-label={`حالة التسليمة ${handoff.title}`}
                        disabled={!isManager}
                        className="text-sm bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-[#00629B]"
                        value={handoff.status}
                        onChange={(e) => updateHandoff(handoff.id, { status: e.target.value as ProjectHandoff['status'] })}
                      >
                        <option value="Not Ready">غير جاهز</option>
                        <option value="Ready for Handoff">جاهز للتسليم</option>
                        <option value="Received">استلم</option>
                        <option value="Needs Revision">يحتاج تعديل</option>
                        <option value="Accepted">مقبول</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Task Modal */}
      <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="إضافة تسليمة للمشروع">
        <form onSubmit={handleAddTask} className="space-y-4">
          <div>
            <label htmlFor="details-field-1" className="block text-sm font-semibold text-slate-700 mb-1">اسم التسليمة (المهة)</label>
            <input id="details-field-1" required type="text" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none"
              placeholder="مثال: هوية المشروع"
              value={taskFormData.title} onChange={e => setTaskFormData({...taskFormData, title: e.target.value})} />
          </div>
          <div>
            <label htmlFor="details-field-2" className="block text-sm font-semibold text-slate-700 mb-1">ربط بمهمة موجودة (اختياري)</label>
            <select id="details-field-2"
              className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none"
              value={taskFormData.linkedTaskId}
              onChange={e => setTaskFormData({...taskFormData, linkedTaskId: e.target.value, autoCreateTask: e.target.value ? false : taskFormData.autoCreateTask})}
            >
              <option value="">-- بدون ربط (أو إنشاء جديد) --</option>
              {tasks.filter(t => t.status !== 'Done').map(t => (
                <option key={t.id} value={t.id}>{t.title} ({t.status})</option>
              ))}
            </select>
          </div>
          {/* Departments Multi-select */}
          <div className="relative">
            <label className="block text-sm font-semibold text-slate-700 mb-1">الأقسام المسؤولة (يمكن اختيار أكثر من قسم)</label>
            <div
              className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none flex items-center flex-wrap gap-1 cursor-pointer"
              onClick={() => setShowDepartmentsDropdown(!showDepartmentsDropdown)}
            >
              {taskFormData.departmentIds.length === 0 && <span className="text-slate-400">اختر الأقسام...</span>}
              {taskFormData.departmentIds.map(deptId => {
                const dept = departments.find((d) => d.id === deptId);
                return (
                  <span
                    key={deptId}
                    className="text-xs px-2 py-1 rounded-md"
                    style={{
                      backgroundColor: dept?.color === 'blue' ? 'var(--department-blue-bg, #eff6ff)' : dept?.color === 'green' ? 'var(--department-green-bg, #f0fdf4)' : dept?.color === 'orange' ? 'var(--department-orange-bg, #fff7ed)' : dept?.color === 'red' ? 'var(--department-red-bg, #fef2f2)' : dept?.color === 'pink' ? 'var(--department-pink-bg, #fdf2f8)' : dept?.color === 'teal' ? 'var(--department-teal-bg, #f0fdfa)' : 'var(--department-purple-bg, #faf5ff)',
                      color: dept?.color === 'blue' ? 'var(--department-blue-text, #3b82f6)' : dept?.color === 'green' ? 'var(--department-green-text, #22c55e)' : dept?.color === 'orange' ? 'var(--department-orange-text, #f97316)' : dept?.color === 'red' ? 'var(--department-red-text, #ef4444)' : dept?.color === 'pink' ? 'var(--department-pink-text, #ec4899)' : dept?.color === 'teal' ? 'var(--department-teal-text, #14b8a6)' : 'var(--department-purple-text, #a855f7)'
                    }}
                  >
                    {dept?.name || deptId}
                  </span>
                );
              })}
            </div>
            {showDepartmentsDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {departments.map((d) => (
                  <div
                    key={d.id}
                    className="px-4 py-2 hover:bg-slate-50 flex items-center gap-2 cursor-pointer border-b border-slate-50 last:border-0"
                    onClick={() => {
                      const current = taskFormData.departmentIds;
                      if (current.includes(d.id)) {
                        setTaskFormData({...taskFormData, departmentIds: current.filter(id => id !== d.id)});
                      } else {
                        setTaskFormData({...taskFormData, departmentIds: [...current, d.id]});
                      }
                    }}
                  >
                    <input type="checkbox" checked={taskFormData.departmentIds.includes(d.id)} readOnly className="w-4 h-4 text-[#00629B] rounded focus:ring-[#00629B]" />
                    <span className="text-sm text-slate-700">{d.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label htmlFor="details-field-3" className="block text-sm font-semibold text-slate-700 mb-1">الموعد النهائي</label>
            <input id="details-field-3" required name="deadline" type="date" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none"
              value={taskFormData.deadline} onChange={e => setTaskFormData({...taskFormData, deadline: e.target.value})} />
          </div>

          <label htmlFor="details-field-4" className={`flex items-center gap-2 mt-4 cursor-pointer p-3 bg-blue-50 border border-blue-100 rounded-lg transition-colors hover:bg-blue-100 ${taskFormData.linkedTaskId ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="checkbox"
              className="w-5 h-5 text-[#00629B] rounded focus:ring-[#00629B]"
              checked={taskFormData.autoCreateTask}
              disabled={!!taskFormData.linkedTaskId}
              onChange={e => setTaskFormData({...taskFormData, autoCreateTask: e.target.checked})}
            />
            <span className="text-sm font-bold text-[#00629B]">
              توليد مهمة تلقائياً في جداول الأقسام المحددة
            </span>
          </label>

          <button id="details-field-4" type="submit" className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors mt-4">
            حفظ التسليمة
          </button>
        </form>
      </Modal>

      <SubmitDeliverableModal
        isOpen={!!submitDeliverableTaskId}
        onClose={() => setSubmitDeliverableTaskId(null)}
        onSubmit={handleDeliverableSubmit}
        isSubmitting={isSubmittingDeliverable}
      />

      <AddHandoffModal isOpen={isHandoffModalOpen} onClose={() => setIsHandoffModalOpen(false)} onSubmit={handleAddHandoff} />

      <ConfirmDeleteModal
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        onConfirm={async () => {
          if (taskToDelete) await deleteProjectTask(taskToDelete.id);
        }}
        itemName={taskToDelete?.title || ''}
      />

        </div>
      ) : (
        <div className="space-y-8">
          {/* Leaders Tab Content */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <BarChart3 className="w-5 h-5 text-[#00629B]" />
              <h2 className="text-xl font-bold text-slate-900">أداء الأقسام في المشروع</h2>
            </div>
            <div className="p-6">
              {(() => {
                const projectTaskIds = combinedDeliverables.map((t) => t.id);
                // Relevant points for this project
                const projectPoints = points.filter(p => p.taskId && projectTaskIds.includes(p.taskId));

                // Which departments are involved?
                const involvedDeptIds = Array.from(new Set(combinedDeliverables.flatMap((t) => t.departmentIds || (t.department ? [t.department] : []))));

                if (involvedDeptIds.length === 0) {
                  return <p className="text-slate-500 text-center py-8 border border-dashed border-slate-200 rounded-xl">لا توجد مهام مقسمة على الأقسام حتى الآن لتوليد إحصائيات.</p>;
                }

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {involvedDeptIds.map((deptId, idx) => {
                      const dept = departments.find((d) => d.id === deptId) || departments.find((d) => d.name === deptId);
                      const deptName = dept?.name || deptId;

                      const deptTasks = combinedDeliverables.filter((t) => (t.departmentIds || (t.department ? [t.department] : [])).includes(deptId));
                      const totalTasks = deptTasks.length;
                      const doneTasks = deptTasks.filter((t) => t.status === 'Done').length;
                      const lateTasks = deptTasks.filter((t) => t.status !== 'Done' && new Date(t.deadline) < new Date()).length;
                      const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

                      const ratedTasks = deptTasks.filter((t) => t.status === 'Done' && t.rating && t.rating > 0);
                      const avgRating = ratedTasks.length > 0 ? (ratedTasks.reduce((acc: number, curr: ProjectTask) => acc + (curr.rating || 0), 0) / ratedTasks.length).toFixed(1) : '-';

                      const earnedPoints = projectPoints.filter(p => p.departmentId === deptId).reduce((acc, curr) => acc + curr.amount, 0);

                      return (
                        <div key={idx} className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col gap-4">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-2">
                              <Users className="w-5 h-5 text-[#00629B]" />
                              <h3 className="font-bold text-lg text-slate-800">{String(deptName)}</h3>
                            </div>
                            <span className="bg-[#00629B] text-white px-3 py-1 rounded-full text-sm font-bold shadow-sm">{earnedPoints} نقطة مجنية</span>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white p-3 rounded-lg border border-slate-100 flex flex-col">
                              <span className="text-xs text-slate-500 font-semibold mb-1">نسبة الإنجاز (التسليمات)</span>
                              <div className="flex items-end gap-2">
                                <span className="text-2xl font-bold text-emerald-600">{progress}%</span>
                                <span className="text-xs text-slate-400 mb-1">({doneTasks}/{totalTasks})</span>
                              </div>
                            </div>
                            <div className="bg-white p-3 rounded-lg border border-slate-100 flex flex-col">
                              <span className="text-xs text-slate-500 font-semibold mb-1">متوسط التقييم</span>
                              <div className="flex items-center gap-1">
                                <span className="text-2xl font-bold text-yellow-500">{avgRating}</span>
                                <Star className="w-5 h-5 text-yellow-400 fill-current" />
                              </div>
                            </div>
                            <div className="bg-white p-3 rounded-lg border border-slate-100 flex flex-col">
                              <span className="text-xs text-slate-500 font-semibold mb-1">المهام المتأخرة</span>
                              <span className={`text-2xl font-bold ${lateTasks > 0 ? 'text-red-500' : 'text-slate-600'}`}>{lateTasks}</span>
                            </div>
                            <div className="bg-white p-3 rounded-lg border border-slate-100 flex flex-col">
                              <span className="text-xs text-slate-500 font-semibold mb-1">تسليمات قيد المراجعة</span>
                              <span className="text-2xl font-bold text-blue-600">{deptTasks.filter((t) => t.status === 'Review').length}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      <Modal isOpen={!!reviewTaskId} onClose={() => setReviewTaskId(null)} title="اعتماد وتقييم المهمة">
        <div className="space-y-6 text-center py-4">
          <div className="bg-blue-50 text-blue-800 p-4 rounded-xl flex items-start gap-3 text-right">
            <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">باعتمادك لهذه المهمة، سيتم إضافتها إلى نقاط القسم في المسابقة بناءً على التقييم الذي ستعطيه.</p>
          </div>

          <div>
            <p className="font-bold text-slate-700 mb-4">تقييمك للمهمة المنجزة (النجوم تتحول إلى نقاط)</p>
            <div className="flex justify-center gap-2" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-2 transition-all hover:scale-110 ${rating >= star ? 'text-yellow-400' : 'text-slate-200'}`}
                >
                  <Star className="w-10 h-10 fill-current" />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleApprove}
            disabled={rating === 0}
            className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            اعتماد وحفظ النقاط
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function ProjectDetailsPage() {
  return (
    <Suspense fallback={<div className="text-center p-8">جاري التحميل...</div>}>
      <ProjectDetailsContent />
    </Suspense>
  );
}
