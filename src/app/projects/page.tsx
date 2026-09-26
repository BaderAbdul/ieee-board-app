'use client';

import { useState } from 'react';
import { Briefcase, Plus, Calendar, Edit, Trash2 } from 'lucide-react';
import { useProjects, useDepartments } from '@/lib/hooks';
import { AddProjectModal, ConfirmArchiveModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';
import { PendingApproval } from '@/components/PendingApproval';
import Link from 'next/link';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

export default function ProjectsPage() {
  const { projects, addProject, updateProject, deleteProject } = useProjects();
  const { departments } = useDepartments();
  const { user, profile } = useAuth();
  
  if (profile?.role === 'user') {
    return <PendingApproval />;
  }
  
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [deletingProject, setDeletingProject] = useState<any>(null);

  const handleAddProject = async (data: any) => {
    await addProject({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  const handleEditProject = async (data: any) => {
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

  const activeProjects = projects.filter(p => !p.isArchived);
  const filteredProjects = selectedDepartment === 'all' 
    ? activeProjects 
    : activeProjects.filter(p => p.departmentIds?.includes(selectedDepartment));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-[#00629B]" />
            Projects
          </h1>
          <p className="text-slate-500" dir="rtl">الأشياء الكبيرة التي تحتاج لأكثر من مهمة أو أكثر من أسبوع لإنجازها.</p>
        </div>
        {projects.length > 0 && profile?.role !== 'member' && (
          <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            New Project
          </button>
        )}
      </div>

      <div className="flex overflow-x-auto pb-2 gap-2 snap-x scrollbar-hide">
        <button
          onClick={() => setSelectedDepartment('all')}
          className={`shrink-0 px-4 py-2 min-h-[44px] rounded-full text-sm font-medium transition-colors ${selectedDepartment === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          الكل
        </button>
        {departments.map(dept => (
          <button
            key={dept.id}
            onClick={() => setSelectedDepartment(dept.id)}
            className={`shrink-0 px-4 py-2 min-h-[44px] rounded-full text-sm font-medium transition-colors ${selectedDepartment === dept.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {dept.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <div key={project.id} className="glass-card p-6 flex flex-col hover:border-[#00629B]/30 hover:shadow-md transition-all group relative h-full">


            <div className="flex justify-between items-start mb-4">
              <div className="flex gap-2 flex-wrap">
                {(project.goalIds || (project.goalId ? [project.goalId] : [])).map((gId, idx) => (
                  <span key={idx} className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-[#00629B]">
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
                        backgroundColor: dept?.color === 'blue' ? '#eff6ff' : dept?.color === 'green' ? '#f0fdf4' : dept?.color === 'orange' ? '#fff7ed' : dept?.color === 'red' ? '#fef2f2' : dept?.color === 'pink' ? '#fdf2f8' : dept?.color === 'teal' ? '#f0fdfa' : '#faf5ff',
                        color: dept?.color === 'blue' ? '#3b82f6' : dept?.color === 'green' ? '#22c55e' : dept?.color === 'orange' ? '#f97316' : dept?.color === 'red' ? '#ef4444' : dept?.color === 'pink' ? '#ec4899' : dept?.color === 'teal' ? '#14b8a6' : '#a855f7'
                      }}
                    >
                      {dept?.name || deptId}
                    </span>
                  );
                })}
                {project.category && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                    {project.category}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusIndicator status={project.status} />
                {profile?.role !== 'member' && (
                  <div className="flex items-center gap-1 bg-slate-50 p-1 rounded border border-slate-100 shadow-sm shrink-0">
                    <button onClick={() => setEditingProject(project)} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-slate-200 rounded transition-colors" title="تعديل">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeletingProject(project)} className="p-1.5 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-100 rounded transition-colors" title="أرشفة">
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
                      <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-600">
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
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-[#00629B] to-blue-400 h-2 rounded-full" 
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
              </div>
              
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-400">
                Created by {project.createdByName || 'Unknown'}
              </div>
            </div>
          </div>
        ))}
        {filteredProjects.length === 0 && (
          <div className="col-span-full py-16 text-center flex flex-col items-center justify-center">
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
