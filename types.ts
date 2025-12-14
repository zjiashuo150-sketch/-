export enum AppMode {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  FOCUS = 'FOCUS',
}

export enum HandGesture {
  NONE = 'NONE',
  FIST = 'FIST',
  OPEN_PALM = 'OPEN_PALM',
  PINCH = 'PINCH',
}

export interface PhotoData {
  id: string;
  url: string;
  aspectRatio: number;
}

export interface ParticleData {
  id: number;
  initialPos: [number, number, number]; // Tree position
  scatterPos: [number, number, number]; // Random position
  type: 'sphere' | 'cube' | 'cane';
  color: string;
  scale: number;
}
