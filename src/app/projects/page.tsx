'use client';

import { useState } from 'react';
import { Briefcase, Plus, Calendar } from 'lucide-react';
import { useProjects } from '@/lib/hooks';
import { AddProjectModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';

const StatusIndicator = ({ status }: { status: string }) => {
  if (status === 'green') return <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>;
  if (status === 'yellow') return <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"></div>;
  return <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>;
};

export default function ProjectsPage() {
  const { projects, addProject } = useProjects();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddProject = async (data: any) => {
    await addProject({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-[#00629B]" />
            Projects
          </h1>
          <p className="text-slate-500" dir="rtl">الأشياء الكبيرة التي تحتاج لأكثر من مهمة أو أكثر من أسبوع لإنجازها.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-[#00629B] text-white px-4 py-2.5 rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <div key={project.id} className="glass-card p-6 flex flex-col hover:border-[#00629B]/30 hover:shadow-md transition-all group">
            <div className="flex justify-between items-start mb-4">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-[#00629B]">
                {project.goalId}
              </span>
              <StatusIndicator status={project.status} />
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-[#00629B] transition-colors">
              {project.title}
            </h3>
            
            <div className="mt-auto space-y-4 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                    {project.owner?.substring(0, 2).toUpperCase() || 'NA'}
                  </div>
                  {project.owner}
                </span>
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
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
        {projects.length === 0 && (
          <div className="col-span-full py-16 text-center flex flex-col items-center justify-center">
            <Briefcase className="w-16 h-16 text-slate-200 mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">لا توجد مشاريع حالياً</h3>
            <p className="text-slate-500 mb-4" dir="rtl">ابدأ بالتخطيط وإضافة مشاريع تخدم أهداف الفريق.</p>
            <button onClick={() => setIsModalOpen(true)} className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors text-sm">
              إضافة مشروع جديد
            </button>
          </div>
        )}
      </div>

      <AddProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleAddProject} />
    </div>
  );
}
