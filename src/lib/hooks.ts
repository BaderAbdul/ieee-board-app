import type { EventEvaluation } from './event-evaluation';
import type { AnnouncementAttachment } from './announcements';
import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, setDoc, updateDoc, doc, serverTimestamp, orderBy, deleteDoc, arrayUnion, where, Timestamp } from 'firebase/firestore';
import { db, messaging } from './firebase';
import { getToken } from 'firebase/messaging';
import { notify } from './notify';
import { useAuth } from '@/context/AuthContext';
import { isApproved } from './permissions';
import { taskLink, projectLink } from './links';

export interface Department {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  type?: 'specialized' | 'administrative';
  showInLeaderboard?: boolean;
  createdAt?: Timestamp;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  displayName?: string;
  position: string;
  area: string;
  areas?: string[];
  focus: string;
  status: string;
  role?: 'admin' | 'manager' | 'member' | 'user'; // role for project management
  fcmTokens?: string[]; // Added for push notifications
  createdAt?: Timestamp;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  eventType?: string;
  googleEventId?: string;
  location?: string;
  description?: string;
  meetingLink?: string;
  visibility: 'public' | 'leaders' | 'department';
  targetDepartments?: string[];
  targetRole?: 'all' | 'leaders' | 'members'; // To whom within the department
  sendNotification?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  link?: string;
  userIds: string[]; // Who should see this notification
  readBy: string[]; // Who has read this notification
  sourceId?: string; // Optional ID relating to the source (e.g. event ID, task ID)
  type?: 'system' | 'event' | 'task' | 'project' | 'announcement';
  createdAt?: Timestamp;
}

export interface Goal {
  id: string;
  title: string;
  why: string;
  owner: string; // The assigned person's name or ID
  success: string;
  progress: number;
  status: string;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  deadline: string;
  progress: number;
  status: string;
  category: string;
  goalId?: string;
  goalIds?: string[];
  owner?: string;
  owners?: string[];
  department?: string;
  departmentIds?: string[];
  target: string;
  isArchived?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  department?: string;
  departmentIds?: string[];
  owners?: string[];
  deadline: string;
  status: 'To Do' | 'In Progress' | 'Review' | 'Done';
  fileUrl?: string; // Legacy / file uploads
  linkUrl?: string; // For link submissions
  submissionType?: 'file' | 'link' | 'text';
  submissionText?: string;
  linkedTaskId?: string; // Task ID in the main Tasks board
  rating?: number; // 1-5 stars
  actualDeliveryDate?: string;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface ProjectHandoff {
  id: string;
  projectId: string;
  title: string;
  fromDepartment: string;
  toDepartment: string;
  deadline: string;
  status: 'Not Ready' | 'Ready for Handoff' | 'Received' | 'Accepted' | 'Needs Revision';
  fileUrl?: string;
  notes?: string;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  deadline?: string;
  projectId: string;
  owner?: string;
  owners?: string[];
  departmentIds?: string[];
  status: 'To Do' | 'Doing' | 'Done' | 'Blocked';
  priority: 'High' | 'Medium' | 'Low';
  submissionLink?: string;
  linkUrl?: string;
  fileUrl?: string;
  department?: string;
  isArchived?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface Checkin {
  id: string;
  userName: string;
  userEmail: string;
  achieved: string;
  workingOn: string;
  blockers: string;
  needs: string;
  createdAt?: Timestamp;
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'New' | 'Under Review' | 'Approved' | 'Rejected';
  upvotes: string[]; // array of user emails or IDs who upvoted
  createdByEmail: string;
  createdByName: string;
  createdAt?: Timestamp;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type: 'welcome' | 'reward' | 'info' | 'alert';
  targetRole?: 'all' | 'leaders' | 'members';
  targetDepartments?: string[];
  targetUser?: string; // Optional user name/email if targeted (legacy)
  targetUsers?: string[]; // Optional array of users
  targetUserIds?: string[];
  attachment?: AnnouncementAttachment | null;
  senderName?: string;
  expiresAt?: string;
  isActive: boolean;
  gradient?: string; // e.g. "from-amber-400 to-orange-500"
  icon?: string; // e.g. "Gift", "Trophy"
  withConfetti?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: Timestamp;
}

export interface PointTransaction {
  evaluation?: EventEvaluation;
  id: string;
  userId: string; // The user receiving points
  userName: string;
  amount: number;
  reason: string;
  departmentId?: string; // NEW: The department context for the points
  taskId?: string; // NEW: The specific task these points relate to
  awardedByEmail: string;
  awardedByName: string;
  createdAt?: Timestamp;
}

export function useUsers() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile)));
      setLoading(false);
    });
  }, [approved]);

  const updateUserRole = async (userId: string, data: Partial<UserProfile>) => {
    await updateDoc(doc(db, 'users', userId), data);
  };

  const deleteUser = async (userId: string) => {
    await deleteDoc(doc(db, 'users', userId));
  };

  return { loading: approved && loading, users: approved ? users : [], updateUserRole, deleteUser };
}

