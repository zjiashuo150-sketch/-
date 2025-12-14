import { create } from 'zustand';
import { AppMode, HandGesture, PhotoData } from './types';

interface AppState {
  mode: AppMode;
  gesture: HandGesture;
  photos: PhotoData[];
  focusedPhotoIndex: number;
  hoveredPhotoIndex: number; // New: tracks closest photo to viewer
  handRotation: { x: number; y: number };
  
  // Actions
  setMode: (mode: AppMode) => void;
  setGesture: (gesture: HandGesture) => void;
  addPhoto: (url: string) => void;
  setHandRotation: (x: number, y: number) => void;
  nextPhoto: () => void;
  setFocusedPhotoIndex: (index: number) => void;
  setHoveredPhotoIndex: (index: number) => void;
}

export const useStore = create<AppState>((set) => ({
  mode: AppMode.TREE,
  gesture: HandGesture.NONE,
  photos: [],
  focusedPhotoIndex: 0,
  hoveredPhotoIndex: 0,
  handRotation: { x: 0, y: 0 },

  setMode: (mode) => set({ mode }),
  setGesture: (gesture) => set({ gesture }),
  addPhoto: (url) => set((state) => ({ 
    photos: [...state.photos, { id: Math.random().toString(36).substr(2, 9), url, aspectRatio: 1 }] 
  })),
  setHandRotation: (x, y) => set({ handRotation: { x, y } }),
  nextPhoto: () => set((state) => ({
    focusedPhotoIndex: (state.focusedPhotoIndex + 1) % (state.photos.length || 1)
  })),
  setFocusedPhotoIndex: (index) => set({ focusedPhotoIndex: index }),
  setHoveredPhotoIndex: (index) => set({ hoveredPhotoIndex: index }),
}));