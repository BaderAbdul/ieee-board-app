import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, orderBy, deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface Department {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  type?: 'specialized' | 'administrative';
  createdAt?: any;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  position: string;
  area: string;
  areas?: string[];
  focus: string;
  status: string;
  role?: 'admin' | 'manager' | 'member' | 'user'; // role for project management
  createdAt?: any;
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
  createdAt?: any;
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
  createdAt?: any;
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
  createdAt?: any;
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
  createdAt?: any;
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
  isArchived?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: any;
}

export interface Checkin {
  id: string;
  userName: string;
  userEmail: string;
  achieved: string;
  workingOn: string;
  blockers: string;
  needs: string;
  createdAt?: any;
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
  createdAt?: any;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type: 'welcome' | 'reward' | 'info';
  targetUser?: string; // Optional user name/email if targeted (legacy)
  targetUsers?: string[]; // Optional array of users
  isActive: boolean;
  gradient?: string; // e.g. "from-amber-400 to-orange-500"
  icon?: string; // e.g. "Gift", "Trophy"
  withConfetti?: boolean;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: any;
}

export interface PointTransaction {
  id: string;
  userId: string; // The user receiving points
  userName: string;
  amount: number;
  reason: string;
  departmentId?: string; // NEW: The department context for the points
  taskId?: string; // NEW: The specific task these points relate to
  awardedByEmail: string;
  awardedByName: string;
  createdAt?: any;
}

export function useUsers() {
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile)));
    });
  }, []);

  const updateUserRole = async (userId: string, data: Partial<UserProfile>) => {
    await updateDoc(doc(db, 'users', userId), data);
  };

  const deleteUser = async (userId: string) => {
    await deleteDoc(doc(db, 'users', userId));
  };

  return { users, updateUserRole, deleteUser };
}

export function useDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    // Fetch all without strict query ordering since we sort locally for complex rules
    const q = query(collection(db, 'departments'));
    return onSnapshot(q, (snapshot) => {
      let depts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Department));
      depts.sort((a, b) => {
        const aIsChair = a.name.toLowerCase().includes('chair') || a.name.includes('الرئاسة');
        const bIsChair = b.name.toLowerCase().includes('chair') || b.name.includes('الرئاسة');
        
        if (aIsChair && !bIsChair) return -1;
        if (!aIsChair && bIsChair) return 1;
        return a.name.localeCompare(b.name);
      });
      setDepartments(depts);
    });
  }, []);

  const addDepartment = async (data: any) => {
    await addDoc(collection(db, 'departments'), {
      ...data,
      createdAt: serverTimestamp(),
    });
  };

  const updateDepartment = async (id: string, data: any) => {
    await updateDoc(doc(db, 'departments', id), data);
  };

  const deleteDepartment = async (id: string) => {
    await deleteDoc(doc(db, 'departments', id));
  };

  return { departments, addDepartment, updateDepartment, deleteDepartment };
}

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'goals'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal)));
    });
  }, []);

  const addGoal = async (data: Omit<Goal, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'goals'), { ...data, createdAt: serverTimestamp() });
  };

  const updateGoal = async (id: string, data: Partial<Goal>) => {
    await updateDoc(doc(db, 'goals', id), data);
  };

  const deleteGoal = async (id: string) => {
    await deleteDoc(doc(db, 'goals', id));
  };

  return { goals, addGoal, updateGoal, deleteGoal };
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    });
  }, []);

  const addProject = async (data: Omit<Project, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'projects'), { ...data, createdAt: serverTimestamp() });
  };

  const updateProject = async (id: string, data: Partial<Project>) => {
    await updateDoc(doc(db, 'projects', id), data);
  };

  const deleteProject = async (id: string) => {
    await deleteDoc(doc(db, 'projects', id));
  };

  return { projects, addProject, updateProject, deleteProject };
}

export function useProjectTasks(projectId?: string) {
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);

  useEffect(() => {
    let q = query(collection(db, 'projectTasks'), orderBy('createdAt', 'desc'));
    
    // We can filter by projectId client-side for simplicity, 
    // or add a composite index in firestore later.
    return onSnapshot(q, (snapshot) => {
      const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectTask));
      if (projectId) {
        setProjectTasks(tasks.filter(t => t.projectId === projectId));
      } else {
        setProjectTasks(tasks);
      }
    });
  }, [projectId]);

  const addProjectTask = async (data: Omit<ProjectTask, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'projectTasks'), { ...data, createdAt: serverTimestamp() });
  };

  const updateProjectTask = async (id: string, data: Partial<ProjectTask>) => {
    await updateDoc(doc(db, 'projectTasks', id), data);
  };

  const deleteProjectTask = async (id: string) => {
    await deleteDoc(doc(db, 'projectTasks', id));
  };

  return { projectTasks, addProjectTask, updateProjectTask, deleteProjectTask };
}