export function useDepartments() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    if (!approved) return;
    // Fetch all without strict query ordering since we sort locally for complex rules
    const q = query(collection(db, 'departments'));
    return onSnapshot(q, (snapshot) => {
      const depts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Department));
      depts.sort((a, b) => {
        const aIsChair = a.name.toLowerCase().includes('chair') || a.name.includes('الرئاسة');
        const bIsChair = b.name.toLowerCase().includes('chair') || b.name.includes('الرئاسة');

        if (aIsChair && !bIsChair) return -1;
        if (!aIsChair && bIsChair) return 1;
        return a.name.localeCompare(b.name);
      });
      setDepartments(depts);
    });
  }, [approved]);

  const addDepartment = async (data: Omit<Department, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'departments'), {
      ...data,
      createdAt: serverTimestamp(),
    });
  };

  const updateDepartment = async (id: string, data: Partial<Department>) => {
    await updateDoc(doc(db, 'departments', id), data);
  };

  const deleteDepartment = async (id: string) => {
    await deleteDoc(doc(db, 'departments', id));
  };

  return { departments: approved ? departments : [], addDepartment, updateDepartment, deleteDepartment };
}

export function useGoals() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'goals'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal)));
    });
  }, [approved]);

  const addGoal = async (data: Omit<Goal, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'goals'), { ...data, createdAt: serverTimestamp() });
  };

  const updateGoal = async (id: string, data: Partial<Goal>) => {
    await updateDoc(doc(db, 'goals', id), data);
  };

  const deleteGoal = async (id: string) => {
    await deleteDoc(doc(db, 'goals', id));
  };

  return { goals: approved ? goals : [], addGoal, updateGoal, deleteGoal };
}

export function useProjects() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
      setLoading(false);
      setError(null);
    }, () => {
      setLoading(false);
      setError('تعذر تحميل البيانات. تحقق من اتصالك وأعد المحاولة.');
    });
  }, [approved]);

  const addProject = async (data: Omit<Project, 'id' | 'createdAt'>) => {
    const docRef = await addDoc(collection(db, 'projects'), { ...data, createdAt: serverTimestamp() });

    if (data.owners && data.owners.length > 0) {
      notify({
        title: 'تم تعيينك كقائد لمشروع جديد',
        body: data.title,
        link: projectLink(docRef.id),
        audience: { type: 'users', userNames: data.owners },
        sourceId: docRef.id,
        type: 'project'
      });
    }
    return docRef.id;
  };

  const updateProject = async (id: string, data: Partial<Project>) => {
    await updateDoc(doc(db, 'projects', id), data);
  };

  const deleteProject = async (id: string) => {
    await deleteDoc(doc(db, 'projects', id));
  };

  return { projects: approved ? projects : [], loading: approved && loading, error, addProject, updateProject, deleteProject };
}

export function useProjectTasks(projectId?: string) {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'projectTasks'), orderBy('createdAt', 'desc'));

    // We can filter by projectId client-side for simplicity,
    // or add a composite index in firestore later.
    return onSnapshot(q, (snapshot) => {
      const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectTask));
      if (projectId) {
        setProjectTasks(tasks.filter(t => t.projectId === projectId));
      } else {
        setProjectTasks(tasks);
      }
      setLoading(false);
      setError(null);
    }, () => {
      setLoading(false);
      setError('تعذر تحميل البيانات. تحقق من اتصالك وأعد المحاولة.');
    });
  }, [projectId, approved]);

  const addProjectTask = async (data: Omit<ProjectTask, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'projectTasks'), { ...data, createdAt: serverTimestamp() });
  };

  const updateProjectTask = async (id: string, data: Partial<ProjectTask>) => {
    await updateDoc(doc(db, 'projectTasks', id), data);
  };

  const deleteProjectTask = async (id: string) => {
    await deleteDoc(doc(db, 'projectTasks', id));
  };

  return { projectTasks: approved ? projectTasks : [], loading: approved && loading, error, addProjectTask, updateProjectTask, deleteProjectTask };
}

