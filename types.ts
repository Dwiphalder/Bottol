export enum AppMode {
  CALCULATOR = 'CALCULATOR',
  SOLVER = 'SOLVER',
  LIVE_GUIDE = 'LIVE_GUIDE'
}

export interface AppSettings {
  darkMode: boolean;
  hapticFeedback: boolean;
  fullScreen: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // base64
}

export type ThemeContextType = {
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  triggerHaptic: () => void;
};
