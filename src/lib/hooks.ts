import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, orderBy, deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  position: string;
  area: string;
  focus: string;
  status: string;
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
  goalId: string;
  owner: string;
  deadline: string;
  progress: number;
  status: string;
  createdByEmail?: string;
  createdByName?: string;
  createdAt?: any;
}

export interface Task {
  id: string;
  title: string;
  projectId: string;
  owner: string;
  status: 'To Do' | 'Doing' | 'Done' | 'Blocked';
  priority: 'High' | 'Medium' | 'Low';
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

  return { users, updateUserRole };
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

  return { goals, addGoal };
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

  return { projects, addProject };
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    });
  }, []);

  const addTask = async (data: Omit<Task, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'tasks'), { ...data, createdAt: serverTimestamp() });
  };

  const updateTaskStatus = async (id: string, newStatus: Task['status']) => {
    await updateDoc(doc(db, 'tasks', id), { status: newStatus });
  };

  return { tasks, addTask, updateTaskStatus };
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

  return { checkins, addCheckin };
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

  return { ideas, addIdea, toggleUpvoteIdea, updateIdeaStatus };
}
