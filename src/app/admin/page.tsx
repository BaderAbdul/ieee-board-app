'use client';

import { useAuth } from '@/context/AuthContext';
import { useUsers, UserProfile } from '@/lib/hooks';
import { Shield, ShieldAlert, Users, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDeleteModal } from '@/components/Modals';

export default function AdminPage() {
  const { user } = useAuth();
  const { users, updateUserRole, deleteUser } = useUsers();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({});
  
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null);

  // Ensure only the admin can see this page
  if (user?.email !== 'ebaderabdul@gmail.com') {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <ShieldAlert className="w-16 h-16 text-red-500" />
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500" dir="rtl">عذراً، هذه الصفحة مخصصة لمدير النظام فقط.</p>
      </div>
    );
  }

  const handleEdit = (userProfile: UserProfile) => {
    setEditingId(userProfile.id);
    setEditForm({ position: userProfile.position, area: userProfile.area, focus: userProfile.focus, status: userProfile.status });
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

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-start">
          <div className="flex items-center flex-wrap gap-4 mb-2">
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Shield className="w-8 h-8 text-[#00629B]" />
              Admin Dashboard
            </h1>
            <div className="bg-[#00629B]/10 text-[#00629B] px-4 py-2 rounded-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5" />
              {users.length} Users
            </div>
          </div>
          <p className="text-slate-500" dir="rtl">إدارة أعضاء الفريق، مناصبهم، وصلاحياتهم.</p>
        </div>
      </div>

      <div className="glass-card">
        <div className="overflow-x-auto p-4 -mx-4 sm:mx-0">
          <table className="hidden md:table w-full text-sm text-start">
            <thead className="bg-slate-50/50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-4 font-medium">Name & Email</th>
                <th className="px-4 py-4 font-medium">Position</th>
                <th className="px-4 py-4 font-medium">Area</th>
                <th className="px-4 py-4 font-medium">Focus</th>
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
                      <input 
                        type="text" 
                        value={editForm.position || ''} 
                        onChange={(e) => setEditForm({...editForm, position: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="font-semibold text-slate-700">{u.position}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 min-w-[150px]">
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.area || ''} 
                        onChange={(e) => setEditForm({...editForm, area: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="text-slate-600">{u.area}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 min-w-[150px]">
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.focus || ''} 
                        onChange={(e) => setEditForm({...editForm, focus: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="text-slate-600">{u.focus}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 min-w-[100px]">
                    {editingId === u.id ? (
                      <select 
                        value={editForm.status || 'green'} 
                        onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 min-h-[44px]"
                      >
                        <option value="green">Green</option>
                        <option value="yellow">Yellow</option>
                        <option value="red">Red</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full shadow-sm ${u.status === 'green' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : u.status === 'yellow' ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`}></div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4 min-w-[150px]">
                    {editingId === u.id ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleSave(u.id)} className="text-green-600 hover:text-green-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-green-50 rounded">Save</button>
                        <button onClick={() => setEditingId(null)} className="text-slate-500 hover:text-slate-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-slate-100 rounded">Cancel</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEdit(u)} className="text-[#00629B] hover:text-blue-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-blue-50 hover:bg-blue-100 rounded-md transition-colors">Edit</button>
                        <button onClick={() => setDeletingUser(u)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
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
          <div className="md:hidden flex flex-col gap-4">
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
                        className="border border-slate-300 rounded px-2 py-1 min-h-[44px]"
                      >
                        <option value="green">Green</option>
                        <option value="yellow">Yellow</option>
                        <option value="red">Red</option>
                      </select>
                    ) : (
                      <div className={`w-3 h-3 mt-1 rounded-full shadow-sm ${u.status === 'green' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : u.status === 'yellow' ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`}></div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm mt-2">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Position</span>
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.position || ''} 
                        onChange={(e) => setEditForm({...editForm, position: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="font-semibold text-slate-700">{u.position}</span>
                    )}
                  </div>
                  
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Area</span>
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.area || ''} 
                        onChange={(e) => setEditForm({...editForm, area: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="text-slate-600">{u.area}</span>
                    )}
                  </div>
                  
                  <div className="flex flex-col col-span-2">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Focus</span>
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.focus || ''} 
                        onChange={(e) => setEditForm({...editForm, focus: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full min-h-[44px]"
                      />
                    ) : (
                      <span className="text-slate-600">{u.focus}</span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 mt-1">
                    {editingId === u.id ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleSave(u.id)} className="text-green-600 hover:text-green-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-green-50 rounded">Save</button>
                        <button onClick={() => setEditingId(null)} className="text-slate-500 hover:text-slate-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-slate-100 rounded">Cancel</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEdit(u)} className="text-[#00629B] hover:text-blue-700 font-bold text-xs px-4 py-2 min-h-[44px] bg-blue-50 hover:bg-blue-100 rounded-md transition-colors">Edit</button>
                        <button onClick={() => setDeletingUser(u)} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <div className="text-center text-slate-500 py-8">لا يوجد أعضاء حالياً.</div>
            )}
          </div>
        </div>
      </div>

      {deletingUser && (
        <ConfirmDeleteModal
          isOpen={!!deletingUser}
          onClose={() => setDeletingUser(null)}
          onConfirm={handleDeleteConfirm}
          itemName={deletingUser.name}
        />
      )}
    </div>
  );
}
