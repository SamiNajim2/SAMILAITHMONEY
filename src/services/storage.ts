import AsyncStorage from '@react-native-async-storage/async-storage';
import { Project } from '../types';

const KEYS = {
  PROJECTS: (userId: string) => `decora_projects_${userId}`,
  ONBOARDED: 'decora_onboarded',
};

export async function saveProjects(projects: Project[], userId: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.PROJECTS(userId), JSON.stringify(projects));
}

export async function loadProjects(userId: string): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(KEYS.PROJECTS(userId));
  if (!raw) return [];
  const parsed = JSON.parse(raw) as Project[];
  return parsed.map((p) => ({
    ...p,
    createdAt: new Date(p.createdAt),
    updatedAt: new Date(p.updatedAt),
    chatHistory: p.chatHistory.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })),
    generatedImages: p.generatedImages.map((img) => ({ ...img, timestamp: new Date(img.timestamp) })),
  }));
}

export async function hasOnboarded(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
  return val === 'true';
}

export async function setOnboarded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
}