export function useProjectHandoffs(projectId?: string) {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [handoffs, setHandoffs] = useState<ProjectHandoff[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'projectHandoffs'), orderBy('createdAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectHandoff));
      if (projectId) {
        setHandoffs(items.filter(h => h.projectId === projectId));
      } else {
        setHandoffs(items);
      }
    });
  }, [projectId, approved]);

  const addHandoff = async (data: Omit<ProjectHandoff, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'projectHandoffs'), { ...data, createdAt: serverTimestamp() });
  };

  const updateHandoff = async (id: string, data: Partial<ProjectHandoff>) => {
    await updateDoc(doc(db, 'projectHandoffs', id), data);
  };

  const deleteHandoff = async (id: string) => {
    await deleteDoc(doc(db, 'projectHandoffs', id));
  };

  return { handoffs: approved ? handoffs : [], addHandoff, updateHandoff, deleteHandoff };
}

export function useTasks() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
      setLoading(false);
      setError(null);
    }, () => {
      setLoading(false);
      setError('تعذر تحميل البيانات. تحقق من اتصالك وأعد المحاولة.');
    });
  }, [approved]);

  const addTask = async (data: Omit<Task, 'id' | 'createdAt'>): Promise<string> => {
    const docRef = await addDoc(collection(db, 'tasks'), { ...data, createdAt: serverTimestamp() });

    // Dispatch notification
    if (data.owners && data.owners.length > 0) {
      notify({
        title: 'تم إسناد مهمة جديدة إليك',
        body: data.title,
        link: taskLink(docRef.id),
        audience: { type: 'users', userNames: data.owners },
        sourceId: docRef.id,
        type: 'task'
      });
    } else if (data.owner) {
      notify({
        title: 'تم إسناد مهمة جديدة إليك',
        body: data.title,
        link: taskLink(docRef.id),
        audience: { type: 'users', userNames: [data.owner] },
        sourceId: docRef.id,
        type: 'task'
      });
    }

    return docRef.id;
  };

  const updateTask = async (id: string, data: Partial<Task>) => {
    await updateDoc(doc(db, 'tasks', id), data);
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, 'tasks', id));
  };

  const updateTaskStatus = async (id: string, newStatus: Task['status']) => {
    await updateDoc(doc(db, 'tasks', id), { status: newStatus });
  };

  return { tasks: approved ? tasks : [], loading: approved && loading, error, addTask, updateTask, deleteTask, updateTaskStatus };
}

export function useCheckins() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [checkins, setCheckins] = useState<Checkin[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'checkins'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setCheckins(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Checkin)));
    });
  }, [approved]);

  const addCheckin = async (data: Omit<Checkin, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'checkins'), { ...data, createdAt: serverTimestamp() });
  };

  const updateCheckin = async (id: string, data: Partial<Checkin>) => {
    await updateDoc(doc(db, 'checkins', id), data);
  };

  const deleteCheckin = async (id: string) => {
    await deleteDoc(doc(db, 'checkins', id));
  };

  return { checkins: approved ? checkins : [], addCheckin, updateCheckin, deleteCheckin };
}

export function useAnnouncements() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
      setLoading(false);
      setError(null);
    }, () => { setLoading(false); setError('تعذر تحميل الرسائل. تحقق من الاتصال وأعد المحاولة.'); });
  }, [approved]);

  const addAnnouncement = async (data: Omit<Announcement, 'id' | 'createdAt'>, file?: File | null, existingId?: string) => {
    const announcementRef = existingId ? doc(db, 'announcements', existingId) : doc(collection(db, 'announcements'));
    let uploaded: AnnouncementAttachment | undefined;
    try {
      if (file) {
        const { uploadAnnouncementFile } = await import('./announcement-files');
        uploaded = await uploadAnnouncementFile(announcementRef.id, file);
      }
      const payload = {
        ...data,
        ...(uploaded ? { attachment: uploaded } : {}),
      };
      if (existingId) await updateDoc(announcementRef, payload);
      else await setDoc(announcementRef, { ...payload, createdAt: serverTimestamp() });
    } catch (error) {
      if (uploaded?.kind === 'file') {
        const { removeAnnouncementFile } = await import('./announcement-files');
        await removeAnnouncementFile(uploaded.storagePath).catch(() => {});
      }
      throw error;
    }
    if (existingId || !data.isActive) return { id: announcementRef.id, notificationSent: false };
    const audienceType = data.targetUserIds?.length || data.targetUser || data.targetUsers?.length ? 'users' :
      data.targetRole === 'leaders' ? 'leaders' : data.targetDepartments?.length ? 'department' : 'public';
    let notificationSent = true;
    try {
      await notify({
        title: data.type === 'reward' ? 'وصلتك رسالة شكر وتقدير' : data.type === 'welcome' ? 'رسالة ترحيب لك' : 'إعلان جديد',
        body: data.title.includes('{') ? 'لديك رسالة جديدة من إدارة الفريق' : data.title,
        link: data.type === 'reward' ? `/profile#recognition-${announcementRef.id}` : '/',
        audience: {
          type: audienceType,
          userIds: data.targetUserIds,
          userNames: data.targetUsers || (data.targetUser ? [data.targetUser] : undefined),
          targetRole: data.targetRole,
          departmentIds: data.targetDepartments,
        },
        sourceId: announcementRef.id,
        type: 'announcement',
      });
    } catch { notificationSent = false; }
    return { id: announcementRef.id, notificationSent };
  };

  const updateAnnouncement = async (id: string, data: Partial<Announcement>) => {
    await updateDoc(doc(db, 'announcements', id), data);
  };

  const deleteAnnouncement = async (id: string) => {
    await deleteDoc(doc(db, 'announcements', id));
  };

  return { announcements: approved ? announcements : [], loading, error, addAnnouncement, updateAnnouncement, deleteAnnouncement };
}

