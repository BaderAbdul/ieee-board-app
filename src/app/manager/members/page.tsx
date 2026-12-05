'use client';

import type { UserProfile, PointTransaction } from '@/lib/hooks';

import { useAuth } from '@/context/AuthContext';
import { useUsers, usePoints, useTasks, useDepartments } from '@/lib/hooks';
import { ShieldAlert, Users, Award, Plus, Star, Search, Activity, Trash2, Edit2, X, Check, LayoutGrid, List, CheckCircle2, Clock } from 'lucide-react';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Modal } from '@/components/Modals';
import { EventPointsCalculator } from '@/components/EventPointsCalculator';
import { calculateEventEvaluation, emptyEventEvaluation, isEventsDepartment, EVENT_EVALUATION_MODEL, CRITERIA, TASK_SIZES } from '@/lib/event-evaluation';

export default function ManagerMembersPage() {
  const { user, profile } = useAuth();
  const { users } = useUsers();
  const { points, awardPoints, deletePoints, updatePoint } = usePoints();
  const { tasks } = useTasks();
  const { departments } = useDepartments();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('points-desc');
  const [areaFilter, setAreaFilter] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pointsAmount, setPointsAmount] = useState(10);
  const [pointsReason, setPointsReason] = useState('');
  const [eventEvaluation, setEventEvaluation] = useState(emptyEventEvaluation);
  const [editEvaluation, setEditEvaluation] = useState(emptyEventEvaluation);
  const [isUpdatingPoint, setIsUpdatingPoint] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [loading, setLoading] = useState(false);

  // Activity Modal state
  const [activityUser, setActivityUser] = useState<UserProfile | null>(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingPoint, setEditingPoint] = useState<PointTransaction | null>(null);
  const [editAmount, setEditAmount] = useState(0);
  const [editReason, setEditReason] = useState('');

  const isManager = profile?.role === 'manager' || profile?.role === 'admin';
  const managerAreas = useMemo(() => profile?.areas || (profile?.area ? [profile.area] : []), [profile]);
  const defaultArea = managerAreas.length > 0 ? managerAreas[0] : '';
  const [selectedDepartment, setSelectedDepartment] = useState(defaultArea);
  const departmentChoices = Array.from(new Set(profile?.role === 'admin'
    ? [...managerAreas, ...departments.map(department => department.name)] : managerAreas)).filter(Boolean);
  const departmentName = (value: string) => departments.find(department => department.id === value)?.name || value;
  const eventDepartment = isEventsDepartment(departmentName(selectedDepartment));
  const eventResult = eventDepartment ? calculateEventEvaluation(eventEvaluation) : null;

  const openAwardModal = (member: UserProfile) => {
    const areas = member.areas?.length ? member.areas : member.area ? [member.area] : [];
    const shared = departmentChoices.filter(area => areas.includes(area));
    setSelectedUser(member);
    setSelectedDepartment(shared.find(area => isEventsDepartment(departmentName(area))) || shared[0] || defaultArea || departmentChoices[0] || '');
    setEventEvaluation(emptyEventEvaluation());
    setPointsAmount(10);
    setPointsReason('');
    setLinkedTaskId('');
    setIsModalOpen(true);
  };


  const departmentUsers = users.filter(u => {
    if (u.role === 'admin' || u.role === 'manager') return false;

    // Check if user belongs to manager's departments (unless manager is admin)
    let isInDepartment = false;
    if (profile?.role === 'admin') {
      isInDepartment = true;
    } else {
      const userAreas = (u.areas && u.areas.length > 0) ? u.areas : (u.area ? [u.area] : []);
      isInDepartment = userAreas.some((d: string) => managerAreas.includes(d));
    }

    if (!isInDepartment) return false;

    const areas = u.areas?.length ? u.areas : u.area ? [u.area] : [];
    if (areaFilter && !areas.some(area => departmentName(area) === areaFilter)) return false;

    // Apply search filter
    if (searchQuery.trim() !== '') {
      const query = searchQuery.trim().toLowerCase();
      const userAreasStr = ((u.areas && u.areas.length > 0) ? u.areas.join(' ') : (u.area || '')).toLowerCase();
      const matchName = `${u.displayName || ''} ${u.name || ''} ${u.email || ''}`.toLowerCase().includes(query);
      const matchPosition = u.position?.toLowerCase().includes(query);
      const matchArea = userAreasStr.includes(query);
      return matchName || matchPosition || matchArea;
    }

    return true;
  });

  const handleAwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const calculated = eventDepartment ? calculateEventEvaluation(eventEvaluation) : null;
    if (eventDepartment && !calculated) {
      toast.error('اختر حجم المهمة ودرجة لكل بند قبل اعتماد التقييم');
      return;
    }
    const amount = calculated?.points ?? Number(pointsAmount);
    if (!selectedUser || !Number.isFinite(amount) || (!eventDepartment && amount === 0) || !pointsReason.trim() || !selectedDepartment || !departmentChoices.includes(selectedDepartment)) {
      toast.error('يرجى تعبئة جميع الحقول المطلوبة بقيم صحيحة');
      return;
    }

    setLoading(true);
    try {
      await awardPoints({
        userId: selectedUser.id,
        userName: selectedUser.name,
        amount,
        reason: pointsReason.trim(),
        ...(calculated ? { evaluation: calculated.evaluation } : {}),
        departmentId: selectedDepartment,
        taskId: linkedTaskId || undefined,
        awardedByEmail: user?.email || '',
        awardedByName: profile?.name || 'القائد',
      });
      toast.success(amount > 0 ? `تم منح ${amount} نقاط بنجاح` : amount < 0 ? `تم خصم ${Math.abs(amount)} نقاط بنجاح` : 'تم حفظ التقييم بدون تغيير رصيد النقاط');
      setEventEvaluation(emptyEventEvaluation());
      setIsModalOpen(false);
      setPointsReason('');
      setPointsAmount(10);
      setLinkedTaskId('');
    } catch {
      toast.error('حدث خطأ أثناء منح النقاط');
    }
    setLoading(false);
  };

  const handleUpdatePoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPoint || isUpdatingPoint) return;
    const isCalculated = editingPoint.evaluation?.model === EVENT_EVALUATION_MODEL;
    const calculated = isCalculated ? calculateEventEvaluation(editEvaluation) : null;
    if (isCalculated && !calculated) { toast.error('أكمل بنود التقييم'); return; }
    const amount = calculated?.points ?? Number(editAmount);
    if (!Number.isFinite(amount) || !editReason.trim()) { toast.error('أدخل سببًا ومبلغًا صحيحًا'); return; }
    setIsUpdatingPoint(true);
    try {
      await updatePoint(editingPoint.id, {
        amount, reason: editReason.trim(),
        ...(calculated ? { evaluation: calculated.evaluation } : {}),
      });
      toast.success('تم تحديث التقييم بنجاح');
      setEditingPoint(null);
    } catch { toast.error('حدث خطأ أثناء تحديث التقييم'); }
    finally { setIsUpdatingPoint(false); }
  };

  const handleDeletePoint = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا التقييم؟ سيتم خصم/إرجاع النقاط من العضو.')) return;
    try {
      await deletePoints(id);
      toast.success('تم حذف التقييم بنجاح');
    } catch {
      toast.error('حدث خطأ أثناء حذف التقييم');
    }
  };

  const getUserPointsBreakdown = (userId: string) => {
    const breakdown: Record<string, number> = {};
    let total = 0;

    let userPoints = points.filter(p => p.userId === userId);
    if (profile?.role !== 'admin') {
      // Manager can only see points from their areas
      userPoints = userPoints.filter(p => managerAreas.includes(p.departmentId || ''));
    }

    userPoints.forEach(p => {
      const dept = p.departmentId || 'عام';
      breakdown[dept] = (breakdown[dept] || 0) + Number(p.amount);
      total += Number(p.amount);
    });
    return { breakdown, total };
  };

  const getUserTaskStats = (userName: string) => {
    const userTasksList = tasks.filter(t => t.owner === userName || (t.owners && t.owners.includes(userName)));
    const completed = userTasksList.filter(t => t.status === 'Done').length;
    return {
      total: userTasksList.length,
      completed,
      doing: userTasksList.filter(t => t.status === 'Doing').length
    };
  };

  // Get tasks for the selected user to populate the Linked Task dropdown
  const userTasks = useMemo(() => {
    if (!selectedUser) return [];
    return tasks.filter(t => t.owner === selectedUser.name || (t.owners && t.owners.includes(selectedUser.name)));
  }, [tasks, selectedUser]);

  // Get points for the activity modal
  const activityPoints = useMemo(() => {
    if (!activityUser) return [];

    let userPoints = points.filter(p => p.userId === activityUser.id);
    if (profile?.role !== 'admin') {
      userPoints = userPoints.filter(p => managerAreas.includes(p.departmentId || ''));
    }

    return userPoints.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
  }, [points, activityUser, profile, managerAreas]);

  const activityTasks = useMemo(() => {
    if (!activityUser) return [];
    return tasks.filter(t => t.owner === activityUser.name || (t.owners && t.owners.includes(activityUser.name)));
  }, [tasks, activityUser]);

  const memberRows = departmentUsers.map(member => ({ member, pointsData: getUserPointsBreakdown(member.id), taskStats: getUserTaskStats(member.name) }));
  memberRows.sort((a, b) => {
    const nameOrder = (a.member.displayName || a.member.name).localeCompare(b.member.displayName || b.member.name, 'ar');
    if (sortBy === 'name') return nameOrder;
    if (sortBy === 'points-asc') return a.pointsData.total - b.pointsData.total || nameOrder;
    if (sortBy === 'completed') return b.taskStats.completed - a.taskStats.completed || nameOrder;
    if (sortBy === 'doing') return b.taskStats.doing - a.taskStats.doing || nameOrder;
    return b.pointsData.total - a.pointsData.total || nameOrder;
  });
  const filterAreas = Array.from(new Set(users.filter(member => member.role !== 'admin' && member.role !== 'manager').flatMap(member => member.areas?.length ? member.areas : member.area ? [member.area] : []).filter(area => profile?.role === 'admin' || managerAreas.includes(area)).map(departmentName))).sort((a, b) => a.localeCompare(b, 'ar'));

  if (!isManager) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <ShieldAlert className="w-16 h-16 text-red-500" />
        <h1 className="ui-title text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500" dir="rtl">عذراً، هذه الصفحة مخصصة لقادة الأقسام فقط.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="ui-title text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Users className="w-8 h-8 text-[#00629B]" />
            إدارة الأعضاء
          </h1>
          <p className="ui-description">إدارة وتقييم أعضاء قسمك ومنح نقاط التقييم واستعراض الإحصائيات.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200">
            <button
              aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'list' ? 'bg-white text-[#00629B] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              title="عرض قائمة أفقي"
            >
              <List className="w-4 h-4" />
              <span>قائمة أفقي</span>
            </button>
            <button
              aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'grid' ? 'bg-white text-[#00629B] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              title="عرض بطاقات"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>مربعات</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <Search className="w-5 h-5 text-slate-400" />
            </div>
            <input
              type="search" aria-label="البحث عن عضو"
              className="min-h-[44px] w-full pr-10 pl-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#00629B] focus:border-transparent outline-none transition-all bg-white"
              placeholder="ابحث بالاسم، البريد أو القسم..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="ui-surface flex flex-wrap items-end gap-4 p-4">
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 flex-1 min-w-[160px]">ترتيب حسب
          <select value={sortBy} onChange={event => setSortBy(event.target.value)} className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800">
            <option value="points-desc">النقاط: الأعلى أولًا</option><option value="points-asc">النقاط: الأقل أولًا</option><option value="name">الاسم: أبجديًا</option><option value="completed">المهام المكتملة: الأكثر أولًا</option><option value="doing">المهام الجارية: الأكثر أولًا</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600 flex-1 min-w-[160px]">القسم
          <select value={areaFilter} onChange={event => setAreaFilter(event.target.value)} className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800">
            <option value="">كل الأقسام</option>{filterAreas.map(area => <option key={area} value={area}>{area}</option>)}
          </select>
        </label>
        <p role="status" className="py-3 text-sm text-slate-500">{memberRows.length} عضو</p>
      </div>

      {/* Horizontal List View (Default) */}
      {viewMode === 'list' && (
        <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-4">العضو</th>
                  <th className="py-4 px-4">القسم / المسمى</th>
                  <th className="py-4 px-4 text-center">إجمالي النقاط</th>
                  <th className="py-4 px-4 text-center">إحصائيات المهام</th>
                  <th className="py-4 px-4 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {memberRows.map(({ member, pointsData, taskStats }) => {
                  const departmentLabel = (member.areas && member.areas.length > 0) ? member.areas.map(departmentName).join(' ، ') : (departmentName(member.area) || 'عام');

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* User Info */}
                      <td className="py-4 px-4">
                        <Link href={`/profile/member?id=${encodeURIComponent(member.id)}`} className="flex min-h-[44px] items-center gap-3 rounded-lg hover:text-[#00629B]">
                          <div className="w-10 h-10 rounded-full bg-blue-50 text-[#00629B] font-bold text-base flex items-center justify-center shrink-0 border border-blue-100">
                            {member.name?.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 text-base">{member.displayName || member.name}</div>
                            <div className="text-xs text-slate-500 break-all">{member.email || ''}</div>
                          </div>
                        </Link>
                      </td>

                      {/* Department / Position */}
                      <td className="py-4 px-4">
                        <div>
                          <span className="inline-block bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-md font-semibold mb-1">
                            {departmentLabel}
                          </span>
                          <div className="text-xs text-slate-500">{member.position || 'عضو'}</div>
                        </div>
                      </td>

                      {/* Points */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex flex-col gap-1 items-center">
                          <div className="inline-flex items-center gap-1.5 text-amber-600 font-bold bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200/50">
                            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                            <span>{pointsData.total} نقطة</span>
                          </div>
                          {Object.keys(pointsData.breakdown).length > 0 && (
                            <div className="flex flex-wrap gap-1 justify-center mt-1">
                              {Object.entries(pointsData.breakdown).map(([dept, amount]) => (
                                <span key={dept} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium border border-slate-200" title={`نقاط قسم ${dept}`}>
                                  {departmentName(dept)}: {amount}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Task Stats */}
                      <td className="py-4 px-4 text-center">
                        <div className="inline-flex items-center gap-3">
                          <div className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg font-semibold" title="المهام المكتملة">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{taskStats.completed} / {taskStats.total} مكتملة</span>
                          </div>
                          {taskStats.doing > 0 && (
                            <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-lg font-semibold" title="قيد التنفيذ">
                              <Clock className="w-3.5 h-3.5 text-blue-600" />
                              <span>{taskStats.doing} جارية</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setActivityUser(member);
                              setIsActivityModalOpen(true);
                            }}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 min-h-[44px] whitespace-nowrap px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
                            title="سجل النشاط والتعديل"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>سجل النشاط</span>
                          </button>

                          <button
                            onClick={() => {
                              openAwardModal(member);
                            }}
                            className="bg-[#00629B] hover:bg-[#004e7c] text-white min-h-[44px] whitespace-nowrap px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold shadow-sm"
                            title="منح نقاط تقييم"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>تقييم</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Cards keep member actions accessible on smaller screens. */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 ${viewMode === 'list' ? 'lg:hidden' : ''}`}>
          {memberRows.map(({ member, pointsData, taskStats }) => {

            return (
              <div key={member.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-[#00629B]"></div>

                <Link href={`/profile/member?id=${encodeURIComponent(member.id)}`} className="flex items-center gap-3 mb-4 rounded-lg hover:text-[#00629B]">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-[#00629B] font-bold text-lg shrink-0">
                    {member.name?.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 text-lg leading-tight break-words">{member.displayName || member.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed break-words">{member.position || 'عضو'} {((member.areas && member.areas.length > 0) ? ` - ${member.areas.join(' و ')}` : (member.area ? ` - ${member.area}` : ''))}</p>
                  </div>
                </Link>

                <div className="flex items-center gap-2 mb-4 text-xs text-slate-500 bg-slate-50 p-2 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>إنجاز المهام: <b>{taskStats.completed} / {taskStats.total}</b></span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 mt-auto pt-4 border-t border-slate-100">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-amber-600 font-bold bg-amber-50 px-3 py-1.5 rounded-lg w-fit">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                      {pointsData.total} نقطة
                    </div>
                    {Object.keys(pointsData.breakdown).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Object.entries(pointsData.breakdown).map(([dept, amount]) => (
                          <span key={dept} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium border border-slate-200">
                            {departmentName(dept)}: {amount}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setActivityUser(member);
                        setIsActivityModalOpen(true);
                      }}
                      className="bg-slate-50 text-slate-700 hover:bg-slate-200 min-h-[44px] min-w-[44px] justify-center p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                      title="نشاط العضو"
                    >
                      <Activity className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        openAwardModal(member);
                      }}
                      className="bg-blue-50 text-blue-700 hover:bg-blue-100 min-h-[44px] min-w-[44px] justify-center p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                      title="منح نقاط تقييم"
                    >
                      <Plus className="w-4 h-4" /> تقييم
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      {departmentUsers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-500">
          لا يوجد أعضاء مطابقين لبحثك أو مضافين في قسمك حالياً.
        </div>
      )}

      {/* Award Points Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`تقييم: ${selectedUser?.name}`}>
        <form onSubmit={handleAwardSubmit} className="space-y-4">
          {departmentChoices.length === 1 && selectedDepartment && <p className="text-sm text-slate-600">القسم: {departmentName(selectedDepartment)}</p>}
          {departmentChoices.length === 0 && <p role="alert" className="text-sm text-red-700">لا يوجد قسم متاح للتقييم. يلزم تحديد قسم للقائد قبل منح النقاط.</p>}

          {(departmentChoices.length > 1 || (departmentChoices.length === 1 && !selectedDepartment)) && (
            <div>
              <label htmlFor="award-department" className="block text-sm font-semibold text-slate-700 mb-1">القسم</label>
              <select id="award-department"
                required disabled={loading}
                className="w-full min-h-[44px] px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                value={selectedDepartment}
                onChange={e => { setSelectedDepartment(e.target.value); setEventEvaluation(emptyEventEvaluation()); }}
              >
                <option value="">اختر القسم...</option>
                {departmentChoices.map((area: string) => (
                  <option key={area} value={area}>{departmentName(area)}</option>
                ))}
              </select>
            </div>
          )}

          {eventDepartment ? (
            <EventPointsCalculator value={eventEvaluation} onChange={setEventEvaluation} disabled={loading} />
          ) : (
          <div>
            <label htmlFor="award-amount" className="block text-sm font-semibold text-slate-700 mb-1">النقاط (يمكن أن تكون بالسالب للخصم)</label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {[5, 10, 20, 50].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPointsAmount(val)}
                  className={`flex-1 min-w-[60px] py-2 rounded-lg font-bold transition-colors ${pointsAmount === val ? 'bg-green-600 text-white shadow-sm' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                >
                  +{val}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[-5, -10, -20].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPointsAmount(val)}
                  className={`flex-1 min-w-[60px] py-2 rounded-lg font-bold transition-colors ${pointsAmount === val ? 'bg-red-600 text-white shadow-sm' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
                >
                  {val}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <input
                id="award-amount" type="number"
                required
                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
                placeholder="أو اكتب رقماً مخصصاً"
                value={pointsAmount}
                onChange={e => setPointsAmount(Number(e.target.value))}
              />
            </div>
          </div>

          )}

          <div>
            <label htmlFor="award-reason" className="block text-sm font-semibold text-slate-700 mb-1">{eventDepartment ? 'عنوان المهمة أو الإنجاز' : 'سبب التقييم (الإنجاز)'}</label>
            <textarea id="award-reason"
              required
              rows={3}
              className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
              placeholder="مثال: إنجاز مهمة تصميم الهوية البصرية قبل الموعد المحدد بإتقان عالي"
              value={pointsReason}
              onChange={e => setPointsReason(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="award-linked-task" className="block text-sm font-semibold text-slate-700 mb-1">ربط التقييم بمهمة (اختياري)</label>
            <select id="award-linked-task"
              className="w-full min-h-[44px] px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#00629B]"
              value={linkedTaskId}
              onChange={e => { setLinkedTaskId(e.target.value); const task = userTasks.find(item => item.id === e.target.value); if (task && !pointsReason.trim()) setPointsReason(task.title); }}
            >
              <option value="">-- بدون مهمة --</option>
              {userTasks.map(task => (
                <option key={task.id} value={task.id}>{task.title}</option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={loading || !selectedDepartment || (eventDepartment && !eventResult)} className="w-full bg-[#00629B] text-white py-3 rounded-lg font-bold hover:bg-[#005180] transition-colors disabled:opacity-50 mt-4 flex items-center justify-center gap-2">
            {loading ? 'جاري الحفظ...' : <><Award className="w-5 h-5" /> اعتماد التقييم</>}
          </button>
        </form>
      </Modal>

      {/* Activity Modal */}
      <Modal isOpen={isActivityModalOpen} onClose={() => { setIsActivityModalOpen(false); setEditingPoint(null); }} title={`نشاط العضو: ${activityUser?.name}`}>
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">

          {/* Points History Section */}
          <div className="space-y-3">
            <h3 className="font-bold text-lg text-slate-800 border-b pb-2 flex justify-between items-center">
              <span>سجل النقاط</span>
              <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{getUserPointsBreakdown(activityUser?.id || '').total} نقطة إجمالية</span>
            </h3>

            {activityPoints.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-4">لا يوجد سجل نقاط لهذا العضو حتى الآن.</p>
            ) : (
              <div className="space-y-3">
                {activityPoints.map(pt => (
                  <div key={pt.id} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    {editingPoint?.id === pt.id ? (
                      <form onSubmit={handleUpdatePoint} className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="text-xs font-semibold text-slate-500">السبب</label>
                            <input
                              type="text"
                              required
                              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded focus:ring-1 focus:ring-[#00629B] outline-none"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                            />
                          </div>
                          {!editingPoint.evaluation && (
                          <div className="w-24">
                            <label className="text-xs font-semibold text-slate-500">النقاط</label>
                            <input
                              type="number"
                              required
                              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded focus:ring-1 focus:ring-[#00629B] outline-none"
                              value={editAmount}
                              onChange={(e) => setEditAmount(Number(e.target.value))}
                            />
                          </div>
                          )}
                        </div>
                        {editingPoint.evaluation?.model === EVENT_EVALUATION_MODEL && <EventPointsCalculator value={editEvaluation} onChange={setEditEvaluation} disabled={isUpdatingPoint} />}
                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setEditingPoint(null)}
                            className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-200 hover:bg-slate-300 rounded-lg flex items-center gap-1"
                          >
                            <X className="w-3 h-3" /> إلغاء
                          </button>
                          <button
                            type="submit" disabled={isUpdatingPoint || (!!editingPoint.evaluation && !calculateEventEvaluation(editEvaluation))}
                            className="px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50 bg-green-600 hover:bg-green-700 rounded-lg flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> {isUpdatingPoint ? 'جاري الحفظ...' : 'حفظ'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${Number(pt.amount) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {Number(pt.amount) >= 0 ? '+' : ''}{pt.amount}
                            </span>
                            {pt.departmentId && (
                              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-semibold border border-slate-200">
                                {pt.departmentId}
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {pt.createdAt && typeof pt.createdAt.toDate === 'function'
                                ? pt.createdAt.toDate().toLocaleDateString('ar-SA')
                                : 'مؤخراً'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingPoint(pt);
                                setEditEvaluation(pt.evaluation?.model === EVENT_EVALUATION_MODEL ? { taskSize: pt.evaluation.taskSize, ratings: { ...pt.evaluation.ratings }, notes: pt.evaluation.notes || '' } : emptyEventEvaluation());
                                setEditAmount(Number(pt.amount));
                                setEditReason(pt.reason);
                              }}
                              className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              title="تعديل"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePoint(pt.id)}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              title="حذف"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{pt.reason}</p>
                        {pt.evaluation?.model === EVENT_EVALUATION_MODEL && <details className="mt-3 rounded-lg bg-white border border-slate-200 p-3">
                          <summary className="cursor-pointer text-xs font-bold text-[#00629B]">تفاصيل حساب النقاط · {pt.evaluation.label}</summary>
                          <dl className="grid grid-cols-2 gap-2 mt-3 text-xs text-slate-700">
                            <div><dt className="text-slate-500">حجم المهمة</dt><dd>{TASK_SIZES.find(size => size.value === pt.evaluation?.taskSize)?.label}</dd></div>
                            <div><dt className="text-slate-500">المجموع</dt><dd>{pt.evaluation.total} / 20</dd></div>
                            {CRITERIA.map(criterion => <div key={criterion.key}><dt className="text-slate-500">{criterion.label}</dt><dd>{pt.evaluation?.ratings[criterion.key]} / 5</dd></div>)}
                          </dl>
                          {pt.evaluation.capped && <p className="text-xs text-amber-900 mt-2">طُبّق سقف تحقق جزئي لوجود بند أقل من 3.</p>}
                          {pt.evaluation.notes && <p className="text-xs text-slate-600 whitespace-pre-wrap mt-2">{pt.evaluation.notes}</p>}
                        </details>}

                        <p className="text-xs text-slate-400 mt-2">
                          بواسطة: {pt.awardedByName || pt.awardedByEmail} {pt.departmentId ? `(${pt.departmentId})` : ''}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tasks Summary Section */}
          <div className="space-y-3 pt-4 border-t">
            <h3 className="font-bold text-lg text-slate-800 pb-2">المهام المرتبطة</h3>
            {activityTasks.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-4">لا توجد مهام مسندة لهذا العضو.</p>
            ) : (
              <div className="grid gap-2">
                {activityTasks.map(task => (
                  <div key={task.id} className="flex justify-between items-center bg-white border border-slate-200 p-3 rounded-lg">
                    <span className="text-sm font-medium text-slate-700 truncate flex-1">{task.title}</span>
                    <span className={`text-xs px-2 py-1 rounded-full font-bold mr-2 ${
                      task.status === 'Done' ? 'bg-green-100 text-green-700' :
                      task.status === 'Doing' ? 'bg-blue-100 text-blue-700' :
                      task.status === 'Blocked' ? 'bg-red-100 text-red-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </Modal>

    </div>
  );
}
