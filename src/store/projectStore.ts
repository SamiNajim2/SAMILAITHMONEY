import { create } from 'zustand';
import { Project, ChatMessage, DesignBrief, GeneratedImage, RoomType } from '../types';
import { saveProjects, loadProjects } from '../services/storage';

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

interface ProjectStore {
  projects: Project[];
  isLoading: boolean;
  isInitialized: boolean;
  currentUserId: string | null;

  init: () => Promise<void>;
  initForUser: (userId: string) => Promise<void>;
  clearProjects: () => void;
  createProject: (roomType: RoomType, name?: string) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addChatMessage: (projectId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => ChatMessage;
  setDesignBrief: (projectId: string, brief: DesignBrief) => void;
  addGeneratedImage: (projectId: string, image: Omit<GeneratedImage, 'id' | 'timestamp'>) => void;
  getProject: (id: string) => Project | undefined;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  isLoading: false,
  isInitialized: false,
  currentUserId: null,

  init: async () => {
    set({ isInitialized: true });
  },

  initForUser: async (userId: string) => {
    set({ isLoading: true, currentUserId: userId });
    const projects = await loadProjects(userId);
    set({ projects, isLoading: false, isInitialized: true });
  },

  clearProjects: () => {
    set({ projects: [], currentUserId: null });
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
      saveProjects(projects, state.currentUserId ?? 'guest');
      return { projects };
    });
    return project;
  },

  updateProject: (id, updates) => {
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p,
      );
      saveProjects(projects, state.currentUserId ?? 'guest');
      return { projects };
    });
  },

  deleteProject: (id) => {
    set((state) => {
      const projects = state.projects.filter((p) => p.id !== id);
      saveProjects(projects, state.currentUserId ?? 'guest');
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
      saveProjects(projects, state.currentUserId ?? 'guest');
      return { projects };
    });
    return newMessage;
  },

  setDesignBrief: (projectId, brief) => {
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === projectId ? { ...p, designBrief: brief, status: 'briefing' as const, updatedAt: new Date() } : p,
      );
      saveProjects(projects, state.currentUserId ?? 'guest');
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
      saveProjects(projects, state.currentUserId ?? 'guest');
      return { projects };
    });
  },

  getProject: (id) => get().projects.find((p) => p.id === id),
}));
