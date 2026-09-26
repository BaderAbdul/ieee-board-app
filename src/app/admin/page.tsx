'use client';

import { useAuth } from '@/context/AuthContext';
import { useUsers, UserProfile, useDocuments, useDepartments, useTasks, useProjects } from '@/lib/hooks';
import { Shield, ShieldAlert, Users, Trash2, FileText, Plus, Edit, LayoutGrid, Database, Copy, Check, ExternalLink, RefreshCw, Archive, RefreshCcw } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal, AddDocumentModal, AddDepartmentModal, DynamicIcon } from '@/components/Modals';

export default function AdminPage() {
  const { user, profile } = useAuth();
  const { users, updateUserRole, deleteUser } = useUsers();
  const { documents, addDocument, deleteDocument } = useDocuments();
  const { departments, addDepartment, updateDepartment, deleteDepartment } = useDepartments();
  const { tasks, updateTask, deleteTask } = useTasks();
  const { projects, updateProject, deleteProject } = useProjects();
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({});
  
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  
  const [editingDeptId, setEditingDeptId] = useState<any>(null);
  const [deletingDeptId, setDeletingDeptId] = useState<string | null>(null);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);

  const [copiedScript, setCopiedScript] = useState(false);
  const [isExportingSheets, setIsExportingSheets] = useState(false);

  // Allow main admin email OR anyone with role 'admin'
  const isAdmin = user?.email === 'ebaderabdul@gmail.com' || profile?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <ShieldAlert className="w-16 h-16 text-red-500" />
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500" dir="rtl">عذراً، هذه الصفحة مخصصة لمدراء النظام فقط.</p>
      </div>
    );
  }

  const handleEdit = (userProfile: UserProfile) => {
    setEditingId(userProfile.id);
    const userAreas = userProfile.areas || (userProfile.area ? [userProfile.area] : []);
    setEditForm({ 
      position: userProfile.position, 
      areas: userAreas, 
      focus: userProfile.focus, 
      status: userProfile.status,
      role: userProfile.role || 'user'
    });
  };

  const handleSave = async (id: string) => {
    await updateUserRole(id, editForm);
    setEditingId(null);
  };

  const handleDeleteConfirm = async () => {
    if (deletingUser) {
      await deleteUser(deletingUser.id);
      setDeletingUser(null);
    }
  };

  const handleDocDeleteConfirm = async () => {
    if (deletingDocId) {
      await deleteDocument(deletingDocId);
      setDeletingDocId(null);
    }
  };

  const handleDeptDeleteConfirm = async () => {
    if (deletingDeptId) {
      await deleteDepartment(deletingDeptId);
      setDeletingDeptId(null);
    }
  };

  const handleEditDept = async (data: any) => {
    if (editingDeptId) {
      await updateDepartment(editingDeptId.id, data);
      setEditingDeptId(null);
    }
  };

  const positions = ['President', 'Vice President', 'Department Head', 'Member', 'Advisor'];
  const roles = [
    { value: 'admin', label: 'Admin (مدير نظام)' },
    { value: 'manager', label: 'Manager (قائد)' },
    { value: 'member', label: 'Member (عضو)' },
    { value: 'user', label: 'User (قيد الانتظار)' }
  ];

  const archivedTasks = tasks.filter(t => t.isArchived);
  const archivedProjects = projects.filter(p => p.isArchived);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <div className="flex items-center flex-wrap gap-4 mb-2">
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Shield className="w-8 h-8 text-red-600" />
              Admin Dashboard
            </h1>
            <div className="bg-red-50 text-red-600 px-4 py-2 rounded-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5" />
              {users.length} Users
            </div>
          </div>
          <p className="text-slate-500" dir="rtl">إدارة أعضاء الفريق، الصلاحيات، والوثائق المركزية.</p>
        </div>
      </div>

      {/* TEAM MANAGEMENT SECTION */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-800 border-b border-slate-200 pb-2">صلاحيات وترتيب الفريق</h2>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto p-4 -mx-4 sm:mx-0">
            <table className="hidden lg:table w-full text-sm text-start">
              <thead className="bg-slate-50/50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-4 font-medium">Name & Email</th>
                  <th className="px-4 py-4 font-medium">Position</th>
                  <th className="px-4 py-4 font-medium">Department (Area)</th>
                  <th className="px-4 py-4 font-medium">Role (Access)</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-4 py-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-4 min-w-[200px]">
                      <div className="font-bold text-slate-800">{u.name}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-4 min-w-[150px]">
                      {editingId === u.id ? (
                        <select 
                          value={editForm.position || ''} 
                          onChange={(e) => setEditForm({...editForm, position: e.target.value})}
                          className="border border-slate-300 rounded px-2 py-1 w-full min-h-[40px] text-sm"
                        >
                          {positions.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      ) : (
                        <span className="font-semibold text-slate-700">{u.position}</span>
                      )}
                    </td>
                    <td className="px-4 py-4 min-w-[150px]">
                      {editingId === u.id ? (
                        <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                          {departments.map(d => (
                            <label key={d.id} className="flex items-center gap-2 text-sm cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={(editForm.areas || []).includes(d.name)}
                                onChange={(e) => {
                                  const current = editForm.areas || [];
                                  const updated = e.target.checked 
                                    ? [...current, d.name] 
                                    : current.filter(x => x !== d.name);
                                  setEditForm({...editForm, areas: updated});
                                }}
                                className="rounded text-[#00629B] focus:ring-[#00629B]"
                              />
                              {d.name}
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {(u.areas || (u.area ? [u.area] : [])).map(a => (
                            <span key={a} className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded">{a}</span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 min-w-[150px]">
                      {editingId === u.id ? (
                        <select 
                          value={editForm.role || 'user'} 
                          onChange={(e) => setEditForm({...editForm, role: e.target.value as any})}
                          className="border border-slate-300 rounded px-2 py-1 w-full min-h-[40px] text-sm font-medium text-blue-600"
                        >
                          {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                        </select>
                      ) : (
                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold ${u.role === 'admin' ? 'bg-red-50 text-red-600' : u.role === 'manager' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'}`}>
                          {u.role || 'user'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 min-w-[100px]">
                      {editingId === u.id ? (
                        <select 
                          value={editForm.status || 'green'} 
                          onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                          className="border border-slate-300 rounded px-2 py-1 min-h-[40px] text-sm"
                        >
                          <option value="green">Green</option>
                          <option value="yellow">Yellow</option>
                          <option value="red">Red</option>
                        </select>
                      ) : (
                        <div className={`w-3 h-3 rounded-full shadow-sm ${u.status === 'green' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : u.status === 'yellow' ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`}></div>
                      )}
                    </td>
                    <td className="px-4 py-4 min-w-[150px]">
                      {editingId === u.id ? (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleSave(u.id)} className="text-green-600 hover:text-green-700 font-bold text-xs px-3 py-2 min-h-[40px] bg-green-50 rounded">Save</button>
                          <button onClick={() => setEditingId(null)} className="text-slate-500 hover:text-slate-700 font-bold text-xs px-3 py-2 min-h-[40px] bg-slate-100 rounded">Cancel</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleEdit(u)} className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-md transition-colors">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeletingUser(u)} className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      لا يوجد أعضاء حالياً.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Mobile Cards */}
            <div className="lg:hidden flex flex-col gap-4">
              {users.map((u) => (
                <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-slate-800">{u.name}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </div>
                    <div>
                      {editingId === u.id ? (
                        <select 
                          value={editForm.status || 'green'} 
                          onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                          className="border border-slate-300 rounded px-2 py-1 min-h-[40px] text-xs"
                        >
                          <option value="green">Green</option>
                          <option value="yellow">Yellow</option>
                          <option value="red">Red</option>
                        </select>
                      ) : (
                        <div className={`w-3 h-3 mt-1 rounded-full shadow-sm ${u.status === 'green' ? 'bg-green-500' : u.status === 'yellow' ? 'bg-yellow-400' : 'bg-red-500'}`}></div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm mt-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Position</span>
                      {editingId === u.id ? (
                        <select 
                          value={editForm.position || ''} 
                          onChange={(e) => setEditForm({...editForm, position: e.target.value})}
                          className="border border-slate-300 rounded px-2 py-1 w-full min-h-[40px] text-xs"
                        >
                          {positions.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      ) : (
                        <span className="font-semibold text-slate-700">{u.position}</span>
                      )}
                    </div>
                    
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Department</span>
                      {editingId === u.id ? (
                        <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                          {departments.map(d => (
                            <label key={d.id} className="flex items-center gap-2 text-xs cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={(editForm.areas || []).includes(d.name)}
                                onChange={(e) => {
                                  const current = editForm.areas || [];
                                  const updated = e.target.checked 
                                    ? [...current, d.name] 
                                    : current.filter(x => x !== d.name);
                                  setEditForm({...editForm, areas: updated});
                                }}
                                className="rounded text-[#00629B] focus:ring-[#00629B]"
                              />
                              {d.name}
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {(u.areas || (u.area ? [u.area] : [])).map(a => (
                            <span key={a} className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded">{a}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col col-span-2">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Role (Access)</span>
                      {editingId === u.id ? (
                        <select 
                          value={editForm.role || 'user'} 
                          onChange={(e) => setEditForm({...editForm, role: e.target.value as any})}
                          className="border border-slate-300 rounded px-2 py-1 w-full min-h-[40px] text-xs font-bold text-blue-600"
                        >
                          {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                        </select>
                      ) : (
                        <span className={`inline-flex w-fit px-2 py-1 rounded text-xs font-bold ${u.role === 'admin' ? 'bg-red-50 text-red-600' : u.role === 'manager' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'}`}>
                          {u.role || 'user'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 mt-1">
                      {editingId === u.id ? (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleSave(u.id)} className="text-green-600 font-bold text-xs px-4 py-2 min-h-[40px] bg-green-50 rounded">Save</button>
                          <button onClick={() => setEditingId(null)} className="text-slate-500 font-bold text-xs px-4 py-2 min-h-[40px] bg-slate-100 rounded">Cancel</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleEdit(u)} className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-md transition-colors">
                            <Edit className="w-5 h-5" />
                          </button>
                          <button onClick={() => setDeletingUser(u)} className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* DEPARTMENTS MANAGEMENT SECTION */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">إدارة الأقسام (Departments)</h2>
          <button 
            onClick={() => { setEditingDeptId(null); setIsDeptModalOpen(true); }}
            className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm text-sm"
          >
            <Plus className="w-4 h-4" />
            إضافة قسم
          </button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {departments.map(dept => (
            <div key={dept.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" 
                    style={{ 
                      backgroundColor: dept.color === 'blue' ? '#eff6ff' : dept.color === 'green' ? '#f0fdf4' : dept.color === 'orange' ? '#fff7ed' : dept.color === 'red' ? '#fef2f2' : dept.color === 'pink' ? '#fdf2f8' : dept.color === 'teal' ? '#f0fdfa' : '#faf5ff',
                      color: dept.color === 'blue' ? '#3b82f6' : dept.color === 'green' ? '#22c55e' : dept.color === 'orange' ? '#f97316' : dept.color === 'red' ? '#ef4444' : dept.color === 'pink' ? '#ec4899' : dept.color === 'teal' ? '#14b8a6' : '#a855f7'
                    }}
                  >
                    <DynamicIcon name={dept.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{dept.name}</h3>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                      {dept.type === 'administrative' ? 'قسم إداري' : 'قسم تخصصي'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => { setEditingDeptId(dept); setIsDeptModalOpen(true); }}
                    className="p-1.5 text-slate-400 hover:text-[#00629B] hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setDeletingDeptId(dept.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {dept.description && <p className="text-xs text-slate-500 line-clamp-2">{dept.description}</p>}
            </div>
          ))}
          {departments.length === 0 && (
            <div className="col-span-full py-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              لا توجد أقسام مضافة حالياً.
            </div>
          )}
        </div>
      </div>

      {/* DOCUMENTS MANAGEMENT SECTION */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">إدارة الوثائق والمراجع</h2>
          <button 
            onClick={() => setIsDocModalOpen(true)}
            className="flex items-center justify-center gap-2 bg-[#00629B] text-white px-4 py-2 min-h-[44px] rounded-xl font-medium hover:bg-[#005180] transition-colors shadow-sm text-sm"
          >
            <Plus className="w-4 h-4" />
            إضافة وثيقة
          </button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {documents.map(doc => (
            <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-[#00629B]" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-900 text-sm truncate">{doc.title}</h3>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mt-1">{doc.category}</span>
                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mt-2 inline-block truncate max-w-full">
                  {doc.url}
                </a>
              </div>
              <button 
                onClick={() => setDeletingDocId(doc.id)}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {documents.length === 0 && (
            <div className="col-span-full py-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              لا توجد وثائق مضافة حالياً. الوثائق التي تضيفها هنا ستظهر لجميع الأعضاء في صفحة Resources.
            </div>
          )}
        </div>
      </div>

      {/* ARCHIVES SECTION */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Archive className="w-5 h-5 text-slate-500" />
            الأرشيف (Archives)
          </h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Archived Projects */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="font-bold text-slate-700 mb-3 border-b border-slate-100 pb-2">المشاريع المؤرشفة ({archivedProjects.length})</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
              {archivedProjects.map(project => (
                <div key={project.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="font-semibold text-sm truncate" dir="rtl">{project.title}</span>
                  <div className="flex gap-1">
                    <button onClick={() => updateProject(project.id, { isArchived: false })} className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded" title="استعادة">
                      <RefreshCcw className="w-4 h-4" />
                    </button>
                    <button onClick={() => { if(confirm('هل أنت متأكد من الحذف النهائي؟')) deleteProject(project.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded" title="حذف نهائي">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {archivedProjects.length === 0 && (
                <div className="text-center text-xs text-slate-400 py-4">لا توجد مشاريع مؤرشفة</div>
              )}
            </div>
          </div>

          {/* Archived Tasks */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="font-bold text-slate-700 mb-3 border-b border-slate-100 pb-2">المهام المؤرشفة ({archivedTasks.length})</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
              {archivedTasks.map(task => (
                <div key={task.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="font-semibold text-sm truncate" dir="rtl">{task.title}</span>
                  <div className="flex gap-1">
                    <button onClick={() => updateTask(task.id, { isArchived: false })} className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded" title="استعادة">
                      <RefreshCcw className="w-4 h-4" />
                    </button>
                    <button onClick={() => { if(confirm('هل أنت متأكد من الحذف النهائي؟')) deleteTask(task.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded" title="حذف نهائي">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {archivedTasks.length === 0 && (
                <div className="text-center text-xs text-slate-400 py-4">لا توجد مهام مؤرشفة</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {deletingUser && (
        <ConfirmDeleteModal
          isOpen={!!deletingUser}
          onClose={() => setDeletingUser(null)}
          onConfirm={handleDeleteConfirm}
          itemName={deletingUser.name}
        />
      )}

      {deletingDocId && (
        <ConfirmDeleteModal
          isOpen={!!deletingDocId}
          onClose={() => setDeletingDocId(null)}
          onConfirm={handleDocDeleteConfirm}
          itemName="هذه الوثيقة"
        />
      )}

      {deletingDeptId && (
        <ConfirmDeleteModal
          isOpen={!!deletingDeptId}
          onClose={() => setDeletingDeptId(null)}
          onConfirm={handleDeptDeleteConfirm}
          itemName="هذا القسم"
        />
      )}

      <AddDocumentModal 
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        onSubmit={addDocument}
      />

      <AddDepartmentModal 
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        onSubmit={editingDeptId ? handleEditDept : addDepartment}
        initialData={editingDeptId}
      />
    </div>
  );
}
