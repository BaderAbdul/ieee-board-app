'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useProjects, useProjectTasks, useUsers } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { ArrowRight, Plus, FileText, CheckCircle, Star, Upload, Clock, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/Modals';
import { uploadFile } from '@/lib/storage';
import toast from 'react-hot-toast';

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  
  const { projects } = useProjects();
  const { projectTasks, addProjectTask, updateProjectTask } = useProjectTasks(projectId);
  const { users } = useUsers();
  const { user } = useAuth();
  
  const project = projects.find(p => p.id === projectId);
  const currentUserProfile = users.find(u => u.email === user?.email);
  const isManager = currentUserProfile?.role === 'manager' || currentUserProfile?.role === 'admin';

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskFormData, setTaskFormData] = useState({ title: '', department: '', deadline: '' });
  
  const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);
  
  const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);

  const departments = ['التصميم', 'الإعلام', 'العلاقات', 'الموارد البشرية', 'التقنية', 'الفعاليات'];

  if (!project) {
    return <div className="text-center p-8">جاري التحميل...</div>;
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addProjectTask({
        ...taskFormData,
        projectId,
        status: 'To Do',
        createdByEmail: user?.email || '',
        createdByName: user?.displayName || 'Unknown',
      });
      toast.success('تم إضافة التسليمة بنجاح');
      setIsTaskModalOpen(false);
      setTaskFormData({ title: '', department: '', deadline: '' });
    } catch (error) {
      toast.error('حدث خطأ أثناء الإضافة');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, taskId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingTaskId(taskId);
    try {
      const url = await uploadFile(file, `projects/${projectId}/tasks/${taskId}`);
      await updateProjectTask(taskId, {
        fileUrl: url,
        status: 'Review',
        actualDeliveryDate: new Date().toISOString()
      });
      toast.success('تم رفع الملف وهو الآن بانتظار الاعتماد');
    } catch (error) {
      toast.error('حدث خطأ أثناء رفع الملف');
    }
    setUploadingTaskId(null);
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
    } catch (error) {
      toast.error('حدث خطأ أثناء الاعتماد');
    }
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
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => router.back()} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors">
          <ArrowRight className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{project.title}</h1>
          <div className="flex gap-2 items-center mt-2">
            <span className="text-sm font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">{project.category || 'غير محدد'}</span>
            <span className="text-sm text-slate-500">الهدف: {project.target || 'غير محدد'}</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="font-bold text-lg mb-2 text-slate-800">وصف المشروع</h3>
        <p className="text-slate-600 leading-relaxed">{project.description || 'لا يوجد وصف متاح.'}</p>
      </div>

      {/* Tasks Table Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#00629B]" />
            جدول المهام والتسليمات
          </h2>
          {isManager && (
            <button onClick={() => setIsTaskModalOpen(true)} className="flex items-center gap-2 bg-[#00629B] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#005180] transition-colors">
              <Plus className="w-4 h-4" />
              إضافة تسليمة
            </button>
          )}
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-50 text-slate-500 text-sm font-semibold border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">التسليمة</th>
                <th className="px-6 py-4">القسم</th>
                <th className="px-6 py-4">تاريخ التسليم</th>
                <th className="px-6 py-4">الحالة</th>
                <th className="px-6 py-4">التقييم</th>
                <th className="px-6 py-4">الملف والإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projectTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    لا توجد مهام مقسمة لهذا المشروع بعد.
                  </td>
                </tr>
              ) : (
                projectTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800">{task.title}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="bg-blue-50 text-[#00629B] px-2 py-1 rounded font-medium">{task.department}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {task.deadline}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="px-6 py-4">
                      {task.rating ? (
                        <div className="flex gap-0.5 text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-4 h-4 ${i < (task.rating || 0) ? 'fill-current' : 'text-slate-200'}`} />
                          ))}
                        </div>
                      ) : <span className="text-slate-300 text-xs">-</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {task.fileUrl && (
                          <a href={task.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#00629B] hover:underline flex items-center gap-1">
                            <FileText className="w-4 h-4" /> عرض الملف
                          </a>
                        )}
                        
                        {!task.fileUrl && task.status !== 'Done' && (
                          <label className="cursor-pointer text-sm font-bold text-[#00629B] hover:text-[#005180] flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors">
                            <Upload className="w-4 h-4" />
                            {uploadingTaskId === task.id ? 'جاري الرفع...' : 'إرفاق ملف'}
                            <input 
                              type="file" 
                              className="hidden" 
                              disabled={uploadingTaskId === task.id}
                              onChange={(e) => handleFileUpload(e, task.id)} 
                            />
                          </label>
                        )}

                        {isManager && task.status === 'Review' && (
                          <button onClick={() => setReviewTaskId(task.id)} className="text-sm font-bold text-green-600 hover:text-green-700 flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-lg transition-colors">
                            <CheckCircle className="w-4 h-4" /> اعتماد وتقييم
                          </button>
                        )}
                      </div>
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
            <label className="block text-sm font-semibold text-slate-700 mb-1">اسم التسليمة (المهة)</label>
            <input required type="text" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
              placeholder="مثال: هوية المشروع"
              value={taskFormData.title} onChange={e => setTaskFormData({...taskFormData, title: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">القسم المسؤول</label>
            <select required className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none"
              value={taskFormData.department} onChange={e => setTaskFormData({...taskFormData, department: e.target.value})}>
              <option value="" disabled>اختر القسم...</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">الموعد النهائي</label>
            <input required type="date" className="w-full min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none" 
              value={taskFormData.deadline} onChange={e => setTaskFormData({...taskFormData, deadline: e.target.value})} />
          </div>
          <button type="submit" className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors mt-4">
            حفظ التسليمة
          </button>
        </form>
      </Modal>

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