export function usePoints() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [points, setPoints] = useState<PointTransaction[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'points_transactions'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setPoints(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PointTransaction)));
    });
  }, [approved]);

  const awardPoints = async (data: Omit<PointTransaction, 'id' | 'createdAt'>) => {
    const docRef = await addDoc(collection(db, 'points_transactions'), {
      ...data,
      createdAt: serverTimestamp()
    });

    notify({
      title: data.amount > 0 ? 'تمت إضافة نقاط إليك! 🎉' : data.amount < 0 ? 'تم تحديث نقاط تقييمك' : 'تم تسجيل تقييم جديد',
      body: `${data.amount > 0 ? `لقد حصلت على ${data.amount} نقاط` : data.amount < 0 ? `تم خصم ${Math.abs(data.amount)} نقاط` : 'تم تسجيل تقييمك بدون تغيير رصيد النقاط'}${data.reason ? ` بسبب: ${data.reason}` : ''}`,
      audience: { type: 'users', userIds: [data.userId] },
      sourceId: docRef.id,
      type: 'system'
    });
  };

  const deletePoints = async (id: string) => {
    await deleteDoc(doc(db, 'points_transactions', id));
  };

  const updatePoint = async (id: string, data: Partial<PointTransaction>) => {
    await updateDoc(doc(db, 'points_transactions', id), data);
  };

  return { points: approved ? points : [], awardPoints, deletePoints, updatePoint };
}

export function useIdeas() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [ideas, setIdeas] = useState<Idea[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setIdeas(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Idea)));
    });
  }, [approved]);

  const addIdea = async (data: Omit<Idea, 'id' | 'createdAt' | 'upvotes' | 'status'>) => {
    await addDoc(collection(db, 'ideas'), {
      ...data,
      status: 'New',
      upvotes: [],
      createdAt: serverTimestamp()
    });
  };

  const toggleUpvoteIdea = async (ideaId: string, currentUpvotes: string[], userEmail: string) => {
    const ideaRef = doc(db, 'ideas', ideaId);
    if (currentUpvotes.includes(userEmail)) {
      // Remove upvote
      await updateDoc(ideaRef, {
        upvotes: currentUpvotes.filter(email => email !== userEmail)
      });
    } else {
      // Add upvote
      await updateDoc(ideaRef, {
        upvotes: [...currentUpvotes, userEmail]
      });
    }
  };

  const updateIdeaStatus = async (ideaId: string, newStatus: Idea['status']) => {
    await updateDoc(doc(db, 'ideas', ideaId), { status: newStatus });
  };

  const updateIdea = async (id: string, data: Partial<Idea>) => {
    await updateDoc(doc(db, 'ideas', id), data);
  };

  const deleteIdea = async (id: string) => {
    await deleteDoc(doc(db, 'ideas', id));
  };

  return { ideas: approved ? ideas : [], addIdea, toggleUpvoteIdea, updateIdeaStatus, updateIdea, deleteIdea };
}

export interface AppDocument {
  id: string;
  title: string;
  url: string;
  category: 'Handbook' | 'Template' | 'Policy' | 'Other';
  createdByEmail?: string;
  createdAt?: Timestamp;
}

