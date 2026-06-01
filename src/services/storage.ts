import AsyncStorage from '@react-native-async-storage/async-storage';
import { Project, UserProfile } from '../types';

const KEYS = {
  PROJECTS: 'designai_projects',
  USER: 'designai_user',
  ONBOARDED: 'designai_onboarded',
};

export async function saveProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.PROJECTS, JSON.stringify(projects));
}

export async function loadProjects(): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(KEYS.PROJECTS);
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

export async function saveUser(user: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export async function loadUser(): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(KEYS.USER);
  if (!raw) return null;
  return JSON.parse(raw) as UserProfile;
}

export async function hasOnboarded(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
  return val === 'true';
}

export async function setOnboarded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
}