export function useProjectHandoffs(projectId?: string) {
  const [handoffs, setHandoffs] = useState<ProjectHandoff[]>([]);

  useEffect(() => {
    let q = query(collection(db, 'projectHandoffs'), orderBy('createdAt', 'desc'));
    
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectHandoff));
      if (projectId) {
        setHandoffs(items.filter(h => h.projectId === projectId));
      } else {
        setHandoffs(items);
      }
    });
  }, [projectId]);

  const addHandoff = async (data: Omit<ProjectHandoff, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'projectHandoffs'), { ...data, createdAt: serverTimestamp() });
  };

  const updateHandoff = async (id: string, data: Partial<ProjectHandoff>) => {
    await updateDoc(doc(db, 'projectHandoffs', id), data);
  };

  const deleteHandoff = async (id: string) => {
    await deleteDoc(doc(db, 'projectHandoffs', id));
  };

  return { handoffs, addHandoff, updateHandoff, deleteHandoff };
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    });
  }, []);

  const addTask = async (data: Omit<Task, 'id' | 'createdAt'>): Promise<string> => {
    const docRef = await addDoc(collection(db, 'tasks'), { ...data, createdAt: serverTimestamp() });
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

  return { tasks, addTask, updateTask, deleteTask, updateTaskStatus };
}

export function useCheckins() {
  const [checkins, setCheckins] = useState<Checkin[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'checkins'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setCheckins(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Checkin)));
    });
  }, []);

  const addCheckin = async (data: Omit<Checkin, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'checkins'), { ...data, createdAt: serverTimestamp() });
  };

  const updateCheckin = async (id: string, data: Partial<Checkin>) => {
    await updateDoc(doc(db, 'checkins', id), data);
  };

  const deleteCheckin = async (id: string) => {
    await deleteDoc(doc(db, 'checkins', id));
  };

  return { checkins, addCheckin, updateCheckin, deleteCheckin };
}

export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
    });
  }, []);

  const addAnnouncement = async (data: Omit<Announcement, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'announcements'), {
      ...data,
      createdAt: serverTimestamp()
    });
  };

  const updateAnnouncement = async (id: string, data: Partial<Announcement>) => {
    await updateDoc(doc(db, 'announcements', id), data);
  };

  const deleteAnnouncement = async (id: string) => {
    await deleteDoc(doc(db, 'announcements', id));
  };

  return { announcements, addAnnouncement, updateAnnouncement, deleteAnnouncement };
}

export function usePoints() {
  const [points, setPoints] = useState<PointTransaction[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'points_transactions'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setPoints(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PointTransaction)));
    });
  }, []);

  const awardPoints = async (data: Omit<PointTransaction, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'points_transactions'), {
      ...data,
      createdAt: serverTimestamp()
    });
  };

  const deletePoints = async (id: string) => {
    await deleteDoc(doc(db, 'points_transactions', id));
  };

  return { points, awardPoints, deletePoints };
}

export function useIdeas() {
  const [ideas, setIdeas] = useState<Idea[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setIdeas(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Idea)));
    });
  }, []);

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

  return { ideas, addIdea, toggleUpvoteIdea, updateIdeaStatus, updateIdea, deleteIdea };
}

export interface AppDocument {
  id: string;
  title: string;
  url: string;
  category: 'Handbook' | 'Template' | 'Policy' | 'Other';
  createdByEmail?: string;
  createdAt?: any;
}

export function useDocuments() {
  const [documents, setDocuments] = useState<AppDocument[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'documents'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppDocument)));
    });
  }, []);

  const addDocument = async (data: Omit<AppDocument, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'documents'), { ...data, createdAt: serverTimestamp() });
  };

  const deleteDocument = async (id: string) => {
    await deleteDoc(doc(db, 'documents', id));
  };

  return { documents, addDocument, deleteDocument };
}
