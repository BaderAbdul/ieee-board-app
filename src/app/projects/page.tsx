'use client';

import type { Project } from '@/lib/hooks';

import { useState, useEffect, Suspense } from 'react';
import { Briefcase, Plus, Calendar, Edit, Trash2 } from 'lucide-react';
import { useProjects, useDepartments } from '@/lib/hooks';
import { AddProjectModal, ConfirmArchiveModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';
import { PendingApproval } from '@/components/PendingApproval';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { projectLink } from '@/lib/links';

const StatusIndicator = ({ status }: { status: string }) => {
  const styles = status === 'green' ? 'bg-emerald-50 text-emerald-700' : status === 'yellow' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700';
  return <span className={`ui-badge gap-1.5 ${styles}`}><span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current" />{status === 'green' ? 'على المسار' : status === 'yellow' ? 'تحتاج متابعة' : 'متعثرة'}</span>;
};

function ProjectsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const legacyProjectId = params.get('project');
  const legacyTaskId = params.get('task');
  useEffect(() => {
    if (legacyProjectId) router.replace(projectLink(legacyProjectId, legacyTaskId || undefined));
  }, [legacyProjectId, legacyTaskId, router]);
  const { projects, loading, error, addProject, updateProject } = useProjects();
  const { departments } = useDepartments();
  const { user, profile } = useAuth();

  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  if (profile?.role === 'user') {
    return <PendingApproval />;
  }

  const handleAddProject = async (data: Omit<Project, 'id' | 'createdAt'>) => {
    await addProject({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  const handleEditProject = async (data: Omit<Project, 'id' | 'createdAt'>) => {
    if (editingProject) {
      await updateProject(editingProject.id, data);
      setEditingProject(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deletingProject) {
      await updateProject(deletingProject.id, { isArchived: true });
      setDeletingProject(null);
    }
  };

  if (loading) return <div className="ui-surface p-6" role="status"><h1 className="ui-title mb-3">المشاريع</h1><p className="ui-description">جاري تحميل المشاريع...</p></div>;
  if (error) return <div className="ui-surface p-6" role="alert"><h1 className="ui-title mb-3">المشاريع</h1><p className="ui-description mb-4">{error}</p><button type="button" onClick={() => window.location.reload()} className="ui-button ui-button-secondary">إعادة المحاولة</button></div>;

  const activeProjects = projects.filter(p => !p.isArchived);
  const filteredProjects = selectedDepartment === 'all'
    ? activeProjects
    : activeProjects.filter(p => p.departmentIds?.includes(selectedDepartment));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500" dir="rtl">
      <div className="ui-page-header">
        <div className="text-start">
          <h1 className="ui-title text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-[#00629B]" />
            المشاريع
          </h1>
          <p className="ui-description">الأشياء الكبيرة التي تحتاج لأكثر من مهمة أو أكثر من أسبوع لإنجازها.</p>
        </div>
        {projects.length > 0 && profile?.role !== 'member' && (
          <button onClick={() => setIsModalOpen(true)} className="ui-button ui-button-primary shrink-0">
            <Plus className="w-4 h-4" />
            مشروع جديد
          </button>
        )}
      </div>

      <div className="flex overflow-x-auto pb-2 gap-2 snap-x scrollbar-hide">
        <button
          aria-pressed={selectedDepartment === 'all'} onClick={() => setSelectedDepartment('all')}
          className={`shrink-0 px-4 py-2 min-h-[44px] rounded-full text-sm font-medium transition-colors ${selectedDepartment === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          الكل
        </button>
        {departments.map(dept => (
          <button
            key={dept.id}
            aria-pressed={selectedDepartment === dept.id} onClick={() => setSelectedDepartment(dept.id)}
            className={`shrink-0 px-4 py-2 min-h-[44px] rounded-full text-sm font-medium transition-colors ${selectedDepartment === dept.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {dept.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <div key={project.id} className="glass-card p-6 flex flex-col hover:border-[#00629B]/30 hover:shadow-md transition-all group relative h-full">

            <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
              <div className="flex gap-2 flex-wrap min-w-0">
                {(project.goalIds || (project.goalId ? [project.goalId] : [])).map((gId, idx) => (
                  <span key={idx} className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-[#00629B] truncate max-w-[150px]" title={gId}>
                    {gId}
                  </span>
                ))}
                {(project.departmentIds || []).map((deptId, idx) => {
                  const dept = departments.find(d => d.id === deptId);
                  return (
                    <span
                      key={idx}
                      className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold"
                      style={{
                        backgroundColor: dept?.color === 'blue' ? 'var(--department-blue-bg, #eff6ff)' : dept?.color === 'green' ? 'var(--department-green-bg, #f0fdf4)' : dept?.color === 'orange' ? 'var(--department-orange-bg, #fff7ed)' : dept?.color === 'red' ? 'var(--department-red-bg, #fef2f2)' : dept?.color === 'pink' ? 'var(--department-pink-bg, #fdf2f8)' : dept?.color === 'teal' ? 'var(--department-teal-bg, #f0fdfa)' : 'var(--department-purple-bg, #faf5ff)',
                        color: dept?.color === 'blue' ? 'var(--department-blue-text, #3b82f6)' : dept?.color === 'green' ? 'var(--department-green-text, #22c55e)' : dept?.color === 'orange' ? 'var(--department-orange-text, #f97316)' : dept?.color === 'red' ? 'var(--department-red-text, #ef4444)' : dept?.color === 'pink' ? 'var(--department-pink-text, #ec4899)' : dept?.color === 'teal' ? 'var(--department-teal-text, #14b8a6)' : 'var(--department-purple-text, #a855f7)'
                      }}
                    >
                      <span className="truncate max-w-[120px]" title={dept?.name || deptId}>{dept?.name || deptId}</span>
                    </span>
                  );
                })}
                {project.category && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 truncate max-w-[100px]" title={project.category}>
                    {project.category}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusIndicator status={project.status} />
                {profile?.role !== 'member' && (
                  <div className="flex items-center gap-1 bg-slate-50 p-1 rounded border border-slate-100 shadow-sm shrink-0">
                    <button onClick={() => setEditingProject(project)} className="min-w-[44px] min-h-[44px] p-1.5 flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-slate-200 rounded transition-colors" title="تعديل">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeletingProject(project)} className="min-w-[44px] min-h-[44px] p-1.5 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-100 rounded transition-colors" title="أرشفة">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <Link href={`/projects/details?id=${project.id}`}>
              <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-[#00629B] transition-colors line-clamp-2">
                {project.title}
              </h3>
            </Link>

            {project.description && (
              <p className="text-sm text-slate-500 line-clamp-2 mb-4" dir="rtl">{project.description}</p>
            )}

            <div className="mt-auto space-y-4 pt-4">
              <div className="flex items-center justify-between text-sm flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {(project.owners || (project.owner ? [project.owner] : [])).map((owner, idx) => (
                    <span key={idx} className="text-slate-500 flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md text-xs">
                      <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                        {owner?.substring(0, 2).toUpperCase() || 'NA'}
                      </div>
                      {owner}
                    </span>
                  ))}
                </div>
                <span className="text-slate-500 flex items-center gap-1.5 font-medium ml-auto">
                  <Calendar className="w-4 h-4" />
                  {project.deadline}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-slate-500">
                  <span>الإنجاز</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className="bg-[#00629B] h-2 rounded-full"
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs text-slate-400">
                بواسطة: {project.createdByName || 'Unknown'}
              </div>
            </div>
          </div>
        ))}
        {filteredProjects.length === 0 && (
          <div className="ui-surface col-span-full py-16 text-center flex flex-col items-center justify-center">
            <Briefcase className="w-16 h-16 text-slate-200 mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">لا توجد مشاريع حالياً</h3>
            <p className="text-slate-500 mb-4" dir="rtl">ابدأ بالتخطيط وإضافة مشاريع تخدم أهداف الفريق.</p>
            {profile?.role !== 'member' && (
              <button onClick={() => setIsModalOpen(true)} className="bg-slate-100 text-slate-700 px-6 py-2 min-h-[44px] rounded-lg font-bold hover:bg-slate-200 transition-colors text-sm">
                إضافة مشروع جديد
              </button>
            )}
          </div>
        )}
      </div>

      <AddProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleAddProject} />

      {editingProject && (
        <AddProjectModal
          isOpen={!!editingProject}
          onClose={() => setEditingProject(null)}
          onSubmit={handleEditProject}
          initialData={editingProject}
        />
      )}

      {deletingProject && (
        <ConfirmArchiveModal
          isOpen={!!deletingProject}
          onClose={() => setDeletingProject(null)}
          onConfirm={handleDeleteConfirm}
          itemName={deletingProject.title}
        />
      )}
    </div>
  );
}

export default function ProjectsPage() {
  return <Suspense fallback={<p role="status">جاري التحميل...</p>}><ProjectsContent /></Suspense>;
}
