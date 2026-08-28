'use client';

import { useState } from 'react';
import { useIdeas } from '@/lib/hooks';
import { useAuth } from '@/context/AuthContext';
import { Lightbulb, Plus, ThumbsUp, X, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { AddIdeaModal } from '@/components/Modals';

export default function IdeasPage() {
  const { ideas, addIdea, toggleUpvoteIdea, updateIdeaStatus } = useIdeas();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState('All');

  const isAdmin = user?.email === 'ebaderabdul@gmail.com';

  const filteredIdeas = ideas.filter(idea => filter === 'All' || idea.status === filter);

  const getStatusConfig = (status: string) => {
    switch(status) {
      case 'New': return { icon: AlertCircle, color: 'text-blue-500', bg: 'bg-blue-50' };
      case 'Under Review': return { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-50' };
      case 'Approved': return { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50' };
      case 'Rejected': return { icon: X, color: 'text-red-500', bg: 'bg-red-50' };
      default: return { icon: AlertCircle, color: 'text-slate-500', bg: 'bg-slate-50' };
    }
  };

  const handleUpvote = async (ideaId: string, upvotes: string[]) => {
    if (!user?.email) return;
    await toggleUpvoteIdea(ideaId, upvotes, user.email);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Lightbulb className="w-8 h-8 text-[#00629B]" />
            بنك الأفكار
          </h1>
          <p className="text-slate-500">مساحة حرة لطرح وتصويت ومناقشة الأفكار الجديدة.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-[#00629B] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#005180] transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          طرح فكرة
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {['All', 'New', 'Under Review', 'Approved'].map(f => (
          <button 
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition-colors ${
              filter === f 
                ? 'bg-[#00629B] text-white shadow-sm' 
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f === 'All' ? 'الكل' : f === 'New' ? 'جديدة' : f === 'Under Review' ? 'قيد المراجعة' : 'مقبولة'}
          </button>
        ))}
      </div>

      {filteredIdeas.length === 0 ? (
        <div className="glass-card p-12 text-center flex flex-col items-center justify-center">
          <Lightbulb className="w-16 h-16 text-slate-300 mb-4" />
          <h3 className="text-xl font-bold text-slate-700 mb-2">لا توجد أفكار حالياً</h3>
          <p className="text-slate-500">كن أول من يطرح فكرة إبداعية تفيد الفريق والمجتمع!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredIdeas.map((idea) => {
            const hasUpvoted = user?.email && idea.upvotes.includes(user.email);
            const StatusIcon = getStatusConfig(idea.status).icon;
            
            return (
              <div key={idea.id} className="glass-card p-6 flex flex-col hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4 gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 mb-1">{idea.title}</h3>
                    <p className="text-sm text-[#00629B] font-medium">{idea.category}</p>
                  </div>
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${getStatusConfig(idea.status).bg} ${getStatusConfig(idea.status).color}`}>
                    <StatusIcon className="w-3 h-3" />
                    {idea.status === 'New' ? 'جديدة' : idea.status === 'Under Review' ? 'قيد المراجعة' : idea.status === 'Approved' ? 'مقبولة' : 'مرفوضة'}
                  </div>
                </div>
                
                <p className="text-slate-600 text-sm leading-relaxed mb-6 flex-1 whitespace-pre-wrap">
                  {idea.description}
                </p>

                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                      {idea.createdByName.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-xs">
                      <p className="font-bold text-slate-700">{idea.createdByName}</p>
                      <p className="text-slate-400">بواسطة</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {isAdmin && (
                      <select 
                        value={idea.status}
                        onChange={(e) => updateIdeaStatus(idea.id, e.target.value as any)}
                        className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none"
                      >
                        <option value="New">جديدة</option>
                        <option value="Under Review">قيد المراجعة</option>
                        <option value="Approved">مقبولة</option>
                        <option value="Rejected">مرفوضة</option>
                      </select>
                    )}
                    <button 
                      onClick={() => handleUpvote(idea.id, idea.upvotes)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                        hasUpvoted 
                          ? 'bg-blue-50 text-[#00629B] font-bold' 
                          : 'text-slate-500 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <ThumbsUp className={`w-4 h-4 ${hasUpvoted ? 'fill-current' : ''}`} />
                      {idea.upvotes.length}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddIdeaModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={async (data) => {
          await addIdea({
            title: data.title,
            description: data.description,
            category: data.category,
            createdByEmail: user?.email || '',
            createdByName: user?.displayName || 'Unknown',
          });
        }} 
      />
    </div>
  );
}
