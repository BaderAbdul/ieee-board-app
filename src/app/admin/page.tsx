'use client';

import { useAuth } from '@/context/AuthContext';
import { useUsers, UserProfile } from '@/lib/hooks';
import { Shield, ShieldAlert, Users } from 'lucide-react';
import { useState } from 'react';

export default function AdminPage() {
  const { user } = useAuth();
  const { users, updateUserRole } = useUsers();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({});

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

  const handleEdit = (user: UserProfile) => {
    setEditingId(user.id);
    setEditForm({ position: user.position, area: user.area, focus: user.focus, status: user.status });
  };

  const handleSave = async (id: string) => {
    await updateUserRole(id, editForm);
    setEditingId(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Shield className="w-8 h-8 text-[#00629B]" />
            Admin Dashboard
          </h1>
          <p className="text-slate-500" dir="rtl">إدارة أعضاء الفريق، مناصبهم، وصلاحياتهم.</p>
        </div>
        <div className="bg-[#00629B]/10 text-[#00629B] px-4 py-2 rounded-xl font-bold flex items-center gap-2">
          <Users className="w-5 h-5" />
          {users.length} Users
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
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
                  <td className="px-4 py-4">
                    <div className="font-bold text-slate-800">{u.name}</div>
                    <div className="text-xs text-slate-400">{u.email}</div>
                  </td>
                  <td className="px-4 py-4">
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.position || ''} 
                        onChange={(e) => setEditForm({...editForm, position: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <span className="font-semibold text-slate-700">{u.position}</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.area || ''} 
                        onChange={(e) => setEditForm({...editForm, area: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <span className="text-slate-600">{u.area}</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {editingId === u.id ? (
                      <input 
                        type="text" 
                        value={editForm.focus || ''} 
                        onChange={(e) => setEditForm({...editForm, focus: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1 w-full"
                      />
                    ) : (
                      <span className="text-slate-600">{u.focus}</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {editingId === u.id ? (
                      <select 
                        value={editForm.status || 'green'} 
                        onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                        className="border border-slate-300 rounded px-2 py-1"
                      >
                        <option value="green">Green</option>
                        <option value="yellow">Yellow</option>
                        <option value="red">Red</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${u.status === 'green' ? 'bg-green-500' : u.status === 'yellow' ? 'bg-yellow-400' : 'bg-red-500'}`}></div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {editingId === u.id ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleSave(u.id)} className="text-green-600 hover:text-green-700 font-bold text-xs px-2 py-1 bg-green-50 rounded">Save</button>
                        <button onClick={() => setEditingId(null)} className="text-slate-500 hover:text-slate-700 font-bold text-xs px-2 py-1 bg-slate-100 rounded">Cancel</button>
                      </div>
                    ) : (
                      <button onClick={() => handleEdit(u)} className="text-[#00629B] hover:text-blue-700 font-bold text-xs px-3 py-1.5 bg-blue-50 rounded-md">Edit</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
