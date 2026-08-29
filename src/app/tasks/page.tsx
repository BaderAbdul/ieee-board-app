'use client';

import { useState, useMemo } from 'react';
import { CheckSquare, Plus, AlertCircle, Clock, CheckCircle2, ShieldAlert, ArrowRight, ArrowLeft, Edit, Trash2, Filter } from 'lucide-react';
import { clsx } from 'clsx';
import { useTasks, Task, useUsers, useDepartments } from '@/lib/hooks';
import { AddTaskModal, ConfirmDeleteModal } from '@/components/Modals';
import { useAuth } from '@/context/AuthContext';

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'High': return 'text-red-600 bg-red-50 border-red-200';
    case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'Low': return 'text-slate-600 bg-slate-50 border-slate-200';
    default: return 'text-slate-600 bg-slate-50 border-slate-200';
  }
};

const statuses = [
  { name: 'To Do', icon: AlertCircle, color: 'text-slate-500', bg: 'bg-slate-50' },
  { name: 'Doing', icon: Clock, color: 'text-blue-500', bg: 'bg-blue-50/50' },
  { name: 'Done', icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50/50' },
  { name: 'Blocked', icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-50/50' },
];

const TaskCard = ({ task, departments, onMove, onEdit, onDelete }: { task: Task, departments: any[], onMove: (id: string, newStatus: Task['status']) => void, onEdit: (task: Task) => void, onDelete: (task: Task) => void }) => {
  const currentIndex = statuses.findIndex(s => s.name === task.status);
  const canMoveLeft = currentIndex > 0;
  const canMoveRight = currentIndex < statuses.length - 1;

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group relative">
      <div className="absolute top-2 right-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 backdrop-blur-sm p-1 rounded border border-slate-100 shadow-sm z-10">
        <button onClick={() => onEdit(task)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-slate-100 rounded-md transition-colors">
          <Edit className="w-4 h-4" />
        </button>
        <button onClick={() => onDelete(task)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-md transition-colors">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex justify-between items-start mb-2 pr-12">
        <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border", getPriorityColor(task.priority))}>
          {task.priority}
        </span>
        <div className="flex -space-x-2 overflow-hidden">
          {(task.owners || (task.owner ? [task.owner] : [])).map((owner, idx) => (
            <div key={idx} className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-[#00629B] border border-blue-100 shrink-0 shadow-sm" title={owner}>
              {owner?.substring(0, 2).toUpperCase() || 'NA'}
            </div>
          ))}
        </div>
      </div>
      <h4 className="font-semibold text-slate-800 text-sm mb-3 group-hover:text-[#00629B] transition-colors line-clamp-2" dir="rtl">{task.title}</h4>
      
      <div className="flex flex-col gap-2 mt-auto text-xs font-medium text-slate-500 mb-8">
        <div className="flex flex-wrap gap-1 mt-1">
          <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded w-fit max-w-full">
            <span className="truncate">{task.projectId}</span>
          </div>
          {(task.departmentIds || []).map((deptId, idx) => {
            const dept = departments.find(d => d.id === deptId);
            return (
              <span 
                key={idx} 
                className="px-2 py-1 rounded w-fit text-[10px] truncate max-w-[100px]"
                style={{ 
                  backgroundColor: dept?.color === 'blue' ? '#eff6ff' : dept?.color === 'green' ? '#f0fdf4' : dept?.color === 'orange' ? '#fff7ed' : dept?.color === 'red' ? '#fef2f2' : dept?.color === 'pink' ? '#fdf2f8' : dept?.color === 'teal' ? '#f0fdfa' : '#faf5ff',
                  color: dept?.color === 'blue' ? '#3b82f6' : dept?.color === 'green' ? '#22c55e' : dept?.color === 'orange' ? '#f97316' : dept?.color === 'red' ? '#ef4444' : dept?.color === 'pink' ? '#ec4899' : dept?.color === 'teal' ? '#14b8a6' : '#a855f7'
                }}
              >
                {dept?.name || deptId}
              </span>
            );
          })}
        </div>
        <div className="text-[10px] text-slate-400 mt-1">
          بواسطة: {task.createdByName || 'Unknown'}
        </div>
      </div>

      <div className="absolute bottom-2 left-2 right-2 flex justify-between">
        {canMoveLeft ? (
          <button onClick={() => onMove(task.id, statuses[currentIndex - 1].name as Task['status'])} className="text-slate-400 hover:text-[#00629B] p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded hover:bg-blue-50 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div></div>}
        {canMoveRight ? (
          <button onClick={() => onMove(task.id, statuses[currentIndex + 1].name as Task['status'])} className="text-slate-400 hover:text-[#00629B] p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded hover:bg-blue-50 transition-colors">
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : <div></div>}
      </div>
    </div>
  );
};

export default function TasksPage() {
  const { tasks, addTask, updateTask, deleteTask, updateTaskStatus } = useTasks();
  const { users } = useUsers();
  const { departments } = useDepartments();
  const { user } = useAuth();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [deletingTask, setDeletingTask] = useState<any>(null);
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const filteredTasks = useMemo(() => {
    let result = tasks;
    if (selectedOwner !== 'all') {
      result = result.filter(t => (t.owners || []).includes(selectedOwner) || t.owner === selectedOwner);
    }
    if (selectedDepartment !== 'all') {
      result = result.filter(t => (t.departmentIds || []).includes(selectedDepartment));
    }
    return result;
  }, [tasks, selectedOwner, selectedDepartment]);

  const handleAddTask = async (data: any) => {
    await addTask({
      ...data,
      createdByEmail: user?.email || '',
      createdByName: user?.displayName || 'Unknown',
    });
  };

  const handleEditTask = async (data: any) => {
    if (editingTask) {
      await updateTask(editingTask.id, data);
      setEditingTask(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deletingTask) {
      await deleteTask(deletingTask.id);
      setDeletingTask(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div className="text-start">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <CheckSquare className="w-8 h-8 text-[#00629B]" />
            Tasks
          </h1>
          <p className="text-slate-500" dir="rtl">كل شخص يحدد 3 أهم مهام له هذا الأسبوع.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
              <Filter className="w-4 h-4 text-slate-400 mr-2" />
              <select 
                value={selectedOwner}
                onChange={(e) => setSelectedOwner(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 outline-none w-28 md:w-40"
              >
                <option value="all">كل المنفذين</option>
                {users.map(u => (
                  <option key={u.id} value={u.name}>{u.name}</option>
                ))}
              </select>
            </div>
            
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
              <Filter className="w-4 h-4 text-slate-400 mr-2" />
              <select 
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 outline-none w-28 md:w-40"
              >
                <option value="all">كل الأقسام</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
          </div>
          <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-6 pb-4">
        {statuses.map((status) => (
          <div key={status.name} className={clsx("rounded-2xl p-4 border border-slate-200/60 flex flex-col", status.bg)}>
            <div className="flex items-center gap-2 mb-4 px-1">
              <status.icon className={clsx("w-5 h-5", status.color)} />
              <h3 className="font-bold text-slate-700">{status.name}</h3>
              <span className="ml-auto bg-white/60 text-slate-500 text-xs font-bold px-2 py-0.5 rounded-full">
                {filteredTasks.filter(t => t.status === status.name).length}
              </span>
            </div>
            
            <div className="flex-1 pr-1 space-y-3 custom-scrollbar">
              {filteredTasks
                .filter(t => t.status === status.name)
                .map(task => (
                  <TaskCard key={task.id} task={task} departments={departments} onMove={updateTaskStatus} onEdit={setEditingTask} onDelete={setDeletingTask} />
                ))}
              {filteredTasks.filter(t => t.status === status.name).length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-xs border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50" dir="rtl">
                  <CheckSquare className="w-8 h-8 text-slate-200 mb-2" />
                  لا توجد مهام
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <AddTaskModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleAddTask} />
      
      {editingTask && (
        <AddTaskModal
          isOpen={!!editingTask}
          onClose={() => setEditingTask(null)}
          onSubmit={handleEditTask}
          initialData={editingTask}
        />
      )}

      {deletingTask && (
        <ConfirmDeleteModal
          isOpen={!!deletingTask}
          onClose={() => setDeletingTask(null)}
          onConfirm={handleDeleteConfirm}
          itemName={deletingTask.title}
        />
      )}
    </div>
  );
}
