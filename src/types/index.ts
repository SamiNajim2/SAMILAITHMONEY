export type RoomType =
  | 'living_room'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'dining_room'
  | 'office'
  | 'garage'
  | 'garden'
  | 'rooftop'
  | 'basement'
  | 'hallway'
  | 'outdoor'
  | 'other';

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  living_room: 'Living Room',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  dining_room: 'Dining Room',
  office: 'Home Office',
  garage: 'Garage',
  garden: 'Garden',
  rooftop: 'Rooftop',
  basement: 'Basement',
  hallway: 'Hallway',
  outdoor: 'Outdoor',
  other: 'Other',
};

export const ROOM_TYPE_ICONS: Record<RoomType, string> = {
  living_room: '🛋️',
  bedroom: '🛏️',
  kitchen: '🍳',
  bathroom: '🚿',
  dining_room: '🍽️',
  office: '💼',
  garage: '🚗',
  garden: '🌿',
  rooftop: '🏠',
  basement: '🔧',
  hallway: '🚪',
  outdoor: '🌳',
  other: '📐',
};

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUri?: string;
  imageUris?: string[];
  generatedImageUrl?: string;
  appliedEditInstruction?: string;
  timestamp: Date;
}

export interface DesignChange {
  id: string;
  description: string;
  category: 'add' | 'remove' | 'change' | 'keep';
  details?: string;
}

export interface DesignBrief {
  summary: string;
  style: string;
  colorPalette: string[];
  changes: DesignChange[];
  generationPrompt: string;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: Date;
  revisedPrompt?: string;
}

export interface Project {
  id: string;
  name: string;
  roomType: RoomType;
  originalImageUri?: string;
  additionalFiles: string[];
  dimensions?: {
    width?: number;
    length?: number;
    height?: number;
    unit: 'ft' | 'm';
  };
  chatHistory: ChatMessage[];
  designBrief?: DesignBrief;
  generatedImages: GeneratedImage[];
  createdAt: Date;
  updatedAt: Date;
  status: 'setup' | 'chatting' | 'briefing' | 'generating' | 'complete';
  roomAnalysis?: string;
}

export interface UserProfile {
  id: string;
  name?: string;
  email?: string;
  plan: 'free' | 'pro';
  generationsUsed: number;
  generationsLimit: number;
}

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  Main: undefined;
  NewProject: undefined;
  Chatbot: { projectId: string };
  DesignBrief: { projectId: string };
  ProjectDetail: { projectId: string };
  Subscription: undefined;
  Account: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Profile: undefined;
};
