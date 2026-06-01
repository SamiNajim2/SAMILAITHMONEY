import { create } from 'zustand';
import { Project, UserProfile, ChatMessage, DesignBrief, GeneratedImage, RoomType } from '../types';
import { saveProjects, loadProjects, saveUser, loadUser } from '../services/storage';

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

interface ProjectStore {
  projects: Project[];
  user: UserProfile;
  isLoading: boolean;
  isInitialized: boolean;

  init: () => Promise<void>;
  createProject: (roomType: RoomType, name?: string) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addChatMessage: (projectId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => ChatMessage;
  setDesignBrief: (projectId: string, brief: DesignBrief) => void;
  addGeneratedImage: (projectId: string, image: Omit<GeneratedImage, 'id' | 'timestamp'>) => void;
  decrementGenerations: () => boolean;
  upgradeUser: () => void;
  getProject: (id: string) => Project | undefined;
}

const DEFAULT_USER: UserProfile = {
  id: generateId(),
  plan: 'free',
  generationsUsed: 0,
  generationsLimit: 25,
};

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  user: DEFAULT_USER,
  isLoading: false,
  isInitialized: false,

  init: async () => {
    set({ isLoading: true });
    const [projects, user] = await Promise.all([loadProjects(), loadUser()]);
    set({
      projects,
      user: user ?? DEFAULT_USER,
      isLoading: false,
      isInitialized: true,
    });
  },

  createProject: (roomType, name) => {
    const project: Project = {
      id: generateId(),
      name: name ?? `New ${roomType.replace('_', ' ')} Design`,
      roomType,
      additionalFiles: [],
      chatHistory: [],
      generatedImages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'setup',
    };
    set((state) => {
      const projects = [project, ...state.projects];
      saveProjects(projects);
      return { projects };
    });
    return project;
  },

  updateProject: (id, updates) => {
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p,
      );
      saveProjects(projects);
      return { projects };
    });
  },

  deleteProject: (id) => {
    set((state) => {
      const projects = state.projects.filter((p) => p.id !== id);
      saveProjects(projects);
      return { projects };
    });
  },

  addChatMessage: (projectId, message) => {
    const newMessage: ChatMessage = {
      ...message,
      id: generateId(),
      timestamp: new Date(),
    };
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === projectId
          ? { ...p, chatHistory: [...p.chatHistory, newMessage], updatedAt: new Date() }
          : p,
      );
      saveProjects(projects);
      return { projects };
    });
    return newMessage;
  },

  setDesignBrief: (projectId, brief) => {
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === projectId ? { ...p, designBrief: brief, status: 'briefing' as const, updatedAt: new Date() } : p,
      );
      saveProjects(projects);
      return { projects };
    });
  },

  addGeneratedImage: (projectId, image) => {
    const newImage: GeneratedImage = {
      ...image,
      id: generateId(),
      timestamp: new Date(),
    };
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              generatedImages: [...p.generatedImages, newImage],
              status: 'complete' as const,
              updatedAt: new Date(),
            }
          : p,
      );
      saveProjects(projects);
      return { projects };
    });
  },

  decrementGenerations: () => {
    const { user } = get();
    const remaining = user.generationsLimit - user.generationsUsed;
    if (remaining <= 0) return false;
    const updated = { ...user, generationsUsed: user.generationsUsed + 1 };
    saveUser(updated);
    set({ user: updated });
    return true;
  },

  upgradeUser: () => {
    const updated = { ...get().user, plan: 'pro' as const, generationsLimit: 250 };
    saveUser(updated);
    set({ user: updated });
  },

  getProject: (id) => get().projects.find((p) => p.id === id),
}));