export function useDocuments() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [documents, setDocuments] = useState<AppDocument[]>([]);

  useEffect(() => {
    if (!approved) return;
    const q = query(collection(db, 'documents'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppDocument)));
    });
  }, [approved]);

  const addDocument = async (data: Omit<AppDocument, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'documents'), { ...data, createdAt: serverTimestamp() });
  };

  const deleteDocument = async (id: string) => {
    await deleteDoc(doc(db, 'documents', id));
  };

  return { documents: approved ? documents : [], addDocument, deleteDocument };
}

// --- Events Hooks ---

export function useEvents() {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!approved) return;
    const q = query(
      collection(db, 'events'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const eventsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CalendarEvent[];
      setEvents(eventsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [approved]);

  const addEvent = async (eventData: Omit<CalendarEvent, 'id' | 'createdAt'>) => {
    return addDoc(collection(db, 'events'), {
      ...eventData,
      createdAt: serverTimestamp()
    });
  };

  const updateEvent = async (id: string, updates: Partial<CalendarEvent>) => {
    const docRef = doc(db, 'events', id);
    return updateDoc(docRef, updates);
  };

  const deleteEvent = async (id: string) => {
    const docRef = doc(db, 'events', id);
    return deleteDoc(docRef);
  };

  return {
    events: approved ? events : [],
    loading: approved && loading,
    addEvent,
    updateEvent,
    deleteEvent
  };
}

// --- Notifications Hooks ---

export function useNotifications(userId?: string) {
  const { profile } = useAuth();
  const approved = isApproved(profile);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!approved) return;
    if (!userId) return;

    const q = query(
      collection(db, 'notifications'),
      where('userIds', 'array-contains-any', ['all', userId]),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allNotifs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AppNotification[];

      // Filter those targeted at this user
      const userNotifs = allNotifs.filter(n => n.userIds?.includes('all') || n.userIds?.includes(userId));
      setNotifications(userNotifs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId, approved]);

  const addNotification = async (notificationData: Omit<AppNotification, 'id' | 'createdAt'>) => {
    return addDoc(collection(db, 'notifications'), {
      ...notificationData,
      createdAt: serverTimestamp()
    });
  };

  const markAsRead = async (notificationId: string, userId: string) => {
    const notif = notifications.find(n => n.id === notificationId);
    if (!notif) return;

    if (!notif.readBy.includes(userId)) {
      const docRef = doc(db, 'notifications', notificationId);
      return updateDoc(docRef, { readBy: arrayUnion(userId) });
    }
  };

  return {
    notifications: approved && userId ? notifications : [],
    loading: approved && Boolean(userId) && loading,
    addNotification,
    markAsRead
  };
}

// Permission is requested only from the user's explicit button click.
export function usePushNotifications(userId?: string) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'enabled' | 'error'>('idle');
  const [error, setError] = useState('');
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '';
  const configured = /^[A-Za-z0-9_-]{87}=?$/.test(vapidKey);

  const enablePush = async () => {
    if (!userId || !configured) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setError('هذا المتصفح لا يدعم إشعارات الجهاز.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setError('');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('لم يتم السماح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح.');
      const msg = await messaging();
      if (!msg) throw new Error('هذا المتصفح لا يدعم إشعارات الجهاز.');
      const { firebaseConfig } = await import('./firebase');
      const registration = await navigator.serviceWorker.register(
        `/firebase-messaging-sw.js?config=${encodeURIComponent(JSON.stringify(firebaseConfig))}`,
        { scope: '/' },
      );
      // Wait for this registration to activate before asking FCM to use it.
      if (!registration.active) {
        const worker = registration.installing || registration.waiting;
        if (worker) await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error('تعذر تفعيل الإشعارات. حاول مرة أخرى.')), 15000);
          const onChange = () => {
            if (worker.state === 'activated' || worker.state === 'redundant') {
              clearTimeout(timeout);
              worker.removeEventListener('statechange', onChange);
              if (worker.state === 'activated') resolve();
              else reject(new Error('تعذر تفعيل الإشعارات. حاول مرة أخرى.'));
            }
          };
          worker.addEventListener('statechange', onChange);
          onChange();
        });
      }
      const token = await getToken(msg, { vapidKey, serviceWorkerRegistration: registration });
      if (!token) throw new Error('تعذر تفعيل الإشعارات. حاول مرة أخرى.');
      await updateDoc(doc(db, 'users', userId), { fcmTokens: arrayUnion(token) });
      setStatus('enabled');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تفعيل الإشعارات.');
      setStatus('error');
    }
  };

  return { configured, status, error, enablePush };
}
